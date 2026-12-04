-- MICTEN schema. Run once in Supabase: SQL Editor > New query > paste > Run.
create type user_role as enum ('customer','technician','admin');
create type booking_status as enum ('Pending','Accepted','Rejected','In Progress','Completed','Cancelled');

create table profiles (id uuid primary key references auth.users on delete cascade, role user_role not null default 'customer',
  full_name text not null default '', phone text, email text, address text, created_at timestamptz default now());
create table customers (profile_id uuid primary key references profiles on delete cascade);
create table services (id serial primary key, name text unique not null, description text, active boolean default true,
  commission_rate numeric(5,2) check (commission_rate between 0 and 100)); -- null = use default
create table technicians (id uuid primary key default gen_random_uuid(), profile_id uuid unique references profiles on delete set null,
  full_name text not null, phone text, location text, skills text, experience_years int, bio text, photo_url text,
  availability text not null default 'Pending verification', status text not null default 'pending' check (status in ('pending','approved','rejected')),
  is_sample boolean not null default false, created_at timestamptz default now());
create table technician_services (technician_id uuid references technicians on delete cascade, service_id int references services on delete cascade, primary key (technician_id, service_id));
create table bookings (id uuid primary key default gen_random_uuid(),
  code text unique not null default 'MIC-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  customer_id uuid not null references profiles, technician_id uuid not null references technicians, service_id int references services,
  customer_name text not null, customer_phone text not null, problem text not null, location text not null,
  preferred_date date, preferred_time time, status booking_status not null default 'Pending', amount numeric(12,2), created_at timestamptz default now());
create table reviews (id uuid primary key default gen_random_uuid(), booking_id uuid unique not null references bookings on delete cascade,
  customer_id uuid not null references profiles, technician_id uuid not null references technicians,
  rating int not null check (rating between 1 and 5), comment text, created_at timestamptz default now());
create table payments (id uuid primary key default gen_random_uuid(), booking_id uuid not null references bookings on delete cascade, amount numeric(12,2) not null,
  method text not null, collected_by text not null check (collected_by in ('MICTEN','technician')), created_at timestamptz default now());
create table commission_transactions (id uuid primary key default gen_random_uuid(), booking_id uuid unique not null references bookings on delete cascade,
  technician_id uuid not null references technicians, service_amount numeric(12,2) not null, commission_rate numeric(5,2) not null,
  commission_amount numeric(12,2) not null, technician_earnings numeric(12,2) not null, created_at timestamptz default now());
create table admin_settings (key text primary key, value text not null);
create table contact_messages (id uuid primary key default gen_random_uuid(), name text not null, email text not null, phone text, message text not null, created_at timestamptz default now());

-- helpers
create function is_admin() returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;
create function my_role() returns user_role language sql security definer stable set search_path=public as $$ select role from profiles where id=auth.uid() $$;
create function my_tech_id() returns uuid language sql security definer stable set search_path=public as $$ select id from technicians where profile_id=auth.uid() $$;

-- new auth user -> profile (+ customer or technician row). Role can never be 'admin' from sign-up metadata.
create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare m jsonb := coalesce(new.raw_user_meta_data,'{}'::jsonb); r user_role := case when m->>'role'='technician' then 'technician' else 'customer' end; tid uuid;
begin
  insert into profiles(id,role,full_name,phone,email,address) values (new.id,r,coalesce(m->>'full_name',''),m->>'phone',new.email,m->>'address');
  if r='customer' then insert into customers(profile_id) values (new.id);
  else
    insert into technicians(profile_id,full_name,phone,location,skills,experience_years,bio)
    values (new.id,coalesce(m->>'full_name',''),m->>'phone',m->>'address',m->>'skills',nullif(m->>'experience','')::int,m->>'bio') returning id into tid;
    insert into technician_services select tid, value::int from jsonb_array_elements_text(coalesce(m->'service_ids','[]'::jsonb));
  end if; return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- users cannot promote themselves or self-approve
create function lock_fields() returns trigger language plpgsql security definer set search_path=public as $$
begin if auth.uid() is not null and not is_admin() then
  if tg_table_name='technicians' then new.status:=old.status; new.is_sample:=old.is_sample; else new.role:=old.role; end if;
end if; return new; end $$;
create trigger lock_profile before update on profiles for each row execute function lock_fields();
create trigger lock_tech before update on technicians for each row execute function lock_fields();

-- commission recorded automatically when a booking is completed (service rate, else admin default, else 10)
create function record_commission() returns trigger language plpgsql security definer set search_path=public as $$
declare r numeric; c numeric;
begin if new.status='Completed' and old.status<>'Completed' and new.amount is not null then
  select coalesce((select commission_rate from services where id=new.service_id),(select value::numeric from admin_settings where key='commission_rate'),10) into r;
  c := round(new.amount*r/100,2);
  insert into commission_transactions(booking_id,technician_id,service_amount,commission_rate,commission_amount,technician_earnings)
  values (new.id,new.technician_id,new.amount,r,c,new.amount-c) on conflict (booking_id) do nothing;
