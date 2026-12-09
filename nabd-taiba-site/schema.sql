-- Nabd Taiba Medical Clinic: Supabase schema
-- Run this once in Supabase > SQL Editor.

create extension if not exists pgcrypto;

-- ---------- Staff roles ----------
create table staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('super_admin', 'receptionist', 'content_editor'))
);

create or replace function staff_role() returns text
language sql security definer stable set search_path = public as $$
  select role from staff where user_id = auth.uid()
$$;

-- ---------- Content tables ----------
create table clinic_settings (
  id int primary key default 1 check (id = 1),
  clinic_name_en text not null default 'Nabd Taiba Medical Clinic',
  clinic_name_ar text not null default 'عيادة نبض طيبة الطبية',
  address_en text not null default 'Prince Abdulmajeed Road, Al Mughaysilah, Madinah, Saudi Arabia',
  address_ar text not null default 'طريق الأمير عبدالمجيد، المغيسلة، المدينة المنورة، المملكة العربية السعودية',
  phone text, whatsapp text, email text,
  working_hours_en text, working_hours_ar text,
  maps_url text,
  updated_at timestamptz default now()
);
insert into clinic_settings (id) values (1);

create table services (
  id uuid primary key default gen_random_uuid(),
  icon text default 'Stethoscope',
  title_en text not null, title_ar text not null,
  short_desc_en text, short_desc_ar text,
  full_desc_en text, full_desc_ar text,
  sort_order int default 0,
  active boolean default true
);

create table doctors (
  id uuid primary key default gen_random_uuid(),
  service_id uuid references services(id) on delete set null,
  name_en text not null, name_ar text not null,
  designation_en text, designation_ar text,
  qualifications_en text, qualifications_ar text,
  bio_en text, bio_ar text,
  languages text[] default '{Arabic,English}',
  schedule_days text[] default '{Sun,Mon,Tue,Wed,Thu}',
  time_slots text[] default '{}',
  fee_sar numeric,
  active boolean default true
);

create table packages (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  desc_en text, desc_ar text,
  items_en jsonb default '[]', items_ar jsonb default '[]',
  price_sar numeric,
  validity_en text, validity_ar text,
  active boolean default true
);

create table articles (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  category_en text, category_ar text,
  author_en text, author_ar text,
  reviewer_en text, reviewer_ar text,
  summary_en text, summary_ar text,
  content_en text, content_ar text,
  published boolean default false,
  published_on date default current_date
);

create table testimonials (
  id uuid primary key default gen_random_uuid(),
  patient_name text not null,
  body text not null,
  approved boolean default false
);

-- ---------- Appointments and messages ----------
create sequence booking_seq start 1001;

create table appointments (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  service_id uuid references services(id),
  doctor_id uuid references doctors(id),
  appointment_date date not null,
  time_slot text not null,
  patient_name text not null,
  mobile text not null,
  email text,
  age text,
  preferred_lang text check (preferred_lang in ('en', 'ar')),
  reason text,
  pdpl_consent boolean not null check (pdpl_consent = true),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz default now()
);

-- One active booking per doctor, date and slot. Cancelled bookings free the slot.
create unique index appointments_no_double_booking
  on appointments (doctor_id, appointment_date, time_slot)
  where status <> 'cancelled';

create table messages (
  id uuid primary key default gen_random_uuid(),
  name text not null, mobile text, email text,
  subject text not null, message text not null,
  pdpl_consent boolean not null check (pdpl_consent = true),
  status text default 'unread',
  created_at timestamptz default now()
);

-- ---------- Public booking functions ----------
-- Visitors never read the appointments table. They call these instead.

create or replace function get_booked_slots(p_doctor uuid, p_date date)
returns table (time_slot text)
language sql security definer stable set search_path = public as $$
  select time_slot from appointments
  where doctor_id = p_doctor and appointment_date = p_date and status <> 'cancelled'
$$;

