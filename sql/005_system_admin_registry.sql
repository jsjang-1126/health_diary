create table if not exists patients (
  id uuid primary key default uuid_generate_v4(),
  display_name text not null,
  birth_year integer,
  gender text,
  usage_status text not null default 'active',
  primary_care_category text,
  memo text,
  last_seen_at timestamptz,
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

create index if not exists idx_patients_usage_status on patients(usage_status);
create index if not exists idx_patients_primary_care_category on patients(primary_care_category);
create index if not exists idx_hospital_patient_links_hospital_id on hospital_patient_links(hospital_id);
create index if not exists idx_hospital_patient_links_patient_id on hospital_patient_links(patient_id);
create index if not exists idx_patient_care_programs_patient_id on patient_care_programs(patient_id);
create index if not exists idx_patient_care_programs_hospital_id on patient_care_programs(hospital_id);
create index if not exists idx_patient_care_program_items_program_id on patient_care_program_items(patient_care_program_id);
create index if not exists idx_patient_care_program_items_record_item_code on patient_care_program_items(record_item_code);
create index if not exists idx_care_templates_care_category on care_templates(care_category);
create unique index if not exists idx_care_templates_category_name on care_templates(care_category, name);
create index if not exists idx_care_template_items_template_id on care_template_items(care_template_id);
create index if not exists idx_care_template_items_record_item_code on care_template_items(record_item_code);
