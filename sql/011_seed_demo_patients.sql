insert into patients (
  display_name,
  resident_birth_code,
  resident_gender_digit,
  phone,
  birth_year,
  gender,
  address,
  blood_type,
  height_cm,
  weight_kg,
  usage_status,
  primary_care_category,
  special_notes,
  memo,
  last_seen_at,
  registered_at
)
values
  ('홍길동', '700101', '1', '01090000001', 1970, 'M', '서울특별시 중구', 'A+', 172, 72.5, 'active', 'BLOOD_PRESSURE', '아침 혈압 기록을 주로 사용', 'demo patient', now(), now()),
  ('김영희', '760215', '2', '01090000002', 1976, 'F', '서울특별시 마포구', 'B+', 160, 58.2, 'active', 'DIABETES', '공복혈당 기록 중심', 'demo patient', now(), now()),
  ('박철수', '820703', '1', '01090000003', 1982, 'M', '경기도 성남시', 'O+', 178, 81.0, 'active', 'FRACTURE_RECOVERY', '손목 골절 회복 관리', 'demo patient', now(), now()),
  ('이민아', '901120', '2', '01090000004', 1990, 'F', '부산광역시 해운대구', 'AB+', 165, 54.8, 'active', 'DIABETES', '복약 여부 함께 기록', 'demo patient', now(), now()),
  ('최준호', '680430', '1', '01090000005', 1968, 'M', '대구광역시 수성구', 'A-', 170, 75.1, 'active', 'BLOOD_PRESSURE', '맥박 기록 포함', 'demo patient', now(), now()),
  ('정수진', '730909', '2', '01090000006', 1973, 'F', '인천광역시 연수구', 'O-', 158, 61.4, 'active', 'BLOOD_PRESSURE', '체중 관리 병행', 'demo patient', now(), now()),
  ('강도윤', '011225', '3', '01090000007', 2001, 'M', '대전광역시 유성구', 'B-', 181, 77.3, 'active', 'FRACTURE_RECOVERY', '운동 후 통증 메모', 'demo patient', now(), now()),
  ('윤서연', '050514', '4', '01090000008', 2005, 'F', '광주광역시 북구', 'AB-', 162, 52.0, 'active', 'DIABETES', '식후 혈당 확인', 'demo patient', now(), now()),
  ('장현우', '640811', '1', '01090000009', 1964, 'M', '울산광역시 남구', 'O+', 169, 69.7, 'active', 'BLOOD_PRESSURE', '주 1회 체중 기록', 'demo patient', now(), now()),
  ('한지민', '881003', '2', '01090000010', 1988, 'F', '경기도 고양시', 'A+', 164, 56.6, 'active', 'FRACTURE_RECOVERY', '체온은 필요 시 기록', 'demo patient', now(), now());
