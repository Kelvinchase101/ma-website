-- MA Luxury Apartments: allow up to nine photos for every apartment.
-- Additive replacement of the existing migration-010 trigger function.
-- Existing photos and booking data are preserved.

create or replace function public.enforce_apartment_image_limit()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_count integer;
begin
  -- Serialize writes for the same apartment to prevent concurrent uploads
  -- from exceeding the limit.
  perform pg_advisory_xact_lock(hashtext(new.property_unit_id::text));

  select count(*)
    into v_count
    from public.apartment_images
   where property_unit_id = new.property_unit_id
     and id <> coalesce(new.id, gen_random_uuid());

  if v_count >= 9 then
    raise exception 'Each apartment allows a maximum of 9 photos.';
  end if;

  return new;
end;
$$;

drop trigger if exists apartment_image_limit_before_write on public.apartment_images;
create trigger apartment_image_limit_before_write
  before insert or update of property_unit_id on public.apartment_images
  for each row execute function public.enforce_apartment_image_limit();
