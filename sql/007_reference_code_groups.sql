insert into reference_codes (group_code, code, name, description, sort_order, status, metadata)
values
  ('REFERENCE_GROUP', 'REFERENCE_GROUP', '대분류', '기준정보 화면의 탭이 되는 대분류 코드', 0, 'active', null),
  ('REFERENCE_GROUP', 'CARE_CATEGORY', '관리 항목', '당뇨 관리, 혈압 관리, 골절 회복처럼 환자에게 적용할 수첩/관리 분류', 10, 'active', null),
  ('REFERENCE_GROUP', 'RECORD_ITEM', '기록 항목', '혈당, 수축기혈압, 복약 여부, 통증 점수처럼 실제 입력되는 항목', 20, 'active', null),
  ('REFERENCE_GROUP', 'VALUE_TYPE', '값 유형', 'number, boolean, text, enum, scale처럼 기록 항목의 값 타입', 30, 'active', null),
  ('REFERENCE_GROUP', 'UNIT', '단위', 'mg/dL, mmHg, kg, C, 점처럼 값 표시와 검증에 쓰는 단위', 40, 'active', null),
  ('REFERENCE_GROUP', 'RECORD_SCHEDULE', '기록 주기', '매일, 주 1회, 일 n회, 식후 2시간처럼 기록 빈도와 시점 정의', 50, 'active', null),
  ('REFERENCE_GROUP', 'REFERENCE_RANGE', '기준 범위', '항목별 참고 범위, 기준 초과 표시, 주의 단계 판단 코드', 60, 'active', null)
on conflict (group_code, code) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order,
  status = excluded.status,
  metadata = excluded.metadata,
  updated_at = now();
