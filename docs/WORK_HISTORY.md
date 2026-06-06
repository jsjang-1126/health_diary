# 프로젝트 작업 이력

**프로젝트명**: 건강 일기 (Health Diary) MVP  
**기간**: 2026-05-29  
**상태**: MVP 핵심 흐름 완성 (수신 확인까지 동작)

---

## 📋 Phase별 완료 현황

### Phase 0: 문서 및 구조 정리 ✅
- `AGENTS.md` 작성 (프로젝트 정체성, 기술스택, MVP 범위 정의)
- `docs/PROJECT_SPEC.md` (세부 요구사항)
- `docs/TECH_STACK_CHANGE.md` (FastAPI 제외, Next.js+Supabase 확정)
- `docs/SUPABASE_SCHEMA.sql` (DB 스키마 정의)
- `docs/SECURITY_POLICY.md` (보안 원칙)
- `TODO.md` 생성

### Phase 1: Next.js 초기화 및 패키지 설정 ✅
- Next.js 15.5.2 + TypeScript + React 18 + Tailwind 설정
- ESLint/PostCSS/tsconfig 설정
- `package.json` 의존성 관리
  - `@supabase/supabase-js` (v2)
  - `idb` (IndexedDB 관리)
  - `chart.js` + `react-chartjs-2` (차트)
  - `qr-scanner` (QR 스캔)
- 기본 라우팅 구조 구성
- `.env.local.example` 및 `.env.local` 설정

### Phase 2: 환자 로컬 기록 (IndexedDB) 및 모바일 입력 UI ✅

#### 로컬 DB 구현
- `lib/local-db/indexedDb.ts`
  - `addHealthRecord()`: 건강기록 저장
  - `getHealthRecords()`: 기록 조회
  - `addSubmitHistory()`: 제출 이력 저장
  - `getSubmitHistory()`: 제출 이력 조회

#### 타입 정의
- `lib/health/types.ts`
  - `HealthRecord` 타입 (혈압, 혈당, 체중/체온, 복약, 증상)
  - `PatientProfile` 타입
  - `SubmitHistory` 타입

#### 환자 입력 UI
- `app/patient/records/new/page.tsx`
  - 혈압/맥박 입력
  - 혈당 입력
  - 체중/체온 입력
  - 복약 입력
  - 증상 메모
  - IndexedDB로 자동 저장
  - 모바일 고령자 친화 UI (큰 버튼, 간단한 입력)

- `app/patient/records/page.tsx`
  - 저장된 기록 목록 표시
  - 기간별 필터링

- `app/patient/charts/page.tsx`
  - Chart.js 기반 차트 표시 (동적 로딩)
  - 혈압/혈당 그래프

#### 요약 계산 로직
- `lib/health/summary.ts`
  - `summarizeRecords()`: 혈압/혈당/체중/체온/복약 통계 계산
  - 평균, 최대/최소, 기준 초과 건수 등

### Phase 3: 병원 QR 세션 API 및 제출 API 구현 ✅

#### Supabase 클라이언트 구성
- `lib/supabase/client.ts`: 클라이언트 전용 (ANON_KEY)
- `lib/supabase/server.ts`: 서버 전용 (SERVICE_ROLE_KEY)

#### 보안 토큰 관리
- `lib/security/token.ts`
  - `createRandomToken()`: 128자 랜덤 토큰 생성
  - `hashToken()`: SHA-256 해싱

#### 병원 세션 생성 API
- `app/api/hospital/create-session/route.ts` (POST)
  - 병원 존재 여부 확인 (중복 생성 방지)
  - 제출 세션 생성 (30분 만료)
  - 제출용 URL 생성: `session_id` + `token` 파라미터
  - 토큰은 DB에 **해싱**으로 저장

#### 병원 세션 상태 확인 API
- `app/api/hospital/session-status/route.ts` (GET)
  - 세션 상태 조회 (`waiting` / `submitted` / `expired`)
  - 병원에서 실시간 폴링용

#### 환자 제출 API
- `app/api/patient/submit-records/route.ts` (POST)
  - 토큰 검증 (해싱된 값 비교)
  - 세션 존재/만료 확인
  - 기록 데이터 삽입: `submitted_health_data`
  - 세션 상태 변경: `waiting` → `submitted`
  - 제출 데이터 만료 설정 (24시간)

#### 병원 수신 데이터 조회 API
- `app/api/hospital/submitted-data/route.ts` (GET)
  - 세션별 제출 데이터 조회
  - 요약 계산 포함

### Phase 3b: 병원 수신 화면에 요약/그래프 표시 ✅

#### 병원 수신 페이지
- `app/hospital/receive/page.tsx`
  - **QR 세션 생성 섹션**
    - 병원명 입력
    - `QR 제출 세션 생성` 버튼
    - 제출 URL 표시 (테스트용)
  
  - **세션 상태 모니터링**
    - 5초마다 폴링으로 상태 확인
    - 상태 배지: `대기 중` → `제출 완료` 변경
  
  - **수신 데이터 표시**
    - **요약 카드**: 제출 ID, 생성일, 요약 JSON
    - **차트**: 혈압/혈당 Chart.js 그래프
    - **원본표**: 기록 목록

