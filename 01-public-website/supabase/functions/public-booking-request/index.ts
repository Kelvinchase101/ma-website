import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const RATES: Record<string, number> = {
  'Countryside':180000,'Westmont Max':150000,'Darien Max':130000,'Streamwood Max':130000,
  'Westmont':120000,'Darien':100000,'Streamwood':100000,'Westmont Studio':70000,
  'Streamwood Studio':60000,'Darien Studio':50000,'Clarendon Hills':50000
};
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type':'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET' && req.method !== 'POST') return json({ error:'Method not allowed' },405);
  try {
    const url = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !serviceKey) return json({ error:'Booking service is not configured.' },500);
    const db = createClient(url,serviceKey,{auth:{persistSession:false}});

    // Public catalogue and date-specific availability. Sensitive booking columns are never returned.
    if (req.method === 'GET') {
      const {data:units,error:unitsError} = await db.from('property_units').select('id,property_name,unit,room_type,description,address,active').eq('active',true).order('unit');
      if (unitsError) throw unitsError;
      const {data:images,error:imagesError} = await db.from('apartment_images').select('unit,public_url,caption,sort_order').order('sort_order');
      if (imagesError) throw imagesError;
      const params = new URL(req.url).searchParams;
      const checkIn = params.get('check_in');
      const checkOut = params.get('check_out');
      let availableUnitNames: string[] | null = null;
      if (checkIn && checkOut && /^\d{4}-\d{2}-\d{2}$/.test(checkIn) && /^\d{4}-\d{2}-\d{2}$/.test(checkOut) && checkOut > checkIn) {
        const {data:busy,error:busyError} = await db.from('bookings').select('unit').lt('check_in',checkOut).gt('check_out',checkIn).neq('booking_status','cancelled');
        if (busyError) throw busyError;
        const {data:blocks,error:blockError} = await db.from('apartment_maintenance_blocks').select('property_unit_id').lt('start_date',checkOut).gt('end_date',checkIn);
        if (blockError) throw blockError;
        const busyNames = new Set((busy||[]).map((b:any)=>b.unit));
        const blockedIds = new Set((blocks||[]).map((b:any)=>b.property_unit_id));
        availableUnitNames = (units||[]).filter((u:any)=>!busyNames.has(u.unit) && !blockedIds.has(u.id)).map((u:any)=>u.unit);
      }
      return json({units:units||[],images:images||[],available_units:availableUnitNames});
    }

    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (!token) return json({ error:'Please verify your email before submitting a booking request.' },401);
    const {data:authData,error:authError} = await db.auth.getUser(token);
    const verifiedUser = authData?.user;
    if (authError || !verifiedUser || !verifiedUser.email_confirmed_at) return json({ error:'Your email verification session is invalid or expired. Please verify your email again.' },401);

    const body = await req.json();
    const unit = String(body.unit || '').trim();
    const guest_name = String(body.guest_name || '').trim();
    const guest_email = String(body.guest_email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const note = String(body.note || '').trim();
    const check_in = String(body.check_in || '');
    const check_out = String(body.check_out || '');
    const guests = Number(body.guests);
    const nightly_rate_ngn = RATES[unit];
    if (!nightly_rate_ngn || guest_name.length < 2 || guest_name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guest_email) || guest_email.length>160 || phone.length<7 || phone.length>30 || note.length>500 || verifiedUser.email?.toLowerCase() !== guest_email || !Number.isInteger(guests) || guests<1 || guests>12 || !/^\d{4}-\d{2}-\d{2}$/.test(check_in) || !/^\d{4}-\d{2}-\d{2}$/.test(check_out) || check_out<=check_in) {
      return json({ error:'Please check your contact details, guest count and stay dates.' },400);
    }
    const today = new Date().toISOString().slice(0,10);
    if (check_in < today) return json({ error:'Check-in date must be today or later.' },400);
    const {data:property,error:propertyError} = await db.from('property_units').select('id,property_name,unit,room_type,description,address,active').eq('unit',unit).eq('active',true).maybeSingle();
    if (propertyError || !property) return json({ error:'This apartment is not currently available for booking.' },404);
    const guestLimit = /3-bedroom/i.test(property.room_type || '') ? 6 : /2-bedroom/i.test(property.room_type || '') ? 5 : 3;
    if (guests > guestLimit) return json({ error:`This apartment accommodates a maximum of ${guestLimit} guests.` },400);
    const {data:maintenance,error:maintenanceError} = await db.from('apartment_maintenance_blocks').select('id,start_date,end_date').eq('property_unit_id',property.id).lt('start_date',check_out).gt('end_date',check_in).limit(1);
    if (maintenanceError) throw maintenanceError;
    if (maintenance?.length) return json({ error:'These dates are blocked for maintenance. Please select different dates.' },409);
    const nights = Math.round((Date.parse(`${check_out}T00:00:00Z`)-Date.parse(`${check_in}T00:00:00Z`))/86400000);
    if (!Number.isInteger(nights) || nights<1 || nights>90) return json({ error:'Stay length must be between 1 and 90 nights.' },400);
    const accommodation_total_ngn = nightly_rate_ngn*nights;
    const booking_reference = `MA-${check_in.replaceAll('-','')}-${crypto.randomUUID().slice(0,6).toUpperCase()}`;
    const row = {
      guest_name,guest_email,guest_phone:phone,booking_note:note || null,booking_reference,property_name:property.property_name,unit:property.unit,room_type:property.room_type,
      check_in,check_out,guests,booking_status:'pending',nightly_rate_ngn,accommodation_total_ngn,
      checkin_fee_ngn:50000,booking_total_ngn:accommodation_total_ngn+50000,
      deposit_required_ngn:Math.ceil(accommodation_total_ngn*0.5)
    };
    const {data:booking,error:insertError} = await db.from('bookings').insert(row).select('id,booking_reference').single();
    if (insertError) {
      if (insertError.code==='23P01') return json({ error:'Sorry, this apartment has just been reserved for some or all of those dates. Please choose another date or apartment.' },409);
      throw insertError;
    }
    return json({ ok:true,booking_reference:booking.booking_reference,booking_id:booking.id,booking_status:'pending',nights,nightly_rate_ngn,accommodation_total_ngn,deposit_required_ngn:Math.ceil(accommodation_total_ngn*0.5),caution_fee_ngn:50000 });
  } catch (error) {
    console.error('public-booking-request:',error);
    return json({ error:'We could not complete your request right now. Please contact our team on WhatsApp.' },500);
  }
});
