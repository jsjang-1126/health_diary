insert into reference_codes (group_code, code, name, description, sort_order, status, metadata)
values
  ('RECORD_ITEM', 'BODY_WEIGHT', '몸무게', '체중 수치', 60, 'active', '{"valueType":"number","unit":"kg"}'::jsonb),
  ('RECORD_ITEM', 'BODY_TEMPERATURE', '체온', '체온 수치', 70, 'active', '{"valueType":"number","unit":"C"}'::jsonb),
  ('RECORD_ITEM', 'PAIN_SCORE', '통증 점수', '0점부터 10점까지의 주관적 통증 점수', 80, 'active', '{"valueType":"scale","min":0,"max":10,"unit":"점"}'::jsonb),
  ('RECORD_ITEM', 'SYMPTOM_MEMO', '증상 메모', '환자가 입력하는 증상 또는 특이사항 메모', 90, 'active', '{"valueType":"text"}'::jsonb)
on conflict (group_code, code) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order,
  status = excluded.status,
  metadata = excluded.metadata,
  updated_at = now();
