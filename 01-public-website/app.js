import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Add the existing Concierge project's public URL and anon key before deployment.
const SUPABASE_URL = 'https://cxaogbpfzgsxwxrxikdd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_kqdADjrELb2r98xN3ZNgng_FMU250qU';
const PUBLIC_BOOKING_FUNCTION = 'public-booking-request';
const WHATSAPP_NUMBER = '2348161298750';
const BANK = { name: 'OPay', accountName: 'MA LUXURY APARTMENTS', accountNumber: '6569494092' };
const RATES = {
  'Countryside':180000,'Westmont Max':150000,'Darien Max':130000,'Streamwood Max':130000,
  'Westmont':120000,'Darien':100000,'Streamwood':100000,'Westmont Studio':70000,
  'Streamwood Studio':60000,'Darien Studio':50000,'Clarendon Hills':50000
};
const FALLBACK_PHOTOS = {
  'Countryside':'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85',
  'Westmont Max':'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85',
  'Darien Max':'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=85',
  'Streamwood Max':'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=900&q=85',
  'Westmont':'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=900&q=85',
  'Darien':'https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?auto=format&fit=crop&w=900&q=85',
  'Streamwood':'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85',
  'Westmont Studio':'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85',
  'Streamwood Studio':'https://images.unsplash.com/photo-1615874694520-474822394e73?auto=format&fit=crop&w=900&q=85',
  'Darien Studio':'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=900&q=85',
  'Clarendon Hills':'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85'
};
const $ = (s) => document.querySelector(s);
let supabase = null, apartments = [], selected = null, selectedDates = null;
const money = n => new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:0}).format(Number(n||0));
const wa = (message='Hello MA Luxury Apartments, I would like to make an enquiry.') => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
$('#year').textContent = new Date().getFullYear();
$('#whatsappFloat').href = wa(); $('#contactWhatsapp').href = wa();
$('#menuToggle').addEventListener('click',()=>$('#mainNav').classList.toggle('open'));
document.querySelectorAll('#mainNav a').forEach(a=>a.addEventListener('click',()=>$('#mainNav').classList.remove('open')));

function roomLabel(room){return room==='3-bedroom'?'3 BEDROOM':room==='2-bedroom'?'2 BEDROOM':'STUDIO';}
function renderApartments(){
  const grid=$('#apartmentGrid');
  if(!apartments.length){grid.innerHTML='<div class="loading-card">Our apartment collection is being updated. Please contact our team for current availability.</div>';return;}
  const active=document.querySelector('.filter.active')?.dataset.filter||'all';
  const list=apartments.filter(a=>active==='all'||a.room_type===active);
  grid.innerHTML=list.map(a=>{
    const photo=a.images?.[0]?.public_url||FALLBACK_PHOTOS[a.unit]||FALLBACK_PHOTOS['Westmont'];
    const rate=RATES[a.unit]||0;
    return `<article class="apartment-card"><div class="apartment-image" style="background-image:url('${photo.replaceAll("'","%27")}')"><span class="room-tag">${roomLabel(a.room_type)}</span></div><div class="apartment-body"><h3>${escapeHtml(a.unit)}</h3><div class="apartment-meta">MA Luxury Apartments · ${escapeHtml(a.room_type||'Residence')}</div><div class="apartment-bottom"><div class="rate"><strong>${money(rate)}</strong><small> / night</small></div><button class="details-button" data-book-unit="${escapeHtml(a.unit)}" ${a.available===false?'disabled':''}>${a.available===false?'Unavailable':'View & book ↗'}</button></div></div></article>`;
  }).join('')||'<div class="loading-card">No residences in this category.</div>';
}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function loadApartments(){
  if(SUPABASE_URL&&SUPABASE_ANON_KEY) supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  if(!SUPABASE_URL||!SUPABASE_ANON_KEY){$('#apartmentGrid').innerHTML=Object.entries(RATES).map(([unit,rate])=>({unit,rate,room_type:unit.includes('Max')||unit==='Countryside'?'3-bedroom':unit.includes('Studio')?'1-bedroom':'2-bedroom'})).map(a=>`<article class="apartment-card"><div class="apartment-image" style="background-image:url('${FALLBACK_PHOTOS[a.unit]}')"><span class="room-tag">${roomLabel(a.room_type)}</span></div><div class="apartment-body"><h3>${a.unit}</h3><div class="apartment-meta">MA Luxury Apartments · ${a.room_type}</div><div class="apartment-bottom"><div class="rate"><strong>${money(a.rate)}</strong><small> / night</small></div><button class="details-button" data-book-unit="${a.unit}">View & book ↗</button></div></div></article>`).join('');$('#availabilityNote').textContent='Connect the production Supabase settings to activate live apartment listings and availability.';return;}
  try{const response=await fetch(`${SUPABASE_URL}/functions/v1/${PUBLIC_BOOKING_FUNCTION}`,{headers:{apikey:SUPABASE_ANON_KEY,Authorization:`Bearer ${SUPABASE_ANON_KEY}`}});const result=await response.json();if(!response.ok)throw new Error(result.error||'Could not load apartments.');apartments=(result.units||[]).map(a=>({...a,images:(result.images||[]).filter(i=>i.unit===a.unit).slice(0,9)}));renderApartments();}
  catch(err){console.error(err);$('#apartmentGrid').innerHTML='<div class="loading-card">We could not load the apartment collection. Please contact our team on WhatsApp for assistance.</div>';}
}
async function checkLiveAvailability(start,end){
  if(!supabase)return null;
  const response=await fetch(`${SUPABASE_URL}/functions/v1/${PUBLIC_BOOKING_FUNCTION}?check_in=${encodeURIComponent(start)}&check_out=${encodeURIComponent(end)}`,{headers:{apikey:SUPABASE_ANON_KEY,Authorization:`Bearer ${SUPABASE_ANON_KEY}`}});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Availability check failed.');
  const available=new Set(result.available_units||[]);return available;
}
document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active'));b.classList.add('active');renderApartments();}));

