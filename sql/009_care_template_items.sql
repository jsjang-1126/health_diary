alter table care_templates
  add column if not exists sort_order integer not null default 0,
  add column if not exists is_system_default boolean not null default false;

create unique index if not exists idx_care_templates_category_name
  on care_templates(care_category, name);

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

create index if not exists idx_care_template_items_template_id on care_template_items(care_template_id);
create index if not exists idx_care_template_items_record_item_code on care_template_items(record_item_code);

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

create index if not exists idx_patient_care_program_items_program_id on patient_care_program_items(patient_care_program_id);
create index if not exists idx_patient_care_program_items_record_item_code on patient_care_program_items(record_item_code);

insert into care_templates (name, care_category, status, description, recommended_record_types, sort_order, is_system_default)
values
  ('당뇨 기본 관리 템플릿', 'DIABETES', 'active', '혈당, 복약, 몸무게, 증상 메모를 기본으로 제안합니다.', '["BLOOD_GLUCOSE","MEDICATION_TAKEN","BODY_WEIGHT","SYMPTOM_MEMO"]'::jsonb, 10, true),
  ('혈압 기본 관리 템플릿', 'BLOOD_PRESSURE', 'active', '혈압, 맥박, 복약, 몸무게를 기본으로 제안합니다.', '["SYSTOLIC_BP","DIASTOLIC_BP","PULSE","MEDICATION_TAKEN","BODY_WEIGHT"]'::jsonb, 20, true),
  ('골절 회복 기본 템플릿', 'FRACTURE_RECOVERY', 'active', '통증 점수, 체온, 증상 메모를 기본으로 제안합니다.', '["PAIN_SCORE","BODY_TEMPERATURE","SYMPTOM_MEMO"]'::jsonb, 30, true)
on conflict (care_category, name) do update set
  status = excluded.status,
  description = excluded.description,
  recommended_record_types = excluded.recommended_record_types,
  sort_order = excluded.sort_order,
  is_system_default = excluded.is_system_default,
  updated_at = now();

insert into care_template_items (
  care_template_id,
  record_item_code,
  item_label,
  value_type_code,
  unit_code,
  schedule_code,
  reference_range_code,
  is_required,
  default_enabled,
  default_include_in_submit,
  sort_order
)
select template.id, item.record_item_code, item.item_label, item.value_type_code, item.unit_code, item.schedule_code, item.reference_range_code, item.is_required, item.default_enabled, item.default_include_in_submit, item.sort_order
from (
  values
    ('DIABETES', '당뇨 기본 관리 템플릿', 'BLOOD_GLUCOSE', '혈당', 'NUMBER', 'MG_DL', 'DAILY_N_TIMES', 'FASTING_GLUCOSE_DEFAULT', true, true, true, 10),
    ('DIABETES', '당뇨 기본 관리 템플릿', 'MEDICATION_TAKEN', '복약 여부', 'BOOLEAN', null, 'DAILY_N_TIMES', null, false, true, true, 20),
    ('DIABETES', '당뇨 기본 관리 템플릿', 'BODY_WEIGHT', '몸무게', 'NUMBER', 'KG', 'DAILY', null, false, true, true, 30),
    ('DIABETES', '당뇨 기본 관리 템플릿', 'SYMPTOM_MEMO', '증상 메모', 'TEXT', null, 'EVENT_BASED', null, false, true, true, 40),

    ('BLOOD_PRESSURE', '혈압 기본 관리 템플릿', 'SYSTOLIC_BP', '수축기 혈압', 'NUMBER', 'MMHG', 'DAILY_N_TIMES', 'BP_DEFAULT', true, true, true, 10),
    ('BLOOD_PRESSURE', '혈압 기본 관리 템플릿', 'DIASTOLIC_BP', '이완기 혈압', 'NUMBER', 'MMHG', 'DAILY_N_TIMES', 'BP_DEFAULT', true, true, true, 20),
    ('BLOOD_PRESSURE', '혈압 기본 관리 템플릿', 'PULSE', '맥박', 'NUMBER', null, 'DAILY_N_TIMES', null, false, true, true, 30),
    ('BLOOD_PRESSURE', '혈압 기본 관리 템플릿', 'MEDICATION_TAKEN', '복약 여부', 'BOOLEAN', null, 'DAILY_N_TIMES', null, false, true, true, 40),
    ('BLOOD_PRESSURE', '혈압 기본 관리 템플릿', 'BODY_WEIGHT', '몸무게', 'NUMBER', 'KG', 'WEEKLY', null, false, true, true, 50),

    ('FRACTURE_RECOVERY', '골절 회복 기본 템플릿', 'PAIN_SCORE', '통증 점수', 'SCALE', 'POINT', 'DAILY', 'PAIN_SCORE_DEFAULT', true, true, true, 10),
    ('FRACTURE_RECOVERY', '골절 회복 기본 템플릿', 'BODY_TEMPERATURE', '체온', 'NUMBER', 'CELSIUS', 'EVENT_BASED', null, false, true, true, 20),
    ('FRACTURE_RECOVERY', '골절 회복 기본 템플릿', 'SYMPTOM_MEMO', '증상 메모', 'TEXT', null, 'EVENT_BASED', null, false, true, true, 30)
) as item(care_category, template_name, record_item_code, item_label, value_type_code, unit_code, schedule_code, reference_range_code, is_required, default_enabled, default_include_in_submit, sort_order)
join care_templates template on template.care_category = item.care_category and template.name = item.template_name
on conflict (care_template_id, record_item_code) do update set
  item_label = excluded.item_label,
  value_type_code = excluded.value_type_code,
  unit_code = excluded.unit_code,
  schedule_code = excluded.schedule_code,
  reference_range_code = excluded.reference_range_code,
  is_required = excluded.is_required,
  default_enabled = excluded.default_enabled,
  default_include_in_submit = excluded.default_include_in_submit,
  sort_order = excluded.sort_order,
  updated_at = now();