end if; return new; end $$;
create trigger on_booking_completed after update on bookings for each row execute function record_commission();

-- Row Level Security
alter table profiles enable row level security; alter table customers enable row level security; alter table services enable row level security;
alter table technicians enable row level security; alter table technician_services enable row level security; alter table bookings enable row level security;
alter table reviews enable row level security; alter table payments enable row level security; alter table commission_transactions enable row level security;
alter table admin_settings enable row level security; alter table contact_messages enable row level security;

create policy p_read on profiles for select using (id=auth.uid() or is_admin());
create policy p_upd on profiles for update using (id=auth.uid() or is_admin());
create policy c_read on customers for select using (profile_id=auth.uid() or is_admin());
create policy s_read on services for select using (true);
create policy s_admin on services for all using (is_admin()) with check (is_admin());
create policy t_read on technicians for select using (status='approved' or is_sample or profile_id=auth.uid() or is_admin());
create policy t_upd on technicians for update using (profile_id=auth.uid() or is_admin());
create policy t_admin on technicians for all using (is_admin()) with check (is_admin());
create policy ts_read on technician_services for select using (true);
create policy ts_own on technician_services for all using (technician_id=my_tech_id() or is_admin()) with check (technician_id=my_tech_id() or is_admin());
create policy b_cust_read on bookings for select using (customer_id=auth.uid());
create policy b_cust_ins on bookings for insert with check (customer_id=auth.uid() and my_role()='customer' and status='Pending');
create policy b_cust_cancel on bookings for update using (customer_id=auth.uid() and status='Pending') with check (customer_id=auth.uid() and status='Cancelled');
create policy b_tech_read on bookings for select using (technician_id=my_tech_id());
create policy b_tech_upd on bookings for update using (technician_id=my_tech_id()) with check (technician_id=my_tech_id());
create policy b_admin on bookings for all using (is_admin()) with check (is_admin());
create policy r_read on reviews for select using (true);
create policy r_ins on reviews for insert with check (customer_id=auth.uid() and exists (select 1 from bookings b where b.id=booking_id and b.customer_id=auth.uid() and b.status='Completed'));
create policy r_admin on reviews for all using (is_admin()) with check (is_admin());
create policy pay_read on payments for select using (exists (select 1 from bookings b where b.id=booking_id and (b.customer_id=auth.uid() or b.technician_id=my_tech_id())) or is_admin());
create policy pay_ins on payments for insert with check (exists (select 1 from bookings b where b.id=booking_id and b.technician_id=my_tech_id()) or is_admin());
create policy ct_read on commission_transactions for select using (technician_id=my_tech_id() or is_admin());
create policy as_read on admin_settings for select to authenticated using (true);
create policy as_admin on admin_settings for all using (is_admin()) with check (is_admin());
create policy cm_ins on contact_messages for insert with check (true);
create policy cm_read on contact_messages for select using (is_admin());

-- profile photos
insert into storage.buckets (id,name,public) values ('avatars','avatars',true) on conflict do nothing;
create policy av_read on storage.objects for select using (bucket_id='avatars');
create policy av_write on storage.objects for insert to authenticated with check (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy av_upd on storage.objects for update to authenticated using (bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

-- seed data
insert into admin_settings values ('commission_rate','10');
insert into services (name,description) values
 ('Electrical Repair','Wiring, switches, fittings and fault finding'),('Plumbing','Leaks, taps, pipes and fittings'),
 ('Washing Machine Repair','Diagnosis and repair of washing machines'),('Air Conditioner (AC) Repair and Installation','AC repair, installation and maintenance'),
 ('Refrigerator Repair','Cooling and electrical faults'),('Television Repair','Display, power and signal faults'),
 ('Computer and Laptop Repair','Hardware and software problems'),('General Appliance Maintenance','Servicing for home appliances'),
 ('General Technical Services','General technical help');
-- Initial sample technicians: details not yet verified, editable by admin
insert into technicians (full_name,phone,availability,status,is_sample) values
 ('Ram Prasad','9745389810','Pending verification','pending',true),('Bhola','9865507064','Pending verification','pending',true),('Krishna','9846089150','Pending verification','pending',true);
insert into technician_services select t.id, s.id from technicians t, services s where t.full_name in ('Ram Prasad','Bhola') and s.name='General Technical Services';
insert into technician_services select t.id, s.id from technicians t, services s where t.full_name='Krishna'
 and s.name in ('Washing Machine Repair','Air Conditioner (AC) Repair and Installation','General Appliance Maintenance');