function nightsBetween(a,b){const x=new Date(`${a}T00:00:00`),y=new Date(`${b}T00:00:00`);return Math.round((y-x)/86400000);}
const wizardState={step:0,guest_name:'',phone:'',guest_email:'',otp:'',check_in:'',nights:'2',guests:'2',note:'',verified:false,submitted:false};
const wizardSteps=[
 {key:'guest_name',title:'Who are we welcoming?',hint:'Tell us the name we should put on your reservation.',type:'text',placeholder:'Your full name',required:true},
 {key:'phone',title:'What number can we reach you on?',hint:'Use the number you can receive WhatsApp messages on.',type:'tel',placeholder:'+234…',required:true},
 {key:'guest_email',title:'Where should we send your verification code?',hint:'We verify your email before sending a booking request to our team.',type:'email',placeholder:'you@example.com',required:true},
 {key:'otp',title:'Check your inbox.',hint:'Enter the 6-digit code we sent to your email address.',type:'text',placeholder:'6-digit verification code',required:true},
 {key:'check_in',title:'When would you like to arrive?',hint:'Choose your arrival date. We will calculate your departure date from the length of stay.',type:'date',required:true},
 {key:'nights',title:'How long would you like to stay?',hint:'Choose the number of nights. Your checkout date will be calculated automatically.',type:'select',options:Array.from({length:90},(_,i)=>({value:String(i+1),label:`${i+1} night${i?'s':''}`})),required:true},
 {key:'guests',title:'How many guests will be staying?',hint:'Choose the total number of people staying in the apartment.',type:'select',options:Array.from({length:12},(_,i)=>({value:String(i+1),label:`${i+1} guest${i?'s':''}`})),required:true},
 {key:'note',title:'Anything else we should know?',hint:'Optional. Add a request or a note for our reservations team.',type:'textarea',placeholder:'Your note (optional)',required:false},
 {key:'review',title:'Your stay, at a glance',hint:'Review your details and pricing before sending the request.',type:'review'}
];
function checkoutDate(){if(!wizardState.check_in)return '';const d=new Date(`${wizardState.check_in}T00:00:00`);d.setDate(d.getDate()+Number(wizardState.nights||1));return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function wizardTotal(){return (RATES[selected?.unit]||0)*Number(wizardState.nights||0);}
function renderWizard(){const step=wizardSteps[wizardState.step];$('#wizardProgress').style.width=`${(wizardState.step+1)/wizardSteps.length*100}%`;$('#wizardStepCount').textContent=`STEP ${wizardState.step+1} OF ${wizardSteps.length}`;$('#wizardBack').style.visibility=wizardState.step===0?'hidden':'visible';$('#wizardNext').textContent=wizardState.step===wizardSteps.length-1?'Send booking request ↗':'Continue ↗';$('#bookingFeedback').textContent='';
 let content=`<h3>${step.title}</h3><p>${step.hint}</p>`;
 if(step.type==='review'){const total=wizardTotal(),deposit=Math.ceil(total*.5);content+=`<div class="summary-line"><span>Guest</span><strong>${escapeHtml(wizardState.guest_name)}</strong></div><div class="summary-line"><span>Email</span><strong>${escapeHtml(wizardState.guest_email)} · Verified</strong></div><div class="summary-line"><span>Phone</span><strong>${escapeHtml(wizardState.phone)}</strong></div><div class="summary-line"><span>Apartment</span><strong>${escapeHtml(selected.unit)}</strong></div><div class="summary-line"><span>Arrival</span><strong>${wizardState.check_in}</strong></div><div class="summary-line"><span>Departure</span><strong>${checkoutDate()}</strong></div><div class="summary-line"><span>Guests</span><strong>${wizardState.guests}</strong></div><div class="summary-line"><span>Accommodation (${wizardState.nights} nights)</span><strong>${money(total)}</strong></div><div class="summary-line"><span>50% deposit to request</span><strong>${money(deposit)}</strong></div><div class="summary-line"><span>Remaining accommodation at check-in</span><strong>${money(total-deposit)}</strong></div><div class="summary-line"><span>One-time caution fee at check-in</span><strong>${money(50000)}</strong></div><p style="margin-top:15px">No card or online payment is collected. After your request is submitted, transfer details and a WhatsApp receipt link will be shown. Your request remains pending until reviewed by our team.</p><label class="consent"><input id="wizardConsent" type="checkbox"> I confirm these details are correct and understand that my request is subject to review.</label>`;
 }else if(step.type==='select'){const options=step.key==='guests'?step.options.slice(0, /3-bedroom/i.test(selected?.room_type||'')?6:/2-bedroom/i.test(selected?.room_type||'')?5:3):step.options;content+=`<label for="wizardInput">${step.title}</label><select id="wizardInput">${options.map(o=>`<option value="${o.value}" ${wizardState[step.key]===o.value?'selected':''}>${o.label}</option>`).join('')}</select>`;
 }else if(step.type==='textarea'){content+=`<label for="wizardInput">Your note</label><textarea id="wizardInput" rows="4" maxlength="500" placeholder="${step.placeholder}">${escapeHtml(wizardState[step.key])}</textarea>`;
 }else{const min=step.type==='date'?`min="${new Date().toISOString().slice(0,10)}"`:'';const max=step.key==='otp'?'maxlength="6" inputmode="numeric"':'';content+=`<label for="wizardInput">${step.title}</label><input id="wizardInput" type="${step.type}" ${min} ${max} value="${escapeHtml(wizardState[step.key])}" placeholder="${step.placeholder||''}" autocomplete="${step.key==='otp'?'one-time-code':step.key==='guest_email'?'email':'off'}">`;
 }
 $('#wizardCard').innerHTML=content;$('#wizardInput')?.focus();}
function openBooking(unit){selected=apartments.find(a=>a.unit===unit)||{unit,room_type:unit.includes('Max')||unit==='Countryside'?'3-bedroom':unit.includes('Studio')?'1-bedroom':'2-bedroom'};const planned=window.maStayPlanner||{};const guestLimit=/3-bedroom/i.test(selected?.room_type||'')?6:/2-bedroom/i.test(selected?.room_type||'')?5:3;Object.assign(wizardState,{step:0,guest_name:'',phone:'',guest_email:'',otp:'',check_in:planned.check_in||'',nights:String(planned.nights||2),guests:String(Math.min(planned.guests||2,guestLimit)),note:'',verified:false,submitted:false});const gallery=(selected.images||[]).slice(0,9);$('#selectedApartment').innerHTML=`<div class="selected-apartment-title">${escapeHtml(selected.unit)} · ${escapeHtml(selected.room_type||'Residence')} · ${money(RATES[unit])} per night</div>${gallery.length?`<div class="wizard-gallery">${gallery.map((photo,i)=>`<img src="${escapeHtml(photo.public_url)}" alt="${escapeHtml(photo.caption||`${selected.unit} photo ${i+1}`)}" loading="lazy">`).join('')}</div>`:''}`;$('#wizardNext').disabled=false;renderWizard();$('#bookingModal').classList.add('open');$('#bookingModal').setAttribute('aria-hidden','false');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-book-unit]');if(b)openBooking(b.dataset.bookUnit);});
$('#closeModal').addEventListener('click',closeModal);$('#bookingModal').addEventListener('click',e=>{if(e.target===$('#bookingModal'))closeModal();});function closeModal(){$('#bookingModal').classList.remove('open');$('#bookingModal').setAttribute('aria-hidden','true');}
$('#wizardBack').addEventListener('click',()=>{if(wizardState.step>0){wizardState.step--;renderWizard();}});
$('#wizardNext').addEventListener('click',async()=>{
 if(wizardState.submitted){closeModal();return;}
 const step=wizardSteps[wizardState.step],input=$('#wizardInput');
 if(step.key==='review'){
  if(!$('#wizardConsent')?.checked){$('#bookingFeedback').textContent='Please confirm that your booking details are correct.';return;}
  await submitVerifiedBooking();return;
 }
 if(input){wizardState[step.key]=input.value.trim();if(step.required&&!wizardState[step.key]){$('#bookingFeedback').textContent='Please complete this answer to continue.';input.focus();return;}}
 if(step.key==='guest_name'&&wizardState.guest_name.length<2){$('#bookingFeedback').textContent='Please enter your full name.';return;}
 if(step.key==='phone'&&wizardState.phone.replace(/\D/g,'').length<7){$('#bookingFeedback').textContent='Please enter a valid phone number.';return;}
 if(step.key==='guest_email'){
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(wizardState.guest_email)){ $('#bookingFeedback').textContent='Please enter a valid email address.';return;}
  if(!supabase){$('#bookingFeedback').textContent='Email verification is not active until the website is connected to Supabase.';return;}
  const btn=$('#wizardNext');btn.disabled=true;$('#bookingFeedback').textContent='Sending your verification code…';
  try{const {error}=await supabase.auth.signInWithOtp({email:wizardState.guest_email,options:{shouldCreateUser:true}});if(error)throw error;wizardState.step++;renderWizard();$('#bookingFeedback').textContent='A verification code has been sent. Check your inbox and spam folder.';}catch(err){$('#bookingFeedback').textContent=err.message||'Could not send the verification code.';}finally{btn.disabled=false;}return;
 }
 if(step.key==='otp'){
  if(!/^\d{6}$/.test(wizardState.otp)){ $('#bookingFeedback').textContent='Enter the 6-digit code from your email.';return;}
  const btn=$('#wizardNext');btn.disabled=true;$('#bookingFeedback').textContent='Verifying your email…';
  try{const {data,error}=await supabase.auth.verifyOtp({email:wizardState.guest_email,token:wizardState.otp,type:'email'});if(error)throw error;if(!data.session?.access_token)throw new Error('Email verification did not create a signed-in session. Please request a new code.');wizardState.verified=true;wizardState.step++;renderWizard();}catch(err){$('#bookingFeedback').textContent=err.message||'The code could not be verified.';}finally{btn.disabled=false;}return;
 }
 if(step.key==='check_in'&&wizardState.check_in<new Date().toISOString().slice(0,10)){$('#bookingFeedback').textContent='Please choose today or a future arrival date.';return;}
 if(step.key==='note' && supabase){
  const checkOut=checkoutDate(), btn=$('#wizardNext'); btn.disabled=true; $('#bookingFeedback').textContent='Checking these dates against the live Concierge calendar…';
  try{const available=await checkLiveAvailability(wizardState.check_in,checkOut);if(!available?.has(selected.unit)){throw new Error('This apartment is not available for those dates. Please go back and choose another arrival date or apartment.');}}catch(err){$('#bookingFeedback').textContent=err.message||'We could not verify availability. Please try again.';btn.disabled=false;return;}finally{btn.disabled=false;}
 }
 if(wizardState.step<wizardSteps.length-1){wizardState.step++;renderWizard();}
});
async function submitVerifiedBooking(){if(!supabase||!wizardState.verified){$('#bookingFeedback').textContent='Please verify your email before submitting.';return;}const sessionResult=await supabase.auth.getSession();const session=sessionResult.data?.session;if(!session?.access_token){$('#bookingFeedback').textContent='Your verification session has expired. Please verify your email again.';return;}const check_out=checkoutDate(),n=Number(wizardState.nights),rate=RATES[selected.unit]||0,total=rate*n;if(!rate||n<1||n>90||nightsBetween(wizardState.check_in,check_out)!==n){$('#bookingFeedback').textContent='Please review your apartment and stay details.';return;}const payload={unit:selected.unit,guest_name:wizardState.guest_name,guest_email:wizardState.guest_email,phone:wizardState.phone,check_in:wizardState.check_in,check_out,guests:Number(wizardState.guests),note:wizardState.note};const btn=$('#wizardNext');btn.disabled=true;$('#bookingFeedback').textContent='Sending your request securely to our reservations team…';try{const {data:result,error}=await supabase.functions.invoke(PUBLIC_BOOKING_FUNCTION,{body:payload});if(error)throw error;const ref=result.booking_reference,deposit=Math.ceil(total*.5);const msg=`Hello MA Luxury Apartments, I have submitted a booking request.\n\nReference: ${ref}\nGuest: ${payload.guest_name}\nApartment: ${selected.unit}\nDates: ${payload.check_in} to ${check_out}\nAccommodation: ${money(total)}\n50% deposit: ${money(deposit)}\nCaution fee: ${money(50000)} (payable at check-in)\n\nI will attach my transfer receipt here. Please confirm the next steps.`;wizardState.submitted=true;$('#wizardCard').innerHTML=`<h3>Your request is with our team.</h3><p>Keep this reference safe and use it when you send your transfer receipt.</p><div class="summary-line"><span>Booking reference</span><strong>${escapeHtml(ref)}</strong></div><div class="summary-line"><span>Apartment</span><strong>${escapeHtml(selected.unit)}</strong></div><div class="summary-line"><span>Accommodation</span><strong>${money(total)}</strong></div><div class="summary-line"><span>50% deposit</span><strong>${money(deposit)}</strong></div><div class="summary-line"><span>Balance at check-in</span><strong>${money(total-deposit)}</strong></div><div class="summary-line"><span>One-time caution fee at check-in</span><strong>${money(50000)}</strong></div><div class="summary-line"><span>Transfer bank</span><strong>${BANK.name}</strong></div><div class="summary-line"><span>Account name</span><strong>${BANK.accountName}</strong></div><div class="summary-line"><span>Account number</span><strong>${BANK.accountNumber}</strong></div><p style="margin-top:16px">Your dates are held as a pending request while our team reviews it. Please transfer the deposit and send your receipt using WhatsApp.</p><a class="button button-gold" href="${wa(msg)}" target="_blank" rel="noopener">Send receipt on WhatsApp ↗</a>`;wizardState.step=wizardSteps.length-1;$('#wizardStepCount').textContent='REQUEST SUBMITTED';$('#wizardProgress').style.width='100%';$('#wizardBack').style.display='none';btn.textContent='Close';btn.disabled=false;btn.onclick=closeModal;}catch(err){console.error(err);$('#bookingFeedback').textContent=err?.context?.json?.error||err.message||'Could not submit the request.';btn.disabled=false;}}
document.querySelectorAll('.car-enquire').forEach(a=>a.addEventListener('click',()=>{a.href=wa(`Hello MA Luxury Apartments, I am interested in renting a ${a.dataset.car}. Please share availability and rates.`);a.target='_blank';}));
loadApartments();
