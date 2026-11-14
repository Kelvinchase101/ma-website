-- Additive public-booking note field. Existing Concierge records are preserved.
alter table public.bookings
  add column if not exists booking_note text;
