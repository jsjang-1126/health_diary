기술 스택 변경:
- 백엔드는 FastAPI 대신 Supabase를 사용한다.
- 프론트엔드는 Next.js + TypeScript로 개발한다.
- 배포는 Vercel을 사용한다.
- DB/Auth/임시 데이터 저장은 Supabase를 사용한다.
- 환자 원본 건강기록은 서버에 상시 저장하지 않고 브라우저 IndexedDB에 저장한다.
- 병원 방문 시 QR 세션을 통해 선택된 기록만 Supabase에 임시 저장한다.
- 병원 웹앱은 Supabase에서 제출 데이터를 조회하여 요약/그래프/표를 보여준다.
- 초기 MVP는 Realtime 대신 polling으로 구현해도 된다.
- 민감한 서버 작업은 Next.js Route Handler에서 처리한다.

내가 예상하는 프로젝트 구조
health-diary/
  README.md
  AGENTS.md
  docs/
    PROJECT_SPEC.md
    TECH_STACK_CHANGE.md
    SUPABASE_SCHEMA.sql
    SECURITY_POLICY.md
    WORK_HISTOTY.md

  app/
    page.tsx

    patient/
      page.tsx
      records/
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
    patient/
    hospital/
    charts/
    qr/
    layout/

  lib/
    supabase/
      client.ts
      server.ts
      admin.ts
    local-db/
      indexedDb.ts
    health/
      summary.ts
      types.ts
    security/
      token.ts

처음 시작 하면서 할일
1. Supabase 프로젝트 생성
2. hospitals, hospital_users, submit_sessions, submitted_health_data 테이블 생성
3. 병원 로그인
4. 병원 QR 세션 생성
5. 환자 로컬 기록 더미 입력
6. 환자 QR 스캔 또는 session URL 입력
7. 환자 기록 제출
8. 병원 화면에서 polling으로 제출 확인
9. 병원 화면에서 표와 간단 그래프 표시