-- =====================================================================================
-- Update 001 — date of birth year + password sign-in.
-- Only needed if you ALREADY ran schema.sql before 29 Oct 2026. Safe to run more than once.
-- Supabase → SQL Editor → New query → paste → Run.
-- =====================================================================================

alter table public.profiles add column if not exists birthday_year smallint check (birthday_year between 1900 and 2100);
grant update (birthday_year) on public.profiles to authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  opt_in boolean := coalesce((meta ->> 'marketing_opt_in')::boolean, false);
  code text;
begin
  loop
    code := 'SL-' || upper(substr(md5(gen_random_uuid()::text), 1, 4)) || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 4));
    exit when not exists (select 1 from public.profiles where member_code = code);
  end loop;

  insert into public.profiles (id, email, name, member_code, birthday_day, birthday_month, birthday_year, marketing_opt_in, marketing_opt_in_at)
  values (
    new.id, new.email, coalesce(meta ->> 'name', ''), code,
    nullif(meta ->> 'birthday_day', '')::smallint,
    nullif(meta ->> 'birthday_month', '')::smallint,
    nullif(meta ->> 'birthday_year', '')::smallint,
    opt_in,
    case when opt_in then now() end
  );

  insert into public.rewards (user_id, kind, title, details)
  values (new.id, 'welcome', 'Free Gyro', 'Welcome to the SouvLucky family!');
  return new;
end $$;

create or replace function public.track_marketing_consent() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.marketing_opt_in is distinct from old.marketing_opt_in then
    new.marketing_opt_in_at := case when new.marketing_opt_in then now() end;
  end if;
  if current_user = 'authenticated'
     and old.birthday_month is not null
     and (new.birthday_day is distinct from old.birthday_day
          or new.birthday_month is distinct from old.birthday_month
          or new.birthday_year is distinct from old.birthday_year) then
    raise exception 'Your birthday is already saved — contact SouvLucky to change it';
  end if;
  return new;
end $$;