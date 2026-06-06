-- Development helper only.
-- Supabase Auth Admin API 사용이 가능한 service role key가 없을 때,
-- Supabase SQL Editor에서 병원별 데모 관리자 계정을 직접 생성하기 위한 보조 SQL입니다.
--
-- Email/password rule:
--   admin+{license_mgt_no}@example.com
--   password = email
--
-- 주의:
-- - 이 SQL은 개발용입니다.
-- - auth 스키마를 직접 만지므로 배포/운영 환경에서는 사용하지 마세요.
-- - Supabase 프로젝트의 auth.identities 컬럼 구성이 다르면 identities insert 부분은 조정이 필요할 수 있습니다.

create extension if not exists pgcrypto;

with hospital_admin_seed as (
  select
    h.id as hospital_id,
    h.name as hospital_name,
    lower('admin+' || coalesce(h.license_mgt_no, h.id::text) || '@example.com') as email,
    h.name || ' 관리자' as display_name
  from hospitals h
  where not exists (
    select 1
    from hospital_users hu
    where hu.hospital_id = h.id
      and hu.role = 'admin'
  )
),
created_users as (
  insert into auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  )
  select
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    seed.email,
    crypt(seed.email, gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'display_name', seed.display_name,
      'hospital_name', seed.hospital_name
    ),
    now(),
    now()
  from hospital_admin_seed seed
  where not exists (
    select 1
    from auth.users au
    where au.email = seed.email
  )
  returning id, email
),
all_seed_users as (
  select
    seed.hospital_id,
    seed.display_name,
    au.id as user_id,
    au.email
  from hospital_admin_seed seed
  join auth.users au on au.email = seed.email
),
created_identities as (
  insert into auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
  )
  select
    gen_random_uuid(),
    seed_user.user_id,
    jsonb_build_object(
      'sub', seed_user.user_id::text,
      'email', seed_user.email
    ),
    'email',
    seed_user.email,
    now(),
    now(),
    now()
  from all_seed_users seed_user
  where not exists (
    select 1
    from auth.identities ai
    where ai.provider = 'email'
      and ai.user_id = seed_user.user_id
  )
  returning user_id
)
insert into hospital_users (
  hospital_id,
  user_id,
  role,
  display_name
)
select
  seed_user.hospital_id,
  seed_user.user_id,
  'admin',
  seed_user.display_name
from all_seed_users seed_user
where not exists (
  select 1
  from hospital_users hu
  where hu.hospital_id = seed_user.hospital_id
    and hu.role = 'admin'
);

select
  h.name as hospital_name,
  au.email,
  au.email as password
from hospital_users hu
join hospitals h on h.id = hu.hospital_id
join auth.users au on au.id = hu.user_id
where hu.role = 'admin'
order by h.license_mgt_no nulls last, h.name;
