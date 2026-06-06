# 프로젝트 흐름도 (Project Flow Diagram)

## 1️⃣ 전체 시스템 구조도

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          건강 일기 (Health Diary) MVP                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌──────────────────┐           ┌──────────────────┐      ┌──────────────┐  │
│  │  환자 (Patient)   │           │  병원 (Hospital)  │      │ Supabase DB  │  │
│  │   Frontend        │           │   Frontend       │      │              │  │
│  └──────────────────┘           └──────────────────┘      └──────────────┘  │
│           │                               │                      ▲            │
│           │                               │                      │            │
│        수집                             생성                   저장/조회      │
│           │                               │                      │            │
│           ▼                               ▼                      ▼            │
│  ┌──────────────────┐          ┌──────────────────┐      ┌──────────────┐  │
│  │ IndexedDB        │          │ Next.js Route    │      │ hospitals    │  │
│  │ (로컬 저장)       │          │ Handler (API)    │      │ sessions     │  │
│  │                  │          │                  │      │ submitted    │  │
│  │ • health_records │◄────────►│ • create-session │◄────►│ _data        │  │
│  │ • submit_history │          │ • submit-records │      │              │  │
│  │                  │          │ • session-status │      └──────────────┘  │
│  └──────────────────┘          │ • submitted-data │                        │
│           ▲                     └──────────────────┘                        │
│           │                                                                 │
│      QR/URL                      API Call                                  │
│      스캔/입력                    (POST/GET)                                │
│           │                            ▲                                   │
│           └────────────────────────────┘                                   │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2️⃣ 환자 → 제출 흐름

```
┌─────────────────────────────────────────────────────────────────────┐
│                      환자 기록 수집 & 제출 흐름                        │
└─────────────────────────────────────────────────────────────────────┘

START
  │
  ▼
[1] 환자 홈 (/patient)
  │
  ├─► 건강기록 입력 (/patient/records/new)
  │   • 혈압/맥박
  │   • 혈당
  │   • 체중/체온
  │   • 복약 여부
  │   • 증상 메모
  │   │
  │   ▼
  │   IndexedDB 저장
  │   │
  │   ▼
  │   기록 목록 (/patient/records)
  │   │
  │   ▼
  │   그래프 보기 (/patient/charts)
  │   • Chart.js 라인 차트
  │   • 혈압/혈당 추세
  │
  ├─► 기록 조회 (/patient/records)
  │   • 날짜별 필터
  │   • 타입별 필터
  │
  │ [병원 측에서 QR 세션 생성]
  │
  ▼
[2] 병원 제출 (/patient/submit)
  │
  ├─► 세션 연결
  │   • 방법 1: URL 붙여넣기
  │     http://localhost:3000/patient/submit
  │       ?session_id=XXX&token=YYY
  │     (자동 파싱)
  │
  │   • 방법 2: QR 스캔
  │     "QR 스캔" 버튼 → 카메라 실행 → QR 디코딩
  │     또는 파일 업로드
  │
  │   • 방법 3: 직접 입력
  │     session_id 입력 + token 입력 + "확인" 버튼
  │
  ├─► 제출 기간 선택
  │   • 시작 날짜 (예: 2026-04-29)
  │   • 종료 날짜 (예: 2026-05-29)
  │
  ├─► 제출 항목 선택
  │   □ 혈압/맥박
  │   □ 혈당
  │   □ 체중/체온
  │   □ 복약
  │   □ 증상
  │
  ├─► 제출 미리보기
  │   • 선택된 기록 5개 표시
  │   • "선택된 기록이 X개 있습니다"
  │
  ├─► 동의 체크
  │   ☑ "위 내용을 확인하였으며, 병원에 제출하는 것에 동의합니다"
  │
  ▼
[3] 제출 실행
  │
  ├─► API 호출: POST /api/patient/submit-records
  │   {
  │     sessionId: "...",
  │     token: "...",
  │     records: [...],
  │     submitOptions: { fromDate, toDate, types },
  │     patientSummary: { recordCount }
  │   }
  │
  ├─► 서버 처리
  │   1. 토큰 검증 (hashToken(token) 비교)
  │   2. 세션 존재 확인
  │   3. 만료 시간 확인
  │   4. Supabase submitted_health_data INSERT
  │   5. 세션 상태 변경: waiting → submitted
  │
  ├─► 클라이언트 응답
  │   "제출이 완료되었습니다"
  │
  ▼
[4] 제출 이력 저장
  │   IndexedDB submit_history 테이블 저장
  │   • 병원명
  │   • 제출 시간
  │   • 기간
  │   • 항목
  │   • 성공 여부
  │
  ▼
END (환자 측 완료)
```

