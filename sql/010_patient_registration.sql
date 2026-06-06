alter table patients
  add column if not exists resident_birth_code text,
  add column if not exists resident_gender_digit text,
  add column if not exists phone text,
  add column if not exists address text,
  add column if not exists blood_type text,
  add column if not exists height_cm numeric,
  add column if not exists weight_kg numeric,
  add column if not exists special_notes text,
  add column if not exists registered_at timestamptz not null default now();

create index if not exists idx_patients_phone on patients(phone);
create index if not exists idx_patients_duplicate_warning
  on patients(display_name, resident_birth_code, resident_gender_digit, phone);

create table if not exists patient_registered_hospitals (
  id uuid primary key default uuid_generate_v4(),
  patient_id uuid not null references patients(id) on delete cascade,
  hospital_id uuid references hospitals(id) on delete set null,
  external_management_number text,
  hospital_name text not null,
  phone text,
  road_address text,
  lot_address text,
  department_names text,
  raw_hospital_data jsonb,
  memo text,
  created_at timestamptz not null default now()
);

create index if not exists idx_patient_registered_hospitals_patient_id on patient_registered_hospitals(patient_id);
create index if not exists idx_patient_registered_hospitals_hospital_id on patient_registered_hospitals(hospital_id);
create index if not exists idx_patient_registered_hospitals_external_mgt_no on patient_registered_hospitals(external_management_number);
