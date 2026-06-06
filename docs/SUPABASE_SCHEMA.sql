-- Supabase 초기 스키마

create extension if not exists "uuid-ossp";

create table if not exists hospitals (
  id uuid primary key default uuid_generate_v4(),
  license_mgt_no text unique,
  name text not null,
  phone text,
  address text,
  road_address text,
  lot_address text,
  postal_code text,
  business_status_name text,
  business_status_code text,
  detail_status_name text,
  detail_status_code text,
  license_date text,
  medical_institution_type text,
  business_type_name text,
  doctor_count integer,
  bed_count integer,
  room_count integer,
  department_names text,
  total_area numeric,
  coordinate_x text,
  coordinate_y text,
  raw_license_data jsonb,
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists hospital_users (
  id uuid primary key default uuid_generate_v4(),
  hospital_id uuid not null references hospitals(id) on delete cascade,
  user_id uuid not null,
  role text not null default 'staff',
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists submit_sessions (
  id uuid primary key default uuid_generate_v4(),
  hospital_id uuid not null references hospitals(id) on delete cascade,
  submit_token_hash text not null,
  status text not null default 'waiting',
  expires_at timestamptz not null,
  submitted_at timestamptz,
  viewed_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);

create table if not exists submitted_health_data (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid not null references submit_sessions(id) on delete cascade,
  hospital_id uuid not null references hospitals(id) on delete cascade,
  patient_summary jsonb,
  submit_options jsonb,
  records jsonb,
  summary jsonb,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists patients (
  id uuid primary key default uuid_generate_v4(),
  display_name text not null,
  resident_birth_code text,
  resident_gender_digit text,
  phone text,
  birth_year integer,
  gender text,
  address text,
  blood_type text,
  height_cm numeric,
  weight_kg numeric,
  usage_status text not null default 'active',
  primary_care_category text,
  memo text,
  special_notes text,
  last_seen_at timestamptz,
  registered_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists hospital_patient_links (
  id uuid primary key default uuid_generate_v4(),
  hospital_id uuid not null references hospitals(id) on delete cascade,
  patient_id uuid not null references patients(id) on delete cascade,
  relationship_status text not null default 'active',
  care_category text,
  display_label text,
  memo text,
  linked_at timestamptz not null default now(),
  unlinked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (hospital_id, patient_id, care_category)
);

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

create table if not exists care_templates (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  care_category text not null,
  status text not null default 'active',
  description text,
  recommended_record_types jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_system_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists care_template_items (
  id uuid primary key default uuid_generate_v4(),
  care_template_id uuid not null references care_templates(id) on delete cascade,
  record_item_code text not null,
  item_label text,
  value_type_code text,
  unit_code text,
  schedule_code text,
  reference_range_code text,
  is_required boolean not null default false,
  default_enabled boolean not null default true,
  default_include_in_submit boolean not null default true,
  sort_order integer not null default 0,
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (care_template_id, record_item_code)
);

create table if not exists patient_care_programs (
  id uuid primary key default uuid_generate_v4(),
  patient_id uuid not null references patients(id) on delete cascade,
  hospital_id uuid references hospitals(id) on delete set null,
  care_template_id uuid references care_templates(id) on delete set null,
  care_category text not null,
  usage_status text not null default 'active',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  memo text,
  created_at timestamptz not null default now()
);

create table if not exists patient_care_program_items (
  id uuid primary key default uuid_generate_v4(),
  patient_care_program_id uuid not null references patient_care_programs(id) on delete cascade,
  record_item_code text not null,
  item_label text,
  value_type_code text,
  unit_code text,
  schedule_code text,
  reference_range_code text,
  is_required boolean not null default false,
  enabled boolean not null default true,
  include_in_submit boolean not null default true,
  sort_order integer not null default 0,
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_care_program_id, record_item_code)
);

create table if not exists system_admin_users (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique,
  role text not null default 'operator',
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists reference_codes (
  id uuid primary key default uuid_generate_v4(),
  group_code text not null,
  code text not null,
  name text not null,
  description text,
  sort_order integer not null default 0,
  status text not null default 'active',
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_code, code)
);

-- 인덱스
create index if not exists idx_submit_sessions_hospital_id on submit_sessions(hospital_id);
create index if not exists idx_submitted_health_data_session_id on submitted_health_data(session_id);
create index if not exists idx_submitted_health_data_hospital_id on submitted_health_data(hospital_id);
create unique index if not exists idx_hospital_users_user_id on hospital_users(user_id);
create unique index if not exists idx_hospitals_license_mgt_no on hospitals(license_mgt_no) where license_mgt_no is not null;
create index if not exists idx_patients_usage_status on patients(usage_status);
create index if not exists idx_patients_primary_care_category on patients(primary_care_category);
create index if not exists idx_patients_phone on patients(phone);
create index if not exists idx_patients_duplicate_warning on patients(display_name, resident_birth_code, resident_gender_digit, phone);
create index if not exists idx_hospital_patient_links_hospital_id on hospital_patient_links(hospital_id);
create index if not exists idx_hospital_patient_links_patient_id on hospital_patient_links(patient_id);
create index if not exists idx_patient_registered_hospitals_patient_id on patient_registered_hospitals(patient_id);
create index if not exists idx_patient_registered_hospitals_hospital_id on patient_registered_hospitals(hospital_id);
create index if not exists idx_patient_registered_hospitals_external_mgt_no on patient_registered_hospitals(external_management_number);
create index if not exists idx_patient_care_programs_patient_id on patient_care_programs(patient_id);
create index if not exists idx_patient_care_programs_hospital_id on patient_care_programs(hospital_id);
create index if not exists idx_patient_care_program_items_program_id on patient_care_program_items(patient_care_program_id);
create index if not exists idx_patient_care_program_items_record_item_code on patient_care_program_items(record_item_code);
create index if not exists idx_care_templates_care_category on care_templates(care_category);
create unique index if not exists idx_care_templates_category_name on care_templates(care_category, name);
create index if not exists idx_care_template_items_template_id on care_template_items(care_template_id);
create index if not exists idx_care_template_items_record_item_code on care_template_items(record_item_code);
create index if not exists idx_reference_codes_group_code on reference_codes(group_code);
create index if not exists idx_reference_codes_status on reference_codes(status);
create index if not exists idx_reference_codes_sort_order on reference_codes(group_code, sort_order);
