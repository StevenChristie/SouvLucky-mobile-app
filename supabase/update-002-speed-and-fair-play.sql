-- =====================================================================================
-- Update 002 — speed and fair play. Run once in Supabase → SQL Editor. Safe to run more than once.
--   1. Indexes on the foreign keys that had none.
--   2. Security rules work out auth.uid() once per query instead of once per row.
--   3. Staff can't stamp their own card or redeem their own rewards.
--   4. A birthday added after joining earns its first treat once it has been saved for 30 days.
-- =====================================================================================

-- All or nothing: if any statement fails, none of it is applied.
begin;

-- ─── 1. Indexes ─────────────────────────────────────────────────────────────────────

create index if not exists push_tokens_user_idx on public.push_tokens (user_id);
create index if not exists scan_tokens_user_idx on public.scan_tokens (user_id);
create index if not exists rewards_redeemed_by_idx on public.rewards (redeemed_by);
create index if not exists stamp_events_staff_idx on public.stamp_events (staff_id);

-- ─── 2. Faster security rules ───────────────────────────────────────────────────────

alter policy "Members read their own profile" on public.profiles using (id = (select auth.uid()));
alter policy "Members edit their own profile" on public.profiles
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
alter policy "Members read their own rewards" on public.rewards using (user_id = (select auth.uid()));
alter policy "Members read their own stamps" on public.stamp_events using (user_id = (select auth.uid()));
alter policy "Members manage their own push tokens" on public.push_tokens
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ─── 3. No stamping or redeeming your own card ──────────────────────────────────────

create or replace function public.staff_add_stamp(p_token text, p_branch text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  card_size constant int := 10;
  cooldown constant interval := interval '2 hours';
  uid uuid;
  p public.profiles;
begin
  perform public.assert_staff();
  uid := public.scan_token_user(p_token);
  if uid = auth.uid() then
    raise exception 'Staff can''t stamp their own card' using errcode = '42501';
  end if;
  select * into p from public.profiles where id = uid for update;

  if p.stamps >= card_size then
    raise exception 'Card is full — redeem the free gyro first';
  end if;
  if p.last_stamp_at > now() - cooldown then
    raise exception 'Already stamped at % — one stamp per visit',
      to_char(p.last_stamp_at at time zone 'Africa/Johannesburg', 'HH24:MI');
  end if;

  insert into public.stamp_events (user_id, staff_id, branch_id) values (uid, auth.uid(), p_branch);
  update public.profiles set stamps = stamps + 1, last_stamp_at = now() where id = uid;

  if p.stamps + 1 = card_size then
    insert into public.rewards (user_id, kind, title, details)
    values (uid, 'card', 'Free Gyro', 'Loyalty card complete — ten evil eyes!');
  end if;

  return public.staff_lookup(p_token);
end $$;

create or replace function public.staff_redeem_reward(p_token text, p_reward_id uuid, p_branch text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid;
  k text;
begin
  perform public.assert_staff();
  uid := public.scan_token_user(p_token);
  if uid = auth.uid() then
    raise exception 'Staff can''t redeem their own rewards' using errcode = '42501';
  end if;

  update public.rewards
     set redeemed_at = now(), redeemed_by = auth.uid(), branch_id = p_branch
   where id = p_reward_id and user_id = uid and redeemed_at is null and (expires_at is null or expires_at > now())
  returning kind into k;

  if k is null then
    raise exception 'This reward has already been used or has expired';
  end if;
  if k = 'card' then
    update public.profiles set stamps = 0, cards_completed = cards_completed + 1 where id = uid;
  end if;

  return public.staff_lookup(p_token);
end $$;

-- ─── 4. Birthdays added later wait 30 days ──────────────────────────────────────────

-- When the birthday was first saved after joining; null = given at sign-up (counts straight away).
alter table public.profiles add column if not exists birthday_set_at timestamptz;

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
  if old.birthday_month is null and new.birthday_month is not null then
    new.birthday_set_at := now();
  end if;
  return new;
end $$;

create or replace function public.grant_birthday_rewards() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Africa/Johannesburg')::date;
  feb_has_28 boolean := extract(day from (date_trunc('year', today) + interval '2 months - 1 day')) = 28;
  m record;
  granted int := 0;
begin
  for m in
    select p.id from public.profiles p
    where p.birthday_month = extract(month from today)
      and (p.birthday_day = extract(day from today)
           -- 29 February birthdays are celebrated on the 28th in non-leap years
           or (p.birthday_month = 2 and p.birthday_day = 29 and extract(day from today) = 28 and feb_has_28))
      and (p.birthday_set_at is null or p.birthday_set_at <= now() - interval '30 days')
      and not exists (
        select 1 from public.rewards r
        where r.user_id = p.id and r.kind = 'birthday' and r.created_at > now() - interval '300 days')
  loop
    insert into public.rewards (user_id, kind, title, details, expires_at)
    values (m.id, 'birthday', 'Free Baklava', 'Happy birthday! A free baklava with any purchase.',
            (today + 7)::timestamp at time zone 'Africa/Johannesburg');
    perform public.send_push(array[m.id], 'Happy birthday from SouvLucky! 🎂',
            'A free baklava is waiting for you — valid for 7 days with any purchase.', '{"screen": "rewards"}'::jsonb);
    granted := granted + 1;
  end loop;
  return granted;
end $$;

commit;
