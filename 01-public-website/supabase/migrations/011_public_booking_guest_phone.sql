-- MA Luxury Apartments public website integration.
-- Additive-only field to retain the contact number submitted with a public booking request.
alter table public.bookings
  add column if not exists guest_phone text;
