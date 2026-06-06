# AGENTS.md

## 1. 프로젝트 정체성

이 프로젝트는 일반적인 건강관리 앱이 아니다.

이 프로젝트의 핵심은 병원에서 환자에게 제공하는 종이 건강수첩을 디지털화하고, 환자가 평소 자신의 휴대폰에 건강기록을 저장해 두었다가 병원 방문 시 QR 제출 방식으로 필요한 기록만 병원 웹앱에 전달하는 것이다.

핵심 제품명/개념은 다음과 같다.

* 환자 보관형 디지털 건강수첩
* QR 제출형 진료 참고 리포트
* 개인병원용 환자수첩 SaaS의 초기 MVP

가장 중요한 흐름은 다음이다.

```text
환자 로컬 건강기록
    ↓
병원 방문
    ↓
병원 웹앱에서 QR 생성
    ↓
환자가 QR 스캔
    ↓
제출 기간/항목 선택
    ↓
환자 동의
    ↓
Supabase에 임시 제출
    ↓
병원 웹앱에서 수신 확인
    ↓
요약/그래프/원본표 표시
    ↓
진료 참고
    ↓
임시 데이터 만료/삭제
```

이 흐름을 흐리거나 벗어나지 말 것.

## 2. 반드시 먼저 읽을 문서

작업을 시작하기 전에 다음 문서를 반드시 읽고 이해해야 한다.

```text
/docs/PROJECT_SPEC.md
/docs/TECH_STACK_CHANGE.md
```

만약 위 파일명이 다음처럼 오타가 있는 상태라면 사용자의 확인 후 정리한다.

```text
/docs/PROKECT_SPEC.md
/docs/TECH_STACK_CAHNGE.md
```

문서 이름 정리는 개발 초기 단계에서 먼저 수행해도 된다.

## 3. 기술 스택

이 프로젝트는 다음 기술 스택을 기준으로 개발한다.

```text
Frontend / Fullstack:
- Next.js
- TypeScript
- React
- Tailwind CSS

Deployment:
- Vercel

Backend / BaaS:
- Supabase
- Supabase Postgres
- Supabase Auth
- Supabase Row Level Security
- Supabase Realtime은 후순위
- MVP에서는 polling 우선

Patient local data:
- IndexedDB
- idb 라이브러리 사용 가능

Chart:
- Recharts 또는 Chart.js

QR:
- QR 생성 라이브러리
- QR 스캔 라이브러리
```

FastAPI 백엔드는 현재 MVP 범위에서는 사용하지 않는다.
백엔드 역할은 Supabase와 Next.js Route Handler가 담당한다.

## 4. 핵심 저장 원칙

### 4.1 환자 원본 데이터

환자의 평상시 건강기록 원본은 서버에 상시 저장하지 않는다.

환자 원본 데이터는 환자 브라우저의 IndexedDB에 저장한다.

저장 대상 예시:

```text
patient_profile
health_records
submit_history
```

### 4.2 Supabase 저장 데이터

Supabase에는 병원 제출 시점의 임시 데이터만 저장한다.

Supabase 저장 대상:

```text
hospitals
hospital_users
submit_sessions
submitted_health_data
```

`submitted_health_data`는 병원 제출용 임시 데이터이며, 일정 시간이 지나면 만료/삭제되어야 한다.

### 4.3 QR 데이터

QR코드 안에 환자 건강기록 전체를 넣지 않는다.

QR에는 제출 세션 정보만 넣는다.

예시:

```json
{
  "type": "health_note_submit_session",
  "session_id": "uuid",
  "hospital_id": "uuid",
  "submit_url": "https://...",
  "token": "one_time_token",
  "expires_at": "2026-05-29T10:30:00+09:00"
}
```

또는 URL 형태:

```text
https://서비스주소/patient/submit/scan?session_id=...&token=...
```

QR은 “데이터”가 아니라 “전송 세션 연결 정보”이다.

## 5. 보안 원칙

이 프로젝트는 건강정보를 다루므로 보안과 개인정보 보호를 처음부터 중요하게 다룬다.

반드시 지킬 것:

1. 민감정보를 console.log에 출력하지 말 것.
2. Supabase service role key를 클라이언트 코드에 절대 노출하지 말 것.
3. `NEXT_PUBLIC_` prefix가 붙은 환경변수에는 공개 가능한 값만 넣을 것.
4. service role key는 Next.js Route Handler 또는 서버 전용 코드에서만 사용할 것.
5. Supabase RLS를 전제로 설계할 것.
6. 병원 사용자는 자기 병원의 데이터만 조회할 수 있어야 한다.
7. 제출 세션은 일회용이어야 한다.
8. 제출 세션에는 만료시간이 있어야 한다.
9. 만료된 세션에는 제출할 수 없어야 한다.
10. 이미 제출된 세션에 중복 제출하는 경우 정책을 명확히 해야 한다.
11. 환자 제출 전 동의 화면을 반드시 보여줄 것.
12. 환자가 제출 기간과 제출 항목을 선택할 수 있어야 한다.
13. 제출된 데이터는 진료 참고용임을 명시할 것.
14. 진단, 처방, 치료 결정을 대신하는 표현을 사용하지 말 것.

## 6. 의료 표현 주의사항

이 프로젝트는 의료진의 진료를 보조하기 위한 참고자료를 제공하는 시스템이다.
자동 진단 시스템이 아니다.

피해야 할 표현:

```text
진단
치료 결정
약 조절 지시
위험 환자 확정
질병 예측
AI 진단
자동 처방
```

사용 가능한 표현:

```text
건강기록
진료 참고자료
환자 제출 기록
추세 확인
기준 초과 기록
생활관리 참고
상담 준비자료
요약 리포트
```

예를 들어 혈압이 높을 때도 “고혈압 진단”이라고 표시하지 말고, “기준 초과 기록” 또는 “수축기 140 이상 기록”처럼 표시한다.

## 7. MVP 범위

초기 MVP의 목표는 다음 5개 흐름을 완성하는 것이다.

```text
1. 환자 쪽에서 건강기록 입력/저장
2. 병원 쪽에서 QR 세션 생성
3. 환자가 QR 스캔 후 최근 기록 제출
4. 병원 화면에서 제출 기록 수신 확인
5. 병원 화면에서 요약/그래프/원본표 확인
```

MVP에 반드시 포함할 기능:

### 환자 화면

```text
- 환자 홈
- 혈압/맥박 입력
- 혈당 입력
- 체중/체온 입력
- 복약 여부 입력
- 증상 메모 입력
- 기록 목록
- 그래프 보기
- 병원 제출
- QR 스캔
- 제출 기간 선택
- 제출 항목 선택
- 제출 동의
- 제출 이력
```

### 병원 화면

```text
- 병원 로그인
- 병원 홈
- 환자 기록 받기
- QR 생성
- 수신 대기
- 제출 데이터 수신 확인
- 요약 카드
- 그래프
- 원본 기록표
- 인쇄/PDF용 화면
```

### Supabase / 서버 로직

```text
- 병원 계정
- 병원 사용자
- 제출 세션 생성
- 제출 토큰 검증
- 제출 데이터 임시 저장
- 세션 상태 변경
- 세션 만료 처리
- 병원별 접근 제한
```

## 8. MVP에서 제외할 것

초기 MVP에서는 아래 기능을 만들지 않는다.

```text
- 병원 EMR 직접 연동
- 건강보험/청구 연동
- AI 진단
- 자동 처방
- 약 조절 권고
- 실시간 원격 모니터링
- 환자 데이터를 서버에 장기 저장하는 병원 관리형 모드
- 카카오톡/문자 자동 발송
- 대용량 사진 저장
- 복잡한 다중 병원 네트워크
```

위 기능은 향후 확장으로 문서에만 남기고, 현재 구현하지 않는다.

## 9. 권장 폴더 구조

Next.js App Router 기준으로 다음 구조를 우선 사용한다.

```text
health-note/
  README.md
  AGENTS.md

  docs/
    PROJECT_SPEC.md
    TECH_STACK_CHANGE.md
    SUPABASE_SCHEMA.sql
    SECURITY_POLICY.md
    TODO.md

  app/
    page.tsx
    layout.tsx
    globals.css

    patient/
      page.tsx
      records/
        page.tsx
      records/new/
        page.tsx
      charts/
        page.tsx
      submit/
        page.tsx
      submit/scan/
        page.tsx
      submit/preview/
        page.tsx
      history/
        page.tsx

    hospital/
      login/
        page.tsx
      dashboard/
        page.tsx
      receive/
        page.tsx
      receive/[sessionId]/
        page.tsx
      report/[sessionId]/
        page.tsx

    api/
      hospital/
        create-session/
          route.ts
        session-status/
          route.ts
        submitted-data/
          route.ts
      patient/
        submit-records/
          route.ts

  components/
    layout/
    patient/
    hospital/
    charts/
    qr/
    forms/
    common/

  lib/
    supabase/
      client.ts
      server.ts
      admin.ts
    local-db/
      indexedDb.ts
    health/
      types.ts
      summary.ts
      filters.ts
      validation.ts
    security/
      token.ts
      hash.ts
    utils/
      date.ts
      format.ts

  sql/
    001_init_schema.sql
    002_rls_policies.sql
    003_seed_dev_data.sql

  tests/
```