---

## 3️⃣ 병원 QR 세션 생성 흐름

```
┌─────────────────────────────────────────────────────────────────────┐
│               병원 직원: QR 세션 생성 & 수신 확인 흐름                │
└─────────────────────────────────────────────────────────────────────┘

START
  │
  ▼
[1] 병원 홈 (/hospital)
  │
  ├─► 병원 로그인 (/hospital/login)
  │   • Supabase Auth 이메일/비밀번호 로그인
  │   • hospital_users.user_id와 Auth 사용자 연결 필요
  │
  ├─► 환자 기록 받기 (/hospital/receive)
  │   • 병원 PC 기준 화면
  │   • 로그인 사용자의 hospital_id 기준으로 API 접근 제한
  │
  ▼
[2] QR 세션 생성
  │
  ├─► "QR 제출 세션 생성" 버튼 클릭
  │
  ├─► API 호출: POST /api/hospital/create-session
  │   Authorization: Bearer {access_token}
  │
  ├─► 서버 처리
  │   1. access_token 검증
  │   2. hospital_users에서 사용자 병원 확인
  │   3. 토큰 생성 (128자 랜덤)
  │   4. 토큰 해싱 (SHA-256)
  │   5. 사용자 hospital_id로 submit_sessions INSERT
  │      - submit_token_hash: hash(token)
  │      - status: "waiting"
  │      - expires_at: now + 30분
  │      - created_by: auth user id
  │   6. 제출 URL 생성:
  │      /patient/submit?session_id=XXX&token=YYY
  │
  ├─► 반환값
  │   {
  │     sessionId: "...",
  │     expiresAt: "2026-05-29T15:30:00Z",
  │     submitUrl: "http://localhost:3000/patient/submit?..."
  │   }
  │
  ▼
[3] 제출 URL 표시
  │   • 텍스트 영역에 URL 전체 표시
  │   • QR 코드로 인코딩 (병원에서 출력)
  │   또는
  │   • URL 복사해서 환자에게 전달
  │   또는
  │   • "QR 스캔" 링크 전달
  │
  ▼
[4] 실시간 상태 모니터링
  │
  ├─► 폴링 시작 (5초마다)
  │
  ├─► API 호출: GET /api/hospital/session-status?session_id=XXX
  │
  ├─► 서버 처리
  │   submit_sessions에서 status 조회
  │   응답: { status: "waiting" | "submitted" | "expired" }
  │
  ├─► UI 업데이트
  │   상태 배지:
  │   • "대기 중"    (waiting)
  │   • "제출 완료"  (submitted)
  │   • "만료됨"    (expired)
  │
  ▼
[5] 환자 제출 감지
  │
  ├─► 상태가 "submitted"로 변경
  │
  ├─► 자동으로 API 호출: GET /api/hospital/submitted-data?session_id=XXX
  │
  ├─► 서버 처리
  │   submitted_health_data에서 session_id로 조회
  │   요약 계산:
  │   - 혈압: 평균, 최대/최소, 기준 초과 건수
  │   - 혈당: 평균, 최대/최소, 기준 초과 건수
  │   - 체중: 현재, 변화, 최대/최소
  │   - 체온: 평균, 최대/최소, 고열 건수
  │   - 복약: 복용율
  │
  ├─► 반환값
  │   {
  │     id: "...",
  │     records: [...],
  │     summary: { ... },
  │     created_at: "2026-05-29T10:00:00Z"
  │   }
  │
  ▼
[6] 수신 데이터 표시
  │
  ├─► 요약 카드
  │   • 제출 데이터 ID
  │   • 생성일시
  │   • 요약 JSON (혈압/혈당 통계)
  │
  ├─► 차트 (Chart.js)
  │   • 혈압 라인 차트 (수축기/이완기)
  │   • 혈당 라인 차트
  │   • 기간 필터링
  │
  ├─► 원본 기록표
  │   • 날짜별 기록
  │   • 수치 상세 표시
  │   • 메모 표시
  │
  ├─► 인쇄/PDF
  │   (향후 추가)
  │
  ▼
END (병원 측 완료, 진료 참고 가능)
```

---

## 4️⃣ API 흐름 (시퀀스)

```
┌──────────┐              ┌──────────────┐          ┌───────────┐
│  환자     │              │  Next.js API │          │ Supabase  │
│ Browser  │              │  Route H.    │          │   DB      │
└──────────┘              └──────────────┘          └───────────┘
    │                              │                       │
    │                              │                       │
    ├─ QR 세션 생성 (병원)          │                       │
    │                              │                       │
    │  POST /api/hospital/create-session                  │
    │ ─────────────────────────────►                      │
    │                              │ INSERT hospitals      │
    │                              │ INSERT submit_sessions│
    │                              ├──────────────────────►
    │                              │ sessionId, token, URL◄
    │                              │◄──────────────────────
    │ sessionId, URL ◄─────────────┤                       │
    │◄─────────────────────────────┤                       │
    │                              │                       │
    │                              │                       │
    ├─ 환자 제출                     │                       │
    │                              │                       │
    │  POST /api/patient/submit-records                   │
    │  (sessionId, token, records)  │                       │
    │ ─────────────────────────────►                      │
    │                              │ SELECT submit_sessions│
    │                              ├──────────────────────►
    │                              │◄──────────────────────
    │                              │ 토큰 검증, 만료 확인   │
    │                              │ INSERT submitted_data │
    │                              ├──────────────────────►
    │                              │◄──────────────────────
    │ "제출 완료" ◄─────────────────┤ UPDATE sessions      │
    │◄─────────────────────────────┤ (status: submitted)  │
    │                              ├──────────────────────►
    │                              │◄──────────────────────
    │                              │                       │
    │                              │                       │
    ├─ 병원: 폴링 (5초마다)          │                       │
    │  (별도 병원 브라우저)          │                       │
    │                              │                       │
    │  GET /api/hospital/session-status                   │
    │ ─────────────────────────────►                      │
    │                              │ SELECT submit_sessions│
    │                              ├──────────────────────►
    │                              │ (status)              │
    │ status: "submitted" ◄────────┤◄──────────────────────
    │◄─────────────────────────────┤                       │
    │                              │                       │
    │  GET /api/hospital/submitted-data                   │
    │ ─────────────────────────────►                      │
    │                              │ SELECT submitted_data │
    │                              │ + 요약 계산           │
    │                              ├──────────────────────►
    │                              │ (records, summary)    │
    │ 차트/표 표시 ◄───────────────┤◄──────────────────────
    │◄─────────────────────────────┤                       │
    │                              │                       │
    │                              │                       │
    └──────────────────────────────┴───────────────────────┘
```

---

## 5️⃣ DB 테이블 관계도

```
┌─────────────────────────────────────────────────────────────┐
│              Supabase Database Schema                        │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────────┐                                         │
│  │    hospitals    │ (병원 정보)                              │
│  ├─────────────────┤                                         │
│  │ PK: id (UUID)   │                                         │
│  │    name (TEXT)  │                                         │
│  │    phone        │                                         │
│  │    address      │                                         │
│  │    created_at   │                                         │
│  └────────┬────────┘                                         │
│           │                                                   │
│           │ 1:N                                               │
│           │                                                   │
│     ┌─────▼────────────────┐      ┌──────────────────┐      │
│     │ hospital_users       │      │ submit_sessions  │      │
│     ├─────────────────────┤      ├──────────────────┤      │
│     │ PK: id              │      │ PK: id (UUID)    │      │
│     │ FK: hospital_id     │      │ FK: hospital_id  │      │
│     │     user_id         │      │     token_hash   │      │
│     │     role            │      │     status       │      │
│     │     display_name    │      │     expires_at   │      │
│     │     created_at      │      │     submitted_at │      │
│     └─────────────────────┘      │     viewed_at    │      │
│                                   │     created_at   │      │
│                                   └────────┬─────────┘      │
│                                            │                 │
│                                            │ 1:1             │
│                                            │                 │
│                                   ┌────────▼──────────────┐  │
│                                   │submitted_health_data  │  │
│                                   ├───────────────────────┤  │
│                                   │PK: id (UUID)          │  │
│                                   │FK: session_id         │  │
│                                   │FK: hospital_id        │  │
│                                   │   patient_summary     │  │
│                                   │   submit_options      │  │
│                                   │   records (JSONB)     │  │
│                                   │   summary (JSONB)     │  │
│                                   │   expires_at          │  │
│                                   │   created_at          │  │
│                                   └───────────────────────┘  │
│                                                               │
└─────────────────────────────────────────────────────────────┘

참고:
- hospitals: 병원 기본 정보 (의료 제공자)
- hospital_users: Supabase Auth 사용자와 병원 연결
- submit_sessions: QR 제출 세션 정보
  - 토큰은 생성 후 SHA-256 해싱으로 저장
  - 30분 유효기간
  - status: waiting / submitted / expired / viewed
  - API: 로그인 사용자의 병원 데이터만 조회 가능
  - RLS: 자신의 병원 데이터만 조회 가능 (향후)
- submitted_health_data: 환자가 제출한 임시 데이터
  - 24시간 만료
  - JSONB로 유연한 저장
  - API: 로그인 사용자의 병원 데이터만 조회 가능
  - RLS: 자신의 병원 데이터만 조회 가능 (향후)
```