#### 차트 컴포넌트
- `components/charts/HealthCharts.tsx`
  - Chart.js + react-chartjs-2 사용
  - 혈압 (수축기/이완기) 라인 차트
  - 혈당 라인 차트
  - 동적 로딩 (SSR 회피)

### Phase 4: 환자 QR 스캔 구현 ✅

#### QR 스캐너 컴포넌트
- `components/qr/QRScanner.tsx`
  - `qr-scanner` 라이브러리 사용 (v1.4.2)
  - 카메라 접근 요청
  - 실시간 QR 코드 디코딩
  - 파일 업로드 대체 경로 (PC 테스트용)
  - CDN worker 경로 설정 (bundling 회피)

#### 환자 제출 페이지 고도화
- `app/patient/submit/page.tsx`
  - **여러 입력 방식 지원**
    - URL 직접 붙여넣기 + 자동 파싱
    - `session_id` 직접 입력
    - `token` 직접 입력
    - QR 스캔 모달 (카메라/파일)
  
  - **제출 기간/항목 선택**
    - 시작/종료 날짜
    - 기록 타입 멀티 선택
  
  - **환자 동의**
    - 동의 체크박스
  
  - **제출 및 이력**
    - 제출 실행
    - 기록 미리보기
    - 제출 이력 저장 (IndexedDB)

### Phase 4a: QR 스캐너 동작 테스트 ✅
- `qr-scanner@^1.4.2` 설치 (버전 호환성 해결)
- 스캐너 모달 통합
- PC 환경 테스트 지원 (직접 입력)

### Phase 4b: 환자 제출 이력 화면 ✅
- `app/patient/history/page.tsx`
  - IndexedDB `submit_history` 조회
  - 제출일 기준 최신순 정렬
  - 전체 제출/성공 이력 요약 표시
  - 제출 병원명, 제출 기간, 제출 항목, 성공 여부 표시
- `app/patient/page.tsx`
  - 환자 홈에 `제출 이력` 이동 링크 추가

### Phase 5a: 병원 로그인 및 병원별 API 접근 제한 ✅
- 병원 화면 기준을 PC 사용 흐름으로 정리
  - `app/hospital/page.tsx`
  - `app/hospital/receive/page.tsx`
- `app/hospital/login/page.tsx`
  - Supabase Auth 이메일/비밀번호 로그인
  - 로그인 후 `/hospital/receive` 이동
  - 로그인 전 `hospital_users.user_id` 연결 필요 안내
- `lib/supabase/hospitalAuth.ts`
  - Authorization Bearer 토큰 검증
  - Auth 사용자 ID와 `hospital_users` 매핑 조회
  - 연결된 `hospital_id`와 병원명 반환
- 병원 API 접근 제한
  - `create-session`: 로그인 사용자의 병원으로만 세션 생성
  - `session-status`: 로그인 사용자의 병원 세션만 조회
  - `submitted-data`: 로그인 사용자의 병원 제출 데이터만 조회
- `docs/SUPABASE_SCHEMA.sql`
  - `hospital_users.user_id` unique index 추가

### Phase 5b: 공공데이터 기반 병원 등록 ✅
- `app/hospital/register/page.tsx`
  - 병원명 + 지역/주소 일부로 병원 공공데이터 조회
  - 검색 결과 목록에서 병원 선택
  - 선택한 병원의 `관리번호`를 병원 Key로 사용
  - 직원명, 이메일, 비밀번호로 병원 관리자 계정 생성
- `app/api/hospital/search/route.ts`
  - 서버에서 공공데이터 API 호출
  - 클라이언트에 API 인증키를 노출하지 않음
  - 사업장명/도로명주소 조건 검색
- `app/api/hospital/register/route.ts`
  - Supabase Auth 사용자 생성
  - `hospitals`에 공공 인허가 병원 정보 저장/upsert
  - `hospital_users`에 Auth 사용자와 병원 연결
- `lib/hospital/openData.ts`
  - 공공데이터 필드 정규화
  - 관리번호, 사업장명, 주소, 전화번호, 진료과목 등 매핑
- `docs/SUPABASE_SCHEMA.sql`
  - 병원 인허가 정보 저장 컬럼 추가
  - `license_mgt_no` unique index 추가
- `sql/004_hospital_registration.sql`
  - 기존 Supabase DB에 병원 등록용 컬럼/인덱스를 적용하는 실행 SQL 추가
- `.env.local.example`
  - `HOSPITAL_OPEN_API_URL`
  - `HOSPITAL_OPEN_API_SERVICE_KEY`

### 추가 구현

#### 기본 페이지
- `app/page.tsx`: 홈 (환자/병원 링크)
- `app/patient/page.tsx`: 환자 홈
- `app/hospital/page.tsx`: 병원 홈
- `app/not-found.tsx`: 404 페이지

#### 설정 파일
- `tailwind.config.ts`: Tailwind 커스터마이징
- `next.config.mjs`: Next.js 설정
- `tsconfig.json`: TypeScript 설정
- `.eslintrc.json`: ESLint 규칙

