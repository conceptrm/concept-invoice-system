-- =============================================
-- CONCEPT INVOICE SYSTEM - Supabase Schema
-- Run this in Supabase SQL Editor
-- =============================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- =============================================
-- COMPANIES TABLE
-- =============================================
create table if not exists companies (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  prefix text not null,
  color text default '#c0392b',
  gstin text,
  pan text,
  address text,
  city text,
  state text default 'West Bengal',
  pin text,
  phone text,
  email text,
  bank text,
  accno text,
  ifsc text,
  branch text,
  upi text,
  logo text,
  signature text,
  stamp text,
  invoice_count integer default 0,
  financial_year text default '26-27',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- CUSTOMERS TABLE
-- =============================================
create table if not exists customers (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  gstin text,
  phone text,
  email text,
  address text,
  state text default 'West Bengal',
  city text,
  pincode text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- PRODUCTS TABLE
-- =============================================
create table if not exists products (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  hsn text,
  unit text default 'Nos',
  rate numeric(12,2) default 0,
  gst numeric(5,2) default 18,
  description text,
  category text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- INVOICES TABLE
-- =============================================
create table if not exists invoices (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid references companies(id),
  invoice_no text not null,
  inv_type text default 'tax',
  inv_template text default '1',
  date date not null,
  supply_type text default 'intra',
  place_of_supply text,
  transport text,
  vehicle text,
  customer_gstin text,
  customer_name text not null,
  customer_address text,
  customer_phone text,
  customer_email text,
  customer_state text,
  same_ship boolean default true,
  ship_name text,
  ship_address text,
  ship_state text,
  items jsonb not null default '[]',
  subtotal numeric(12,2) default 0,
  total_discount numeric(12,2) default 0,
  taxable_value numeric(12,2) default 0,
  total_cgst numeric(12,2) default 0,
  total_sgst numeric(12,2) default 0,
  total_igst numeric(12,2) default 0,
  total_tax numeric(12,2) default 0,
  round_off numeric(10,2) default 0,
  grand_total numeric(12,2) default 0,
  notes text,
  terms text,
  status text default 'unpaid',
  cancel_reason text,
  cancelled_at timestamp with time zone,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- INVOICE COUNTERS TABLE
-- =============================================
create table if not exists invoice_counters (
  id text primary key,
  counter integer default 0,
  updated_at timestamp with time zone default now()
);

-- =============================================
-- PAYMENTS TABLE
-- =============================================
create table if not exists payments (
  id uuid primary key default uuid_generate_v4(),
  invoice_id uuid references invoices(id) on delete cascade,
  date date not null,
  amount numeric(12,2) not null,
  mode text default 'cash',
  ref_no text,
  note text,
  created_at timestamp with time zone default now()
);

-- =============================================
-- QUOTATIONS TABLE
-- =============================================
create table if not exists quotations (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid references companies(id),
  quo_no text not null,
  date date not null,
  valid_until date,
  status text default 'draft',
  customer_name text not null,
  customer_gstin text,
  customer_phone text,
  customer_email text,
  customer_address text,
  customer_state text,
  items jsonb not null default '[]',
  subtotal numeric(12,2) default 0,
  total_discount numeric(12,2) default 0,
  taxable_value numeric(12,2) default 0,
  cgst numeric(12,2) default 0,
  sgst numeric(12,2) default 0,
  grand_total numeric(12,2) default 0,
  notes text,
  terms text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- PROFORMA INVOICES TABLE
-- =============================================
create table if not exists proforma_invoices (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid references companies(id),
  pi_no text not null,
  date date not null,
  valid_until date,
  supply_type text default 'intra',
  place_of_supply text,
  status text default 'draft',
  template text default '1',
  cust_gstin text,
  cust_name text not null,
  cust_phone text,
  cust_email text,
  cust_state text,
  cust_addr text,
  items jsonb not null default '[]',
  subtotal numeric(12,2) default 0,
  total_discount numeric(12,2) default 0,
  taxable_value numeric(12,2) default 0,
  total_cgst numeric(12,2) default 0,
  total_sgst numeric(12,2) default 0,
  total_igst numeric(12,2) default 0,
  total_tax numeric(12,2) default 0,
  grand_total numeric(12,2) default 0,
  notes text,
  terms text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- CREDIT/DEBIT NOTES TABLE
-- =============================================
create table if not exists cd_notes (
  id uuid primary key default uuid_generate_v4(),
  type text not null,
  company_id uuid references companies(id),
  note_no text not null,
  date date not null,
  ref_invoice text,
  reason text not null,
  supply_type text default 'intra',
  customer_name text not null,
  customer_gstin text,
  items jsonb not null default '[]',
  taxable_value numeric(12,2) default 0,
  cgst numeric(12,2) default 0,
  sgst numeric(12,2) default 0,
  igst numeric(12,2) default 0,
  grand_total numeric(12,2) default 0,
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- SERVICE HISTORY TABLE
-- =============================================
create table if not exists service_history (
  id uuid primary key default uuid_generate_v4(),
  customer_name text not null,
  model text not null,
  serial text,
  ton text,
  type text,
  gas_type text,
  install_date date,
  last_service date,
  next_service date,
  notes text,
  location text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- TECHNICIANS TABLE
-- =============================================
create table if not exists technicians (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  phone text,
  email text,
  address text,
  specialisation text default 'AC Servicing',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- SERVICE CALL REPORTS (TCR) TABLE
-- =============================================
create table if not exists tcr (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid references companies(id),
  technician_id uuid references technicians(id),
  tcr_no text not null,
  date date not null,
  time text,
  next_date date,
  status text default 'pending',
  cust_name text not null,
  cust_phone text,
  cust_addr text,
  equip_type text,
  model text,
  serial text,
  capacity text,
  gas_type text,
  location text,
  complaint text,
  work_done text,
  parts jsonb default '[]',
  labour numeric(12,2) default 0,
  visiting numeric(12,2) default 0,
  gas_chrg numeric(12,2) default 0,
  other_chrg numeric(12,2) default 0,
  other_chrg_desc text,
  discount numeric(12,2) default 0,
  parts_tot numeric(12,2) default 0,
  grand_total numeric(12,2) default 0,
  pay_status text default 'due',
  tech_pay_status text default 'due',
  collected numeric(12,2) default 0,
  remarks text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- CHALLANS TABLE
-- =============================================
create table if not exists challans (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid references companies(id),
  challan_no text not null,
  date date not null,
  status text default 'open',
  cust_name text not null,
  cust_gstin text,
  cust_phone text,
  cust_addr text,
  cust_state text,
  transport text,
  vehicle text,
  ref_inv text,
  purpose text default 'supply',
  items jsonb not null default '[]',
  total_qty numeric(12,2) default 0,
  total_amt numeric(12,2) default 0,
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- =============================================
-- INSERT DEFAULT DATA
-- =============================================

-- Insert default companies
insert into companies (id, name, prefix, color, gstin, pan, address, city, state, pin, phone, email, bank, accno, ifsc, branch, upi)
values 
  ('11111111-1111-1111-1111-111111111111', 'CONCEPT', 'CON', '#c0392b', '19AABCC1234D1Z5', 'AABCC1234D', 'Kolkata, West Bengal', 'Kolkata', 'West Bengal', '700001', '+91 98765 43210', 'concept@email.com', 'State Bank of India', '12345678901', 'SBIN0001234', 'Kolkata Main', 'concept@sbi'),
  ('22222222-2222-2222-2222-222222222222', 'JHARNA REFRIGERATION', 'JR', '#2980b9', '19AABCJ5678F1Z2', 'AABCJ5678F', 'Kolkata, West Bengal', 'Kolkata', 'West Bengal', '700002', '+91 98765 43211', 'jharna@email.com', 'Punjab National Bank', '98765432101', 'PUNB0011234', 'Kolkata', 'jharna@pnb'),
  ('33333333-3333-3333-3333-333333333333', 'RM ENTERPRISE', 'RM', '#27ae60', '19AABCR9012H1Z8', 'AABCR9012H', 'Kolkata, West Bengal', 'Kolkata', 'West Bengal', '700003', '+91 98765 43212', 'rmenterprise@email.com', 'HDFC Bank', '56789012301', 'HDFC0001234', 'Kolkata', 'rm@hdfc')
on conflict (id) do nothing;

-- Insert default customer
insert into customers (id, name, gstin, phone, email, address, state)
values ('44444444-4444-4444-4444-444444444444', 'Sample Customer', '19AABCS1234E1Z1', '9876543210', 'sample@mail.com', '123, Sample Street, Kolkata', 'West Bengal')
on conflict (id) do nothing;

-- Insert default products
insert into products (id, name, hsn, unit, rate, gst, description)
values 
  ('55555555-5555-5555-5555-555555555551', 'Split AC 1.5 Ton', '8415', 'Nos', 38000, 18, 'Split Air Conditioner 1.5 Ton'),
  ('55555555-5555-5555-5555-555555555552', 'Refrigerator 250L', '8418', 'Nos', 22000, 18, 'Double door refrigerator'),
  ('55555555-5555-5555-5555-555555555553', 'Ceiling Fan', '8414', 'Nos', 1800, 12, 'Premium ceiling fan'),
  ('55555555-5555-5555-5555-555555555554', 'Washing Machine', '8450', 'Nos', 28000, 18, 'Front load washing machine'),
  ('55555555-5555-5555-5555-555555555555', 'AC Installation', '998714', 'Job', 2500, 18, 'AC installation service'),
  ('55555555-5555-5555-5555-555555555556', 'AC Servicing', '998714', 'Job', 800, 18, 'AC servicing & gas charging'),
  ('55555555-5555-5555-5555-555555555557', 'Compressor', '8414', 'Nos', 8500, 18, 'AC compressor replacement'),
  ('55555555-5555-5555-5555-555555555558', 'Copper Pipe (per mtr)', '7411', 'Mtr', 350, 18, 'Copper pipe for AC')
on conflict (id) do nothing;

-- Insert invoice counters
insert into invoice_counters (id, counter) values ('CON', 0), ('JR', 0), ('RM', 0)
on conflict (id) do nothing;

-- =============================================
-- ENABLE ROW LEVEL SECURITY (disabled for no-auth)
-- =============================================
alter table companies enable row level security;
alter table customers enable row level security;
alter table products enable row level security;
alter table invoices enable row level security;
alter table invoice_counters enable row level security;
alter table payments enable row level security;
alter table quotations enable row level security;
alter table proforma_invoices enable row level security;
alter table cd_notes enable row level security;
alter table service_history enable row level security;
alter table technicians enable row level security;
alter table tcr enable row level security;
alter table challans enable row level security;

-- =============================================
-- PUBLIC ACCESS POLICIES (no auth required)
-- =============================================
drop policy if exists "Allow all" on companies;
drop policy if exists "Allow all" on customers;
drop policy if exists "Allow all" on products;
drop policy if exists "Allow all" on invoices;
drop policy if exists "Allow all" on invoice_counters;
drop policy if exists "Allow all" on payments;
drop policy if exists "Allow all" on quotations;
drop policy if exists "Allow all" on proforma_invoices;
drop policy if exists "Allow all" on cd_notes;
drop policy if exists "Allow all" on service_history;
drop policy if exists "Allow all" on technicians;
drop policy if exists "Allow all" on tcr;
drop policy if exists "Allow all" on challans;

create policy "Allow all" on companies for all using (true) with check (true);
create policy "Allow all" on customers for all using (true) with check (true);
create policy "Allow all" on products for all using (true) with check (true);
create policy "Allow all" on invoices for all using (true) with check (true);
create policy "Allow all" on invoice_counters for all using (true) with check (true);
create policy "Allow all" on payments for all using (true) with check (true);
create policy "Allow all" on quotations for all using (true) with check (true);
create policy "Allow all" on proforma_invoices for all using (true) with check (true);
create policy "Allow all" on cd_notes for all using (true) with check (true);
create policy "Allow all" on service_history for all using (true) with check (true);
create policy "Allow all" on technicians for all using (true) with check (true);
create policy "Allow all" on tcr for all using (true) with check (true);
create policy "Allow all" on challans for all using (true) with check (true);
