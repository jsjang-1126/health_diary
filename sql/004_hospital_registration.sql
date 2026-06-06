alter table hospitals
  add column if not exists license_mgt_no text,
  add column if not exists road_address text,
  add column if not exists lot_address text,
  add column if not exists postal_code text,
  add column if not exists business_status_name text,
  add column if not exists business_status_code text,
  add column if not exists detail_status_name text,
  add column if not exists detail_status_code text,
  add column if not exists license_date text,
  add column if not exists medical_institution_type text,
  add column if not exists business_type_name text,
  add column if not exists doctor_count integer,
  add column if not exists bed_count integer,
  add column if not exists room_count integer,
  add column if not exists department_names text,
  add column if not exists total_area numeric,
  add column if not exists coordinate_x text,
  add column if not exists coordinate_y text,
  add column if not exists raw_license_data jsonb;

create unique index if not exists idx_hospitals_license_mgt_no
  on hospitals(license_mgt_no)
  where license_mgt_no is not null;

create unique index if not exists idx_hospital_users_user_id
  on hospital_users(user_id);