구조가 변경될 경우 먼저 이유를 설명하고 사용자의 확인을 받는다.

## 10. Supabase 테이블 설계 기준

초기 테이블은 다음을 기준으로 한다.

```text
hospitals
hospital_users
submit_sessions
submitted_health_data
```

### 10.1 hospitals

병원 기본 정보.

필드 예시:

```text
id
name
phone
address
logo_url
created_at
```

### 10.2 hospital_users

Supabase Auth 사용자와 병원을 연결한다.

필드 예시:

```text
id
hospital_id
user_id
role
display_name
created_at
```

### 10.3 submit_sessions

병원에서 QR 생성을 누를 때 생성되는 제출 세션.

필드 예시:

```text
id
hospital_id
submit_token_hash
status
expires_at
submitted_at
viewed_at
created_by
created_at
```

status 예시:

```text
waiting
submitted
viewed
expired
deleted
```

### 10.4 submitted_health_data

환자가 제출한 임시 건강기록.

필드 예시:

```text
id
session_id
hospital_id
patient_summary jsonb
submit_options jsonb
records jsonb
summary jsonb
expires_at
created_at
```

초기에는 건강기록을 JSONB로 저장한다.
진료과별 템플릿 확장 가능성을 위해 너무 일찍 정규화하지 않는다.

## 11. API Route 설계 기준

Supabase에 직접 접근해도 되는 작업과 서버 Route Handler를 거쳐야 하는 작업을 구분한다.

### 11.1 서버 Route Handler를 반드시 사용할 작업

```text
- 병원 QR 세션 생성
- 제출 token 생성
- 제출 token hash 저장
- 환자 제출 token 검증
- submitted_health_data insert
- service role key가 필요한 작업
```

### 11.2 클라이언트에서 가능할 수 있는 작업

```text
- 병원 로그인
- 로그인된 병원의 자기 데이터 조회
- 세션 상태 polling
```

단, RLS 정책이 적용되어 있어야 한다.

## 12. 환자 로컬 데이터 모델

환자 IndexedDB에는 다음 개념의 데이터를 저장한다.

### 12.1 patient_profile

```ts
type PatientProfile = {
  id: string
  name: string
  birthYear?: number
  gender?: 'M' | 'F' | 'OTHER' | ''
  createdAt: string
  updatedAt: string
}
```

주민등록번호 같은 강한 식별자는 저장하지 않는다.

### 12.2 health_records

공통 기록 모델을 사용한다.

```ts
type HealthRecord = {
  id: string
  recordType:
    | 'blood_pressure'
    | 'blood_glucose'
    | 'body_status'
    | 'medication'
    | 'symptom'

  measuredAt: string

  values: Record<string, number | string | boolean | null>
  tags?: Record<string, string | number | boolean | null>
  memo?: string

  createdAt: string
  updatedAt: string
}
```

혈압 예시:

```ts
{
  id: 'uuid',
  recordType: 'blood_pressure',
  measuredAt: '2026-05-29T07:30:00+09:00',
  values: {
    systolic: 125,
    diastolic: 82,
    pulse: 74
  },
  tags: {
    timeSlot: 'morning'
  },
  memo: ''
}
```

혈당 예시:

```ts
{
  id: 'uuid',
  recordType: 'blood_glucose',
  measuredAt: '2026-05-29T08:00:00+09:00',
  values: {
    glucose: 112
  },
  tags: {
    glucoseType: 'fasting'
  },
  memo: ''
}
```

체중/체온 예시:

```ts
{
  id: 'uuid',
  recordType: 'body_status',
  measuredAt: '2026-05-29T07:20:00+09:00',
  values: {
    weight: 72.5,
    temperature: 36.6
  },
  memo: ''
}
```

복약 예시:

