-- Nabd Taiba Medical Clinic: HIMS modules (patients, beds, billing, pharmacy,
-- lab reports, inventory, staff management) with DEMO data.
-- Run once in Supabase > SQL Editor, after schema.sql and images.sql.
-- Safe to run twice: tables are created only if missing and demo data is added only once.
--
-- Every demo row has is_sample = true. In HIMS, editing a demo row turns it into
-- your own row, and "Remove all demo data" (Dashboard) deletes the rest.

-- ---------------------------------------------------------------------------
-- 1. Appointment statuses: add in_progress and completed
-- ---------------------------------------------------------------------------
alter table appointments drop constraint if exists appointments_status_check;
alter table appointments add constraint appointments_status_check
  check (status in ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled'));
alter table appointments add column if not exists is_sample boolean not null default false;

-- ---------------------------------------------------------------------------
-- 2. New tables
-- ---------------------------------------------------------------------------
create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mobile text,
  age text,
  gender text,
  notes text,
  is_sample boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists wards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text,
  is_sample boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists beds (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid references wards(id) on delete cascade,
  label text not null,
  status text not null default 'available' check (status in ('available', 'occupied', 'maintenance')),
  patient_name text,
  is_sample boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  number text,
  patient_name text not null,
  mobile text,
  description text,
  amount numeric not null default 0,
  paid numeric not null default 0,
  method text,
  status text not null default 'unpaid' check (status in ('unpaid', 'partial', 'paid')),
  issued_on date default current_date,
  is_sample boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists inventory_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'medicine' check (kind in ('medicine', 'supply')),
  name text not null,
  unit text,
  stock numeric not null default 0,
  reorder_level numeric not null default 0,
  price numeric,
  expiry date,
  is_sample boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists lab_reports (
  id uuid primary key default gen_random_uuid(),
  patient_name text not null,
  mobile text,
  test_name text not null,
  result_summary text,
  status text not null default 'ordered' check (status in ('ordered', 'in_progress', 'ready')),
  ordered_on date default current_date,
  is_sample boolean not null default false,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 3. Access: only super_admin and receptionist can use these tables
-- ---------------------------------------------------------------------------
alter table patients enable row level security;
alter table wards enable row level security;
alter table beds enable row level security;
alter table invoices enable row level security;
alter table inventory_items enable row level security;
alter table lab_reports enable row level security;

do $$
declare t text;
begin
  foreach t in array array['patients', 'wards', 'beds', 'invoices', 'inventory_items', 'lab_reports']
  loop
    execute format('drop policy if exists "staff manage %1$s" on %1$I', t);
    execute format(
      'create policy "staff manage %1$s" on %1$I for all
         using (staff_role() in (''super_admin'', ''receptionist''))
         with check (staff_role() in (''super_admin'', ''receptionist''))', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Staff management from HIMS (super_admin only)
--    The login itself is still created in Supabase > Authentication > Users.
-- ---------------------------------------------------------------------------
create or replace function list_staff()
returns table (user_id uuid, email text, role text)
language sql security definer stable set search_path = public as $$
  select s.user_id, u.email::text, s.role
  from staff s join auth.users u on u.id = s.user_id
  where staff_role() = 'super_admin'
  order by u.email
$$;

create or replace function grant_staff(p_email text, p_role text)
returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if staff_role() is distinct from 'super_admin' then raise exception 'not_allowed'; end if;
  if p_role not in ('super_admin', 'receptionist', 'content_editor') then raise exception 'bad_role'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'no_such_login'; end if;
  if uid = auth.uid() and p_role <> 'super_admin' then raise exception 'cannot_change_self'; end if;
  insert into staff (user_id, role) values (uid, p_role)
  on conflict (user_id) do update set role = excluded.role;
end $$;

create or replace function revoke_staff(p_user uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if staff_role() is distinct from 'super_admin' then raise exception 'not_allowed'; end if;
  if p_user = auth.uid() then raise exception 'cannot_change_self'; end if;
  delete from staff where user_id = p_user;
end $$;

grant execute on function list_staff() to authenticated;
grant execute on function grant_staff(text, text) to authenticated;
grant execute on function revoke_staff(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Remove all demo data in one go (super_admin only)
--    Does not touch real bookings, and does not touch the sample doctors,
--    services, packages or articles (remove those in their own tabs).
-- ---------------------------------------------------------------------------
create or replace function clear_sample_data()
returns void
language plpgsql security definer set search_path = public as $$
begin
  if staff_role() is distinct from 'super_admin' then raise exception 'not_allowed'; end if;
  delete from appointments where is_sample;
  delete from beds where is_sample;
  delete from wards where is_sample;
  delete from patients where is_sample;
  delete from invoices where is_sample;
  delete from inventory_items where is_sample;
  delete from lab_reports where is_sample;
end $$;

grant execute on function clear_sample_data() to authenticated;

-- ---------------------------------------------------------------------------
-- 6. DEMO DATA (added only once)
-- ---------------------------------------------------------------------------
do $$
declare
  docs uuid[];
  d uuid;
  s uuid;
  i int;
  statuses text[] := array['completed', 'completed', 'confirmed', 'completed', 'pending', 'in_progress', 'confirmed', 'completed', 'cancelled'];
  w1 uuid; w2 uuid; w3 uuid; w4 uuid;
  w uuid;
  n int;
begin
  if exists (select 1 from patients where is_sample) then
    return;
  end if;

  -- Patients
  for i in 1..10 loop
    insert into patients (name, mobile, age, gender, notes, is_sample)
    values (
      'Demo Patient ' || lpad(i::text, 2, '0'),
      '+96650000' || lpad(i::text, 4, '0'),
      (20 + i * 4)::text,
      case when i % 2 = 0 then 'Female' else 'Male' end,
      'Demo record. Edit or delete it from HIMS.',
      true
    );
  end loop;

  -- Wards and beds
  insert into wards (name, kind, is_sample) values ('General Ward', 'General', true) returning id into w1;
  insert into wards (name, kind, is_sample) values ('Pediatric Ward', 'Pediatrics', true) returning id into w2;
  insert into wards (name, kind, is_sample) values ('Observation Room', 'Observation', true) returning id into w3;
  insert into wards (name, kind, is_sample) values ('Day Care', 'Day care', true) returning id into w4;

  n := 0;
  foreach w in array array[w1, w2, w3, w4]
  loop
    for i in 1..6 loop
      n := n + 1;
      insert into beds (ward_id, label, status, patient_name, is_sample)
      values (
        w,
        'Bed ' || i,
        case when n % 4 = 0 then 'available' when n % 11 = 0 then 'maintenance' else 'occupied' end,
        null,
        true
      );
    end loop;
  end loop;
  update beds set patient_name = 'Demo Patient' where is_sample and status = 'occupied';

  -- Invoices
  for i in 1..8 loop
    insert into invoices (number, patient_name, mobile, description, amount, paid, method, status, issued_on, is_sample)
    values (
      'INV-DEMO-' || lpad(i::text, 3, '0'),
      'Demo Patient ' || lpad(i::text, 2, '0'),
      '+96650000' || lpad(i::text, 4, '0'),
      case i % 3 when 0 then 'Consultation and lab tests' when 1 then 'Consultation' else 'Health checkup package' end,
      case i % 3 when 0 then 350 when 1 then 150 else 600 end,
      case when i % 4 = 0 then 0 when i % 4 = 1 then 100 else case i % 3 when 0 then 350 when 1 then 150 else 600 end end,
      case when i % 2 = 0 then 'Card' else 'Cash' end,
      case when i % 4 = 0 then 'unpaid' when i % 4 = 1 then 'partial' else 'paid' end,
      current_date - (i % 7),
      true
    );
  end loop;

  -- Pharmacy and inventory
  insert into inventory_items (kind, name, unit, stock, reorder_level, price, expiry, is_sample) values
    ('medicine', 'Paracetamol 500 mg', 'tablets', 480, 100, 0.5, current_date + 540, true),
    ('medicine', 'Amoxicillin 500 mg', 'capsules', 90, 100, 1.2, current_date + 300, true),
    ('medicine', 'Oral rehydration salts', 'sachets', 150, 50, 1.5, current_date + 420, true),
    ('medicine', 'Cetirizine 10 mg', 'tablets', 260, 80, 0.8, current_date + 480, true),
    ('medicine', 'Ibuprofen 400 mg', 'tablets', 40, 100, 0.7, current_date + 200, true),
    ('supply', 'Disposable gloves (box)', 'boxes', 25, 10, 18, null, true),
    ('supply', 'Syringes 5 ml', 'pieces', 600, 200, 0.4, current_date + 700, true),
    ('supply', 'Face masks (box)', 'boxes', 8, 10, 12, null, true),
    ('supply', 'Alcohol swabs', 'pieces', 900, 300, 0.1, current_date + 365, true),
    ('supply', 'Examination paper roll', 'rolls', 14, 6, 9, null, true);

  -- Lab reports (text only, no files)
  for i in 1..8 loop
    insert into lab_reports (patient_name, mobile, test_name, result_summary, status, ordered_on, is_sample)
    values (
      'Demo Patient ' || lpad(i::text, 2, '0'),
      '+96650000' || lpad(i::text, 4, '0'),
      (array['Complete Blood Count', 'HbA1c', 'Lipid Profile', 'Vitamin D', 'Urine Routine', 'Liver Function', 'Thyroid Profile', 'Blood Glucose'])[i],
      case when i % 3 = 0 then null else 'Demo result. Replace with the real result summary.' end,
      case when i % 3 = 0 then 'ordered' when i % 3 = 1 then 'ready' else 'in_progress' end,
      current_date - (i % 5),
      true
    );
  end loop;

  -- Demo appointments across the last week and the next two days, so charts have data
  select array_agg(id order by name_en) into docs from doctors where active;
  if docs is not null and array_length(docs, 1) > 0 then
    for i in 1..36 loop
      d := docs[(i % array_length(docs, 1)) + 1];
      select service_id into s from doctors where id = d;
      insert into appointments (
        reference, service_id, doctor_id, appointment_date, time_slot,
        patient_name, mobile, preferred_lang, pdpl_consent, status, is_sample, created_at
      ) values (
        'DEMO-' || lpad(i::text, 3, '0'),
        s,
        d,
        current_date + (2 - (i % 9)),
        (array['09:30', '10:30', '11:30', '16:30', '17:30', '18:30'])[(i / 9) % 6 + 1],
        'Demo Patient ' || lpad(((i % 10) + 1)::text, 2, '0'),
        '+96650000' || lpad(((i % 10) + 1)::text, 4, '0'),
        case when i % 2 = 0 then 'ar' else 'en' end,
        true,
        statuses[(i % 9) + 1],
        true,
        now() - ((6 - (i % 7)) || ' days')::interval
      )
      on conflict do nothing;
    end loop;
  end if;
end $$;