---

## 6️⃣ 보안 흐름

```
┌─────────────────────────────────────────────────────────────┐
│                    보안 토큰 처리 흐름                         │
└─────────────────────────────────────────────────────────────┘

[병원 측: QR 세션 생성]

  ▼
  API: POST /api/hospital/create-session
  │
  ├─► 토큰 생성 (서버)
  │   token = createRandomToken()  // 128자 랜덤 문자열
  │   예: "a1b2c3d4e5f6g7h8..."
  │
  ├─► 토큰 해싱
  │   tokenHash = hashToken(token)  // SHA-256
  │   예: "5a3c2d9e8f1b4c7a6d9e2f1a3c5b8d9e..."
  │
  ├─► DB 저장
  │   INSERT submit_sessions (
  │     hospital_id,
  │     submit_token_hash,  ◄── 해싱된 값만 저장!
  │     status,
  │     expires_at
  │   )
  │
  ├─► 응답 (클라이언트)
  │   {
  │     sessionId: "...",
  │     token: "a1b2c3d4e5f6g7h8...",  ◄── 평문 토큰 1회만 전달
  │     submitUrl: "http://localhost:3000/patient/submit?..."
  │   }
  │
  └─► 병원 직원이 URL을 환자에게 전달
      (URL에 토큰이 포함됨)


[환자 측: 제출 시]

  ▼
  환자가 URL 또는 QR로 session_id + token 수신
  │
  ▼
  API: POST /api/patient/submit-records
  (sessionId, token, records)
  │
  ├─► 서버에서 토큰 검증
  │   1. DB에서 session_id로 레코드 조회
  │      SELECT submit_token_hash FROM submit_sessions
  │      WHERE id = sessionId
  │      결과: "5a3c2d9e8f1b4c7a6d9e2f1a3c5b8d9e..."
  │
  │   2. 받은 token 해싱
  │      receivedHash = hashToken(token)
  │      예: "5a3c2d9e8f1b4c7a6d9e2f1a3c5b8d9e..."
  │
  │   3. 비교
  │      if (receivedHash === storedHash) {
  │        // 유효한 토큰 ✓
  │        // 제출 진행
  │      } else {
  │        // 잘못된 토큰 ✗
  │        // 거부
  │      }
  │
  ├─► 만료 확인
  │   if (now > expires_at) {
  │     // 만료됨
  │     return error("세션이 만료되었습니다")
  │   }
  │
  ├─► 중복 제출 확인
  │   if (status !== "waiting") {
  │     return error("이미 제출되었거나 만료된 세션입니다")
  │   }
  │
  ├─► 데이터 삽입 및 상태 변경
  │   INSERT submitted_health_data (...)
  │   UPDATE submit_sessions SET status = "submitted"
  │
  └─► 응답
      "제출이 완료되었습니다"


[추가 보안 정책]

• Supabase RLS (Row Level Security)
  - 병원 직원은 자신의 병원 데이터만 조회 가능 (향후)
  - 환자 데이터는 임시 제출만 가능

• 환경변수 분리
  - NEXT_PUBLIC_SUPABASE_ANON_KEY: 클라이언트
  - SUPABASE_SERVICE_ROLE_KEY: 서버만 (Next.js Route Handler)

• 세션 만료
  - 30분 유효기간
  - 환자 측: 마지막 24시간 만료

• 민감정보 로깅 금지
  - 토큰을 console.log에 출력하지 않음
  - 진료 민감정보 보호
```

