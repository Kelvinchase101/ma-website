MA LUXURY APARTMENTS - INTEGRATION HANDOFF
==========================================

CONTENTS
01-public-website/       Separate public website and Edge Function
02-concierge-photo9/     One-file Concierge UI patch plus migration 012
03-supabase-migrations/  Migrations 011, 012 and 013 in order

IMPORTANT: DEPLOYMENT IS BLOCKED UNTIL THE CORRECT SUPABASE PROJECT IS CONFIRMED
--------------------------------------------------------------------------------
The latest uploaded Concierge source archive contains this Supabase CLI link:
  iyvtxfqhpvyzyoxtfrsp (project name shown in its local link file: Maluxury-Invoice Generator)

The previously supplied MA Concierge project reference in earlier project context was:
  cxaogbpfzgsxwxrxikdd

These are different projects. The uploaded Concierge config.js also has an empty
Supabase URL and anon key. Do NOT deploy migrations or the Edge Function to either
project until the owner confirms which project is the live MA Luxury Guest Concierge
backend. The local CLI link file may be stale or may point to a different project.

No live credentials were available in the uploaded source. This bundle intentionally
does not contain or invent a Supabase URL, anon key, service-role key, or deployment.

SAFE DEPLOYMENT ORDER AFTER PROJECT CONFIRMATION
------------------------------------------------
1. Back up the current Concierge repository and export a Supabase database backup.
2. Confirm the project ref in Supabase Dashboard > Project Settings > General.
3. Confirm the project URL and anon key from that same project.
4. In that confirmed project, run migrations in this order:
     011_public_booking_guest_phone.sql
     012_apartment_photo_limit_nine.sql
     013_public_booking_note.sql
   These migrations are additive. Do not rerun or replace migrations 001-010.
5. Deploy the public-booking-request Edge Function from:
     01-public-website/supabase/functions/public-booking-request/
   to the confirmed existing Concierge project. Ensure Supabase provides
   SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the function runtime.
6. Set the public site's SUPABASE_URL and SUPABASE_ANON_KEY in
   01-public-website/app.js. Use only the anon/public key in browser code.
7. Configure Supabase Auth email OTP template to include {{ .Token }} and add the
   public website URL to Authentication > URL Configuration > Redirect URLs.
8. Deploy 01-public-website as its own Vercel project. Do not overwrite Concierge.
9. Apply 02-concierge-photo9/app.js to the existing Concierge repository and deploy
   it through the existing GitHub/Vercel workflow. This is a UI-only photo cap patch.

PUBLIC WEBSITE DETAILS
----------------------
- Booking requests create booking_status='pending' rows in the existing bookings table.
- Pending requests block overlapping dates. Admin must confirm or cancel in Concierge.
- The database overlap exclusion constraint remains the final double-booking guard.
- Availability is checked against active bookings and maintenance blocks before review,
  then rechecked atomically by the database constraint at submission.
- Email OTP verification is required before booking submission.
- Payment is manual OPay transfer. No payment gateway is used.
- Deposit is 50% of accommodation cost; remaining 50% and ₦50,000 caution fee are due
  at check-in.
- WhatsApp receipt handoff uses +2348161298750, inherited from the uploaded Concierge
  config.js value 08161298750. Confirm this is the public reservations number.
- Car cards remain enquiry-only. Images are illustrative; no fleet or rates are claimed.
- Apartment inventory names and nightly rates are based on the supplied source package.
  Clarendon Hills is keyed to the inventory unit name used in migration 005.

ACCEPTANCE TESTS BEFORE LAUNCH
------------------------------
1. Use a future date for an apartment confirmed free in the Concierge calendar.
2. Submit with a real email address, receive OTP, and verify it.
3. Confirm one pending booking appears in Concierge Admin > Bookings.
4. Try an overlapping request for the same unit and dates. It must be rejected.
5. Create a maintenance block and verify the same dates are rejected publicly.
6. Cancel the test pending booking in Concierge and verify the dates become available.
7. Test guest limits: 3-bedroom 6, 2-bedroom 5, studio 3.
8. Confirm each apartment allows nine gallery photos, not ten.
9. Verify OPay details, deposit arithmetic, check-in balance and caution fee.
10. Test WhatsApp handoff on a real mobile device and confirm receipt attachment is manual.
11. Confirm no Access ID is issued by public submission. Existing admin workflow issues it
    only after the admin's payment-confirmation process.
12. Test email OTP delivery, expired codes, repeat requests, and expired sessions.

VALIDATION PERFORMED IN THIS HANDOFF
------------------------------------
- JavaScript syntax check passed locally for public website app.js.
- ZIP archive integrity is checked after packaging.
- No live Supabase connection, migration execution, function deployment, Vercel deploy,
  email delivery, or end-to-end booking test has been performed.
