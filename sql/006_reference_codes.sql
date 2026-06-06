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

create index if not exists idx_reference_codes_group_code on reference_codes(group_code);
create index if not exists idx_reference_codes_status on reference_codes(status);
create index if not exists idx_reference_codes_sort_order on reference_codes(group_code, sort_order);

insert into reference_codes (group_code, code, name, description, sort_order, status, metadata)
values
  ('REFERENCE_GROUP', 'REFERENCE_GROUP', '대분류', '기준정보 화면의 탭이 되는 대분류 코드', 0, 'active', null),
  ('REFERENCE_GROUP', 'CARE_CATEGORY', '관리 항목', '당뇨 관리, 혈압 관리, 골절 회복처럼 환자에게 적용할 수첩/관리 분류', 10, 'active', null),
  ('REFERENCE_GROUP', 'RECORD_ITEM', '기록 항목', '혈당, 수축기혈압, 복약 여부, 통증 점수처럼 실제 입력되는 항목', 20, 'active', null),
  ('REFERENCE_GROUP', 'VALUE_TYPE', '값 유형', 'number, boolean, text, enum, scale처럼 기록 항목의 값 타입', 30, 'active', null),
  ('REFERENCE_GROUP', 'UNIT', '단위', 'mg/dL, mmHg, kg, C, 점처럼 값 표시와 검증에 쓰는 단위', 40, 'active', null),
  ('REFERENCE_GROUP', 'RECORD_SCHEDULE', '기록 주기', '매일, 주 1회, 일 n회, 식후 2시간처럼 기록 빈도와 시점 정의', 50, 'active', null),
  ('REFERENCE_GROUP', 'REFERENCE_RANGE', '기준 범위', '항목별 참고 범위, 기준 초과 표시, 주의 단계 판단 코드', 60, 'active', null),

  ('CARE_CATEGORY', 'DIABETES', '당뇨 관리', '혈당, 복약, 식사, 운동 기록 중심의 관리 항목', 10, 'active', '{"defaultRecordItems":["BLOOD_GLUCOSE","MEDICATION_TAKEN","MEAL_NOTE","EXERCISE"]}'::jsonb),
  ('CARE_CATEGORY', 'BLOOD_PRESSURE', '혈압 관리', '혈압, 맥박, 복약 기록 중심의 관리 항목', 20, 'active', '{"defaultRecordItems":["SYSTOLIC_BP","DIASTOLIC_BP","PULSE","MEDICATION_TAKEN"]}'::jsonb),
  ('CARE_CATEGORY', 'FRACTURE_RECOVERY', '골절 회복 관리', '통증, 재활 수행, 부종, 메모 중심의 관리 항목', 30, 'active', '{"defaultRecordItems":["PAIN_SCORE","REHAB_DONE","EDEMA","SYMPTOM_MEMO"]}'::jsonb),

  ('RECORD_ITEM', 'BLOOD_GLUCOSE', '혈당', '혈당 수치', 10, 'active', '{"valueType":"number","unit":"mg/dL"}'::jsonb),
  ('RECORD_ITEM', 'SYSTOLIC_BP', '수축기 혈압', '수축기 혈압 수치', 20, 'active', '{"valueType":"number","unit":"mmHg"}'::jsonb),
  ('RECORD_ITEM', 'DIASTOLIC_BP', '이완기 혈압', '이완기 혈압 수치', 30, 'active', '{"valueType":"number","unit":"mmHg"}'::jsonb),
  ('RECORD_ITEM', 'PULSE', '맥박', '분당 맥박 수', 40, 'active', '{"valueType":"number","unit":"bpm"}'::jsonb),
  ('RECORD_ITEM', 'MEDICATION_TAKEN', '복약 여부', '해당 시점의 복약 여부', 50, 'active', '{"valueType":"boolean"}'::jsonb),
  ('RECORD_ITEM', 'BODY_WEIGHT', '몸무게', '체중 수치', 60, 'active', '{"valueType":"number","unit":"kg"}'::jsonb),
  ('RECORD_ITEM', 'BODY_TEMPERATURE', '체온', '체온 수치', 70, 'active', '{"valueType":"number","unit":"C"}'::jsonb),
  ('RECORD_ITEM', 'PAIN_SCORE', '통증 점수', '0점부터 10점까지의 주관적 통증 점수', 80, 'active', '{"valueType":"scale","min":0,"max":10,"unit":"점"}'::jsonb),
  ('RECORD_ITEM', 'SYMPTOM_MEMO', '증상 메모', '환자가 입력하는 증상 또는 특이사항 메모', 90, 'active', '{"valueType":"text"}'::jsonb),

  ('VALUE_TYPE', 'NUMBER', '숫자', '정수 또는 소수 숫자 입력', 10, 'active', null),
  ('VALUE_TYPE', 'BOOLEAN', '참/거짓', '예/아니오 또는 수행/미수행 입력', 20, 'active', null),
  ('VALUE_TYPE', 'TEXT', '문자', '자유 메모 입력', 30, 'active', null),
  ('VALUE_TYPE', 'ENUM', '단일 선택', '정해진 선택지 중 하나 입력', 40, 'active', null),
  ('VALUE_TYPE', 'SCALE', '점수', '정해진 범위의 점수 입력', 50, 'active', null),

  ('UNIT', 'MG_DL', 'mg/dL', '혈당 단위', 10, 'active', null),
  ('UNIT', 'MMHG', 'mmHg', '혈압 단위', 20, 'active', null),
  ('UNIT', 'KG', 'kg', '체중 단위', 30, 'active', null),
  ('UNIT', 'CELSIUS', 'C', '체온 단위', 40, 'active', null),
  ('UNIT', 'POINT', '점', '점수 단위', 50, 'active', null),

  ('RECORD_SCHEDULE', 'DAILY', '매일', '하루 한 번 기록', 10, 'active', '{"period":"day","count":1}'::jsonb),
  ('RECORD_SCHEDULE', 'DAILY_N_TIMES', '일 n회', '하루에 여러 번 기록', 20, 'active', '{"period":"day","countType":"variable"}'::jsonb),
  ('RECORD_SCHEDULE', 'WEEKLY', '주 1회', '일주일에 한 번 기록', 30, 'active', '{"period":"week","count":1}'::jsonb),
  ('RECORD_SCHEDULE', 'EVENT_BASED', '필요 시', '증상 발생 또는 병원 안내에 따라 기록', 40, 'active', '{"period":"event"}'::jsonb),

  ('REFERENCE_RANGE', 'BP_DEFAULT', '혈압 기본 참고 기준', '수축기 140 이상 또는 이완기 90 이상 기준 초과 표시', 10, 'active', '{"systolic":{"over":140},"diastolic":{"over":90}}'::jsonb),
  ('REFERENCE_RANGE', 'FASTING_GLUCOSE_DEFAULT', '공복혈당 기본 참고 기준', '공복혈당 126 이상 기준 초과 표시', 20, 'active', '{"glucoseType":"fasting","over":126}'::jsonb),
  ('REFERENCE_RANGE', 'PAIN_SCORE_DEFAULT', '통증 점수 참고 기준', '7점 이상 확인 필요 표시', 30, 'active', '{"attention":4,"over":7}'::jsonb)
on conflict (group_code, code) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order,
  status = excluded.status,
  metadata = excluded.metadata,
  updated_at = now();