---

## 7️⃣ 상태 전이도 (State Machine)

```
┌──────────────────────────────────────────────────────────┐
│         submit_sessions 상태 전이도                       │
└──────────────────────────────────────────────────────────┘

                    [CREATE]
                       │
                       ▼
    ┌─────────────────────────────┐
    │      WAITING (대기 중)        │
    │  - 환자 제출 대기            │
    │  - 세션 유효 (30분)         │
    └────────────┬────────────────┘
                 │
        [환자가 제출] │ 또는 [30분 경과]
                 │
                 ├──────────────────────┐
                 ▼                      ▼
      ┌──────────────────┐    ┌──────────────────┐
      │   SUBMITTED      │    │    EXPIRED       │
      │  (제출 완료)      │    │    (만료됨)       │
      │ - 데이터 수신 ✓   │    │ - 제출 불가      │
      │ - 병원에서 조회   │    │ - 새 QR 필요     │
      └────────┬─────────┘    └──────────────────┘
               │
        [병원이 조회] │
               │
               ▼
      ┌──────────────────┐
      │     VIEWED       │
      │   (확인 완료)     │
      │ - 병원이 열람    │
      │ - 진료 참고      │
      └──────────────────┘
               │
        [24시간 경과] │
               │
               ▼
      ┌──────────────────┐
      │     DELETED      │
      │   (삭제/완료)     │
      │ - 임시 데이터 제거│
      │ - 자동 정리      │
      └──────────────────┘

규칙:
• WAITING → SUBMITTED: 환자가 제출할 때만 (토큰 검증 필수)
• WAITING → EXPIRED: 30분 경과 자동
• SUBMITTED → VIEWED: 병원이 데이터 조회할 때
• EXPIRED: 새 QR 세션 생성 필요
• 이미 SUBMITTED인 세션에 다시 제출하면 거부
```

---

## 8️⃣ 기술 스택

```
┌──────────────────────────────────────────────────┐
│            기술 스택 (Tech Stack)                 │
├──────────────────────────────────────────────────┤
│                                                  │
│ Frontend (환자/병원)                             │
│ ├─ Next.js 15.5.2 (App Router)                  │
│ ├─ React 18                                     │
│ ├─ TypeScript 5                                 │
│ ├─ Tailwind CSS 3                               │
│ └─ Chart.js + react-chartjs-2 (차트)            │
│                                                  │
│ Client Storage                                  │
│ ├─ IndexedDB (환자 로컬 기록)                    │
│ └─ idb@7.1.1 (라이브러리)                        │
│                                                  │
│ QR Processing                                   │
│ └─ qr-scanner@1.4.2 (카메라/파일)               │
│                                                  │
│ Backend                                         │
│ ├─ Next.js Route Handler (API)                  │
│ ├─ Node.js Runtime                              │
│ └─ SHA-256 (토큰 해싱)                           │
│                                                  │
│ Database / Backend-as-a-Service                 │
│ ├─ Supabase                                     │
│ ├─ PostgreSQL                                   │
│ ├─ Supabase Auth (향후)                         │
│ └─ Row Level Security (향후)                    │
│                                                  │
│ Deployment                                      │
│ └─ Vercel (Next.js 최적화)                       │
│                                                  │
│ Development                                     │
│ ├─ npm / Node.js                                │
│ ├─ ESLint                                       │
│ └─ PostCSS + Autoprefixer                       │
│                                                  │
└──────────────────────────────────────────────────┘
```

---

## ✨ 요약

이 흐름도는 다음을 보여줍니다:

1. **시스템 구조**: 환자 브라우저 ← API ← Supabase 관계
2. **환자 흐름**: 기록 입력 → QR/URL 제출 → 이력 저장
3. **병원 흐름**: QR 생성 → 상태 폴링 → 데이터 수신 → 차트/표 표시
4. **API 시퀀스**: 각 단계별 통신 흐름
5. **DB 관계**: 테이블 간 관계 및 데이터 흐름
6. **보안**: 토큰 생성-해싱-검증 프로세스
7. **상태 관리**: 세션 생명주기
8. **기술 선택**: 각 계층의 기술

**모든 주요 프로세스가 구현되어 동작하는 상태입니다!**