```ts
{
  id: 'uuid',
  recordType: 'medication',
  measuredAt: '2026-05-29T08:00:00+09:00',
  values: {
    taken: true
  },
  tags: {
    medicineName: '약 이름',
    doseTime: 'morning'
  },
  memo: ''
}
```

증상 예시:

```ts
{
  id: 'uuid',
  recordType: 'symptom',
  measuredAt: '2026-05-29T20:00:00+09:00',
  values: {
    headache: false,
    dizziness: true,
    feverish: false,
    edema: false
  },
  memo: '저녁에 약간 어지러움'
}
```

### 12.3 submit_history

```ts
type SubmitHistory = {
  id: string
  hospitalName: string
  submittedAt: string
  fromDate: string
  toDate: string
  includedTypes: string[]
  success: boolean
}
```

## 13. 요약 계산 기준

초기 요약 계산은 `lib/health/summary.ts`에 작성한다.

### 13.1 혈압

계산 항목:

```text
count
avgSystolic
avgDiastolic
maxSystolic
maxDiastolic
minSystolic
minDiastolic
latestSystolic
latestDiastolic
overThresholdCount
```

기본 표시 기준:

```text
수축기 140 이상
이완기 90 이상
```

표현은 “기준 초과 기록”으로 한다.

### 13.2 혈당

계산 항목:

```text
count
avgGlucose
maxGlucose
minGlucose
latestGlucose
overThresholdCount
```

기본 표시 기준:

```text
공복 126 이상
식후 2시간 200 이상
```

초기에는 glucoseType이 없으면 단순 기준 또는 기타로 처리한다.

### 13.3 체중

계산 항목:

```text
count
firstWeight
latestWeight
weightChange
maxWeight
minWeight
```

### 13.4 체온

계산 항목:

```text
count
avgTemperature
maxTemperature
latestTemperature
over375Count
```

### 13.5 복약

계산 항목:

```text
count
takenCount
missedCount
takenRate
```

## 14. UI 원칙

### 14.1 환자 UI

환자 화면은 고령자도 사용할 수 있어야 한다.

원칙:

```text
- 글씨 크게
- 버튼 크게
- 입력 단계 적게
- 숫자 입력 편하게
- 오늘 기록하기 버튼 명확하게
- 그래프는 단순하게
- 병원 제출은 3단계 이내로
```

환자 제출 흐름:

```text
QR 스캔
→ 제출 기간/항목 선택
→ 동의 후 제출
```

### 14.2 병원 UI

병원 화면은 진료 중 빠르게 볼 수 있어야 한다.

원칙:

```text
- 요약 카드 먼저
- 그래프 다음
- 원본표 마지막
- 한눈에 보이게
- 장식보다 가독성
- 진단 표현 금지
- 인쇄 화면 깔끔하게
```

병원 수신 화면 기본 순서:

```text
환자 기본 정보
제출 기간/항목
요약 카드
그래프
원본 기록표
인쇄 버튼
```

## 15. 개발 순서

작업은 반드시 작은 단계로 나누어 진행한다.

### Phase 0: 문서/파일 정리

```text
- docs 파일명 오타 확인
- README.md 생성 또는 보강
- AGENTS.md 확인
- TODO.md 생성
```

### Phase 1: 프로젝트 기본 구성

```text
- Next.js + TypeScript 프로젝트 확인/생성
- Tailwind 설정
- 기본 라우팅 구성
- Supabase client/server/admin 유틸 구성
- 환경변수 샘플 작성
```

### Phase 2: Supabase 스키마

```text
- hospitals
- hospital_users
- submit_sessions
- submitted_health_data
- 개발용 seed SQL
- RLS 정책 초안
```

### Phase 3: 환자 로컬 기록

```text
- IndexedDB 유틸
- 환자 프로필
- 혈압 입력
- 혈당 입력
- 체중/체온 입력
- 복약 입력
- 증상 메모
- 기록 목록
```

### Phase 4: 환자 그래프

```text
- 혈압 그래프
- 혈당 그래프
- 체중 그래프
- 체온 그래프
- 기간 필터
```

### Phase 5: 병원 로그인/QR 세션

```text
- 병원 로그인
- 병원 대시보드
- QR 세션 생성 API
- QR 표시
- session status polling
```

### Phase 6: 환자 QR 제출

```text
- QR 스캔
- session_id/token 파싱
- 제출 기간 선택
- 제출 항목 선택
- 제출 미리보기
- 동의 후 제출
- 제출 이력 저장
```

### Phase 7: 병원 수신 결과

```text
- 제출 데이터 조회
- 요약 계산
- 요약 카드
- 그래프
- 원본표
- 인쇄 화면
```

### Phase 8: 만료/삭제/보안 정리

```text
- 만료 세션 처리
- 만료 데이터 숨김 또는 삭제
- 권한 확인
- 민감 로그 제거
- 오류 메시지 정리
```

## 16. 작업 방식

Codex는 작업 시 다음 방식을 지킨다.

1. 한 번에 너무 많은 기능을 구현하지 않는다.
2. 변경 전 관련 파일을 먼저 확인한다.
3. 기존 구조를 임의로 크게 바꾸지 않는다.
4. 큰 구조 변경이 필요하면 먼저 이유를 설명한다.
5. Phase 단위로 작업한다.
6. 각 Phase 완료 후 실행 방법과 변경 파일을 요약한다.
7. 오류가 나면 원인을 설명하고 최소 수정으로 해결한다.
8. 보안 관련 코드는 대충 넘어가지 않는다.
9. 문서와 코드가 다르면 문서를 업데이트한다.
10. 사용자가 이해하기 쉽게 한국어로 설명한다.

## 17. 커밋/체크포인트 원칙

작업 단위가 끝나면 사용자가 git commit을 하기 쉽게 변경사항을 요약한다.

권장 커밋 단위:

```text
- docs: initialize project spec and agent guide
- chore: setup nextjs and supabase clients
- db: add initial supabase schema
- feat(patient): add local health record storage
- feat(hospital): add QR submit session flow
- feat(patient): add QR submit preview and upload
- feat(hospital): add received report view
```

Codex가 직접 commit을 수행하는 경우, 사용자의 명시적 지시가 있을 때만 한다.

## 18. 환경변수 원칙

`.env.local.example`을 제공한다.

예시:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

주의:

```text
SUPABASE_SERVICE_ROLE_KEY는 클라이언트 코드에서 import하면 안 된다.
NEXT_PUBLIC_ 접두사가 붙은 값은 브라우저에 노출된다.
```

## 19. 에러 메시지 기준

사용자에게 보여줄 메시지는 친절하고 단순하게 작성한다.

QR 만료:

```text
이 QR코드는 만료되었습니다.
병원 직원에게 새 QR코드 생성을 요청하세요.
```

전송 실패:

```text
건강기록 전송에 실패했습니다.
인터넷 연결을 확인한 후 다시 시도해 주세요.
```

데이터 없음:

```text
선택한 기간에 제출할 건강기록이 없습니다.
기간을 변경하거나 기록을 먼저 입력해 주세요.
```

병원 수신 대기 만료:

```text
수신 대기 시간이 만료되었습니다.
새 QR코드를 생성해 주세요.
```

## 20. 병원/환자 데모 데이터

개발 단계에서는 데모 데이터를 제공한다.

데모 병원:

```text
기차나의원
```

데모 환자:

```text
홍길동
1970년생
```

데모 건강기록:

```text
최근 30일 혈압
최근 30일 혈당
최근 30일 체중/체온
일부 복약 기록
일부 증상 메모
```

데모 데이터는 실제 개인정보가 아니어야 한다.

## 21. 향후 확장 방향

MVP 이후 확장 가능성을 고려하되, 현재 구현은 하지 않는다.

향후 확장:

```text
- 병원별 로고/색상 설정
- 병원 소개 페이지
- 의사 소개
- 진료시간/휴진 안내
- 병원 공지
- 진료과별 건강수첩 템플릿
- 정형외과 통증/재활 기록
- 피부과 사진 기록
- 소아과 보호자 기록
- 비만클리닉 식단/운동 기록
- 환자 백업/복원
- 병원 관리형 장기 공유 모드
- Supabase Realtime 전환
- PDF 생성 고도화
```

## 22. 절대 잊지 말아야 할 핵심

이 프로젝트에서 가장 중요한 것은 “환자 데이터 주권”과 “낮은 병원 도입 장벽”이다.

따라서 기본 원칙은 다음이다.

```text
환자 기록은 환자 폰에 있다.
병원은 필요할 때 QR로 받는다.
환자가 제출 항목과 기간을 선택한다.
환자가 동의해야 전송된다.
서버는 임시 중계 역할만 한다.
병원은 웹브라우저로 바로 본다.
EMR 연동은 나중이다.
```

이 원칙을 어기는 방향으로 기능을 확장하지 말 것.
