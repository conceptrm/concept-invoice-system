-- Run this in Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Create inventory table
create table inventory (
  id uuid primary key default uuid_generate_v4(),
  material_code text not null,
  material_description text not null,
  dp numeric(10,2) default 0,
  mrp numeric(10,2) default 0,
  qty integer default 0,
  date_of_billing date,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Create invoices table
create table invoices (
  id uuid primary key default uuid_generate_v4(),
  invoice_number text not null,
  date date not null,
  customer_name text not null,
  customer_address text,
  customer_gst text,
  items jsonb not null,
  subtotal numeric(12,2) default 0,
  cgst numeric(12,2) default 0,
  sgst numeric(12,2) default 0,
  total numeric(12,2) default 0,
  created_at timestamp with time zone default now()
);

-- Create invoice counter table
create table invoice_counter (
  id integer primary key default 1,
  counter integer default 0,
  financial_year text,
  last_reset text,
  constraint single_row check (id = 1)
);

-- Insert initial counter
insert into invoice_counter (id, counter, financial_year) values (1, 0, extract(year from current_date)::text);

-- Enable Row Level Security
alter table inventory enable row level security;
alter table invoices enable row level security;
alter table invoice_counter enable row level security;

-- Make tables publicly accessible (for demo - in production, use auth)
create policy "Allow all" on inventory for all using (true);
create policy "Allow all" on invoices for all using (true);
create policy "Allow all" on invoice_counter for all using (true);