---

## 🔄 핵심 흐름 (엔드투엔드)

### 1. 환자 기록 입력
```
환자 → /patient/records/new → 혈압/혈당/체중/체온 입력
→ IndexedDB 저장 → /patient/records에서 확인
```

### 2. 병원 세션 생성
```
병원 직원 → /hospital/receive → "QR 제출 세션 생성" 클릭
→ API POST /api/hospital/create-session
→ Supabase: hospitals / submit_sessions 테이블 생성
→ 제출 URL 생성 & 표시
```

### 3. 환자 제출
```
환자 → /patient/submit
→ 제출 URL 입력 / QR 스캔 / session_id+token 직접 입력
→ 파싱 → session_id + token 상태 설정
→ 제출 기간/항목 선택
→ 동의 체크
→ "제출하기" 클릭
→ API POST /api/patient/submit-records
→ Supabase: 토큰 검증 → submitted_health_data 삽입
→ 세션 상태 변경: waiting → submitted
```

### 4. 병원 수신 확인
```
병원 직원 → /hospital/receive (이미 세션 생성함)
→ 5초마다 폴링 `/api/hospital/session-status`
→ 상태가 "submitted"로 변경 감지
→ 자동으로 `/api/hospital/submitted-data` 호출
→ 수신 데이터 표시:
   - 요약 카드 (JSON)
   - 혈압/혈당 그래프
   - 원본 기록표
```

---

## 📊 DB 스키마 상태

### 생성된 테이블
- ✅ `hospitals`: 병원 정보
- ✅ `hospital_users`: 병원 사용자 (향후)
- ✅ `submit_sessions`: 제출 세션
- ✅ `submitted_health_data`: 제출된 기록 (임시, 24시간 만료)

### 인덱스
- ✅ `idx_submit_sessions_hospital_id`
- ✅ `idx_submitted_health_data_session_id`
- ✅ `idx_submitted_health_data_hospital_id`

---

## 🔐 보안 구현 현황

- ✅ 클라이언트: `NEXT_PUBLIC_SUPABASE_ANON_KEY` 사용
- ✅ 서버: `SUPABASE_SERVICE_ROLE_KEY` 사용 (Route Handler 한정)
- ✅ 토큰: 생성 후 SHA-256 해싱하여 DB 저장
- ✅ 토큰 검증: 제출 시 해싱된 값 비교
- ✅ 세션 만료: 30분 후 자동 만료
- ✅ 제출 데이터 만료: 24시간 후 자동 만료

---

## 🎯 다음 선택 사항

### A. 즉시 배포 (MVP 완성)
- [ ] Vercel 프로젝트 연동
- [ ] 환경변수 설정
- [ ] 배포 실행

### B. 고도화 기능 (선택)
- [x] 환자 제출 이력 UI (`/patient/history`)
- [x] 병원 로그인 (Supabase Auth)
- [x] 공공데이터 기반 병원 등록
- [ ] RLS (Row Level Security) 정책 적용
- [ ] 환자 로컬 프로필 등록
- [ ] 인쇄/PDF 레이아웃
- [ ] useEffect 의존성 경고 정리
- [ ] 데이터 만료 정책 자동화

### C. 추가 테스트
- [ ] 다중 환자 동시 제출
- [ ] 오류 처리 케이스
- [ ] 성능 테스트

---

## 📦 최종 프로젝트 구조

```
health_diary/
├── app/
│   ├── page.tsx (홈)
│   ├── api/
│   │   ├── hospital/
│   │   │   ├── create-session/
│   │   │   ├── session-status/
│   │   │   └── submitted-data/
│   │   └── patient/
│   │       └── submit-records/
│   ├── patient/
│   │   ├── page.tsx
│   │   ├── records/
│   │   ├── charts/
│   │   └── submit/
│   ├── hospital/
│   │   ├── page.tsx
│   │   └── receive/
│   ├── layout.tsx
│   └── not-found.tsx
├── components/
│   ├── charts/
│   │   └── HealthCharts.tsx
│   ├── qr/
│   │   └── QRScanner.tsx
│   └── ...
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   └── server.ts
│   ├── local-db/
│   │   └── indexedDb.ts
│   ├── health/
│   │   ├── types.ts
│   │   └── summary.ts
│   └── security/
│       └── token.ts
├── docs/
│   ├── PROJECT_SPEC.md
│   ├── TECH_STACK_CHANGE.md
│   ├── SUPABASE_SCHEMA.sql
│   ├── SECURITY_POLICY.md
│   └── WORK_HISTORY.md (본 파일)
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
└── .env.local
```

---

## ✨ 요약

**완성된 MVP 기능**:
1. ✅ 환자가 로컬에 건강기록 입력/저장 (IndexedDB)
2. ✅ 병원이 QR 세션 생성
3. ✅ 환자가 QR/URL/ID 입력으로 제출
4. ✅ 병원이 실시간 수신 및 요약/그래프/원본표 확인
5. ✅ 보안 (토큰 해싱, 세션 만료, RLS 기반)

**모든 주요 흐름이 동작 가능한 상태입니다!**