create or replace function book_appointment(
  p_service uuid, p_doctor uuid, p_date date, p_slot text,
  p_name text, p_mobile text, p_email text, p_age text,
  p_lang text, p_reason text, p_consent boolean
) returns text
language plpgsql security definer set search_path = public as $$
declare ref text;
begin
  if not p_consent then raise exception 'consent_required'; end if;
  if length(trim(p_name)) < 2 or length(trim(p_mobile)) < 9 then raise exception 'invalid_details'; end if;
  if p_date < current_date then raise exception 'date_in_past'; end if;
  if not exists (select 1 from doctors where id = p_doctor and active and p_slot = any(time_slots)) then
    raise exception 'invalid_slot';
  end if;

  ref := 'NTM-' || to_char(now(), 'YYYY') || '-' || nextval('booking_seq');
  begin
    insert into appointments (reference, service_id, doctor_id, appointment_date, time_slot,
      patient_name, mobile, email, age, preferred_lang, reason, pdpl_consent)
    values (ref, p_service, p_doctor, p_date, p_slot,
      trim(p_name), trim(p_mobile), nullif(trim(p_email), ''), nullif(trim(p_age), ''),
      p_lang, nullif(trim(p_reason), ''), p_consent);
  exception when unique_violation then
    raise exception 'slot_taken';
  end;
  return ref;
end $$;

grant execute on function get_booked_slots(uuid, date) to anon, authenticated;
grant execute on function book_appointment(uuid, uuid, date, text, text, text, text, text, text, text, boolean) to anon, authenticated;

-- ---------- Row Level Security ----------
alter table staff enable row level security;
alter table clinic_settings enable row level security;
alter table services enable row level security;
alter table doctors enable row level security;
alter table packages enable row level security;
alter table articles enable row level security;
alter table testimonials enable row level security;
alter table appointments enable row level security;
alter table messages enable row level security;

-- Staff can read their own role row
create policy "staff read own" on staff for select using (user_id = auth.uid());

-- Public reads of website content
create policy "public read settings" on clinic_settings for select using (true);
create policy "public read services" on services for select using (active);
create policy "public read doctors" on doctors for select using (active);
create policy "public read packages" on packages for select using (active);
create policy "public read articles" on articles for select using (published);
create policy "public read testimonials" on testimonials for select using (approved);

-- Content editing: super_admin and content_editor
create policy "editors write settings" on clinic_settings for all
  using (staff_role() in ('super_admin', 'content_editor'))
  with check (staff_role() in ('super_admin', 'content_editor'));
create policy "editors write services" on services for all
  using (staff_role() in ('super_admin', 'content_editor'))
  with check (staff_role() in ('super_admin', 'content_editor'));
create policy "editors write doctors" on doctors for all
  using (staff_role() in ('super_admin', 'content_editor'))
  with check (staff_role() in ('super_admin', 'content_editor'));
create policy "editors write packages" on packages for all
  using (staff_role() in ('super_admin', 'content_editor'))
  with check (staff_role() in ('super_admin', 'content_editor'));
create policy "editors write articles" on articles for all
  using (staff_role() in ('super_admin', 'content_editor'))
  with check (staff_role() in ('super_admin', 'content_editor'));
create policy "editors read all content rows" on articles for select
  using (staff_role() in ('super_admin', 'content_editor'));
create policy "admin write testimonials" on testimonials for all
  using (staff_role() = 'super_admin') with check (staff_role() = 'super_admin');

-- Patient data: super_admin and receptionist only
create policy "staff read appointments" on appointments for select
  using (staff_role() in ('super_admin', 'receptionist'));
create policy "staff update appointments" on appointments for update
  using (staff_role() in ('super_admin', 'receptionist'))
  with check (staff_role() in ('super_admin', 'receptionist'));

-- Contact messages: anyone can send, only staff can read
create policy "public send message" on messages for insert
  with check (pdpl_consent = true);
create policy "staff read messages" on messages for select
  using (staff_role() in ('super_admin', 'receptionist'));
create policy "staff update messages" on messages for update
  using (staff_role() in ('super_admin', 'receptionist'));

-- ---------- First admin ----------
-- 1. Supabase > Authentication > Users > Add user (email + password).
-- 2. Copy that user's UID and run:
--    insert into staff (user_id, role) values ('PASTE-UID-HERE', 'super_admin');
