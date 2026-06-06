# 화면 흐름과 데이터 흐름

이 문서는 현재 개발 중인 화면 기준으로 전체 흐름을 빠르게 보기 위한 차트이다.

핵심 원칙은 다음이다.

- 환자 원본 건강기록은 환자 브라우저 IndexedDB에 저장한다.
- 병원은 QR 제출 세션을 만들고, 환자는 선택한 기간/항목만 임시 제출한다.
- Supabase에는 병원, 사용자, 환자 메타, 병원-환자 연결, 제출 세션, 임시 제출 데이터가 저장된다.
- 시스템 운영관리자는 운영 메타와 기준정보를 본다. 환자 원본 건강기록을 상시 조회하는 흐름은 만들지 않는다.

## 1. 개발용 메인 화면 흐름

```mermaid
flowchart LR
  DevHome["/ 개발용 메인"] --> PatientGroup["환자용 메뉴"]
  DevHome --> HospitalGroup["병원용 메뉴"]
  DevHome --> AdminGroup["관리자용 메뉴"]

  PatientGroup --> PatientHome["/patient 환자 홈"]
  PatientGroup --> PatientRegister["/patient/register 환자 등록"]
  PatientGroup --> PatientRecords["/patient/records 기록 목록"]
  PatientGroup --> PatientNewRecord["/patient/records/new 새 기록 입력"]
  PatientGroup --> PatientCharts["/patient/charts 그래프"]
  PatientGroup --> PatientSubmit["/patient/submit 병원 제출"]
  PatientGroup --> PatientHistory["/patient/history 제출 이력"]

  HospitalGroup --> HospitalHome["/hospital 병원 홈"]
  HospitalGroup --> HospitalRegister["/hospital/register 병원 등록"]
  HospitalGroup --> HospitalLogin["/hospital/login 병원 로그인"]
  HospitalGroup --> HospitalReceive["/hospital/receive 환자 기록 받기"]
  HospitalGroup --> HospitalPatients["/hospital/patients 환자관리"]

  AdminGroup --> AdminHome["/admin 운영관리자 홈"]
  AdminGroup --> AdminReference["/admin/reference-codes 기준정보 관리"]
  AdminGroup --> AdminTemplates["/admin/care-templates 관리 템플릿 설정"]
  AdminGroup --> AdminHospitals["/admin/hospitals 병원 관리"]
  AdminGroup --> AdminPatients["/admin/patients 환자 메타 관리"]
  AdminGroup --> AdminSessions["/admin/submit-sessions 제출 세션 모니터링"]
```

## 2. 환자 화면 중심 흐름

```mermaid
flowchart TD
  PatientHome["환자 홈"] --> PatientRegister["환자 등록"]
  PatientHome --> NewRecord["오늘 기록 입력"]
  PatientHome --> RecordList["기록 목록"]
  PatientHome --> ChartView["그래프 보기"]
  PatientHome --> SubmitStart["병원 제출"]
  PatientHome --> SubmitHistory["제출 이력"]

  PatientRegister --> ProfileMeta["환자 메타 저장"]
  PatientRegister --> CareCategories["본인 관리 항목 선택"]
  PatientRegister --> HospitalFind["병원찾기 / 병원찾기(임시)"]
  HospitalFind --> RegisteredHospitals["다니는 병원 등록"]

  NewRecord --> IndexedRecords["IndexedDB 건강기록 저장"]
  RecordList --> IndexedRecords
  ChartView --> IndexedRecords

  SubmitStart --> ScanOrUrl["QR 스캔 또는 세션 URL 입력"]
  ScanOrUrl --> SelectSubmit["제출 기간/항목 선택"]
  SelectSubmit --> Consent["제출 동의"]
  Consent --> SubmitRecords["선택 기록 전송"]
  SubmitRecords --> SubmitHistory
```

## 3. 병원 화면 중심 흐름

```mermaid
flowchart TD
  HospitalHome["병원 홈"] --> HospitalRegister["병원 등록"]
  HospitalHome --> HospitalLogin["병원 로그인"]
  HospitalHome --> Receive["환자 기록 받기"]
  HospitalHome --> PatientManage["환자관리"]

  HospitalRegister --> SearchOpenApi["공공데이터 병원 검색"]
  SearchOpenApi --> CreateHospitalUser["병원 + 관리자 계정 생성"]

  HospitalLogin --> AuthSession["Supabase Auth 세션"]
  AuthSession --> Receive
  AuthSession --> PatientManage

  Receive --> CreateSession["QR 제출 세션 생성"]
  CreateSession --> ShowQr["QR / 제출 URL 표시"]
  ShowQr --> Polling["제출 상태 polling"]
  Polling --> Received["제출 데이터 수신 확인"]
  Received --> SummaryReport["요약 / 그래프 / 원본표"]

  PatientManage --> CandidateTab["미등록 후보 환자 탭"]
  PatientManage --> ActiveTab["등록 환자 목록 탭"]
  CandidateTab --> ConfirmPatient["우리병원 환자로 확인"]
  ActiveTab --> DisableManage["관리 안함"]
```

## 4. 운영관리자 화면 흐름

```mermaid
flowchart TD
  AdminHome["운영관리자 홈"] --> AdminHospitals["병원 관리"]
  AdminHome --> AdminPatients["환자 메타 관리"]
  AdminHome --> AdminSessions["제출 세션 모니터링"]
  AdminHome --> AdminReference["기준정보 관리"]
  AdminHome --> AdminTemplates["관리 템플릿 설정"]

  AdminHospitals --> HospitalAdmins["병원별 관리자 / email 확인"]
  AdminHospitals --> HospitalCounts["병원 사용자 수 / 연결 환자 수"]

  AdminPatients --> PatientMeta["환자 목록 / 상태 / 병명 코드"]
  AdminPatients --> PatientHospitals["환자가 등록한 다니는 병원"]
  AdminPatients --> HospitalLinks["병원별 환자 연결 상태"]

  AdminReference --> ReferenceGroups["대분류 코드"]
  AdminReference --> ReferenceCodes["관리 항목 / 기록 항목 / 단위 / 주기 / 값 유형"]

  AdminTemplates --> CareTemplate["관리 항목별 기본 기록 템플릿"]
  CareTemplate --> TemplateItems["기록 항목 / 값 유형 / 단위 / 주기 / 기준범위"]

  AdminSessions --> SubmitSessions["QR 제출 세션 상태"]
  AdminSessions --> SubmittedData["임시 제출 데이터 생성 여부"]
```

## 5. 환자 등록 데이터 흐름

```mermaid
flowchart LR
  PatientRegisterScreen["/patient/register"] --> PatientApi["POST /api/patient/register"]

  PatientApi --> PatientsTable[("patients")]
  PatientApi --> RegisteredHospitals[("patient_registered_hospitals")]

  PatientApi --> CareTemplates[("care_templates")]
  CareTemplates --> PatientCarePrograms[("patient_care_programs")]
  PatientCarePrograms --> PatientCareProgramItems[("patient_care_program_items")]

  ReferenceCodes[("reference_codes")] --> PatientRegisterScreen
  Hospitals[("hospitals")] --> TempHospitalFinder["병원찾기(임시)"]
  TempHospitalFinder --> PatientRegisterScreen

  OpenApi["공공데이터 병원 API"] --> PublicHospitalFinder["병원찾기"]
  PublicHospitalFinder --> PatientRegisterScreen
```

## 6. 병원 환자관리 데이터 흐름

```mermaid
flowchart LR
  PatientRegister["환자 등록 화면"] --> RegisteredHospitals[("patient_registered_hospitals")]

  HospitalPatientsScreen["/hospital/patients"] --> HospitalPatientsApi["GET /api/hospital/patients"]
  HospitalPatientsApi --> RegisteredHospitals
  HospitalPatientsApi --> HospitalPatientLinks[("hospital_patient_links")]
  HospitalPatientsApi --> Patients[("patients")]

  RegisteredHospitals --> CandidateList["미등록 후보 환자"]
  HospitalPatientLinks --> ActiveList["등록 환자 목록"]

  CandidateList --> ConfirmAction["확인"]
  ConfirmAction --> ConfirmApi["POST /api/hospital/patients action=confirm"]
  ConfirmApi --> HospitalPatientLinks

  ActiveList --> DisableAction["관리 안함"]
  DisableAction --> DisableApi["POST /api/hospital/patients action=unlink"]
  DisableApi --> HospitalPatientLinks
```

## 7. QR 제출 데이터 흐름

```mermaid
sequenceDiagram
  participant H as 병원 화면
  participant A as Next API
  participant S as Supabase
  participant P as 환자 화면
  participant L as 환자 IndexedDB

  H->>A: POST /api/hospital/create-session
  A->>S: submit_sessions insert<br/>token hash, hospital_id, expires_at
  A-->>H: session_id, token, submit_url
  H-->>P: QR 또는 제출 URL 표시

  P->>L: 선택 기간/항목 건강기록 조회
  P->>P: 제출 동의
  P->>A: POST /api/patient/submit-records<br/>session_id, token, records
  A->>S: submit_sessions token/만료 검증
  A->>S: submitted_health_data insert
  A->>S: submit_sessions status=submitted
  A-->>P: 제출 완료

  H->>A: GET /api/hospital/session-status polling
  A->>S: submit_sessions 조회
  A-->>H: status=submitted
  H->>A: GET /api/hospital/submitted-data
  A->>S: submitted_health_data 조회
  A-->>H: 요약/그래프/원본표 표시용 데이터
```

## 8. 저장 위치 요약

```mermaid
flowchart TB
  subgraph Browser["환자 브라우저"]
    IndexedDb[("IndexedDB")]
    IndexedDb --> LocalProfile["patient_profile"]
    IndexedDb --> LocalRecords["health_records"]
    IndexedDb --> LocalHistory["submit_history"]
  end

  subgraph Supabase["Supabase"]
    Hospitals[("hospitals")]
    HospitalUsers[("hospital_users")]
    Patients[("patients")]
    PatientRegisteredHospitals[("patient_registered_hospitals")]
    HospitalPatientLinks[("hospital_patient_links")]
    ReferenceCodes[("reference_codes")]
    CareTemplates[("care_templates")]
    PatientCarePrograms[("patient_care_programs")]
    SubmitSessions[("submit_sessions")]
    SubmittedHealthData[("submitted_health_data")]
  end

  LocalRecords -->|환자 동의 후 선택 제출| SubmittedHealthData
  SubmitSessions --> SubmittedHealthData
  Hospitals --> HospitalUsers
  Hospitals --> PatientRegisteredHospitals
  Hospitals --> HospitalPatientLinks
  Patients --> PatientRegisteredHospitals
  Patients --> HospitalPatientLinks
  ReferenceCodes --> CareTemplates
  CareTemplates --> PatientCarePrograms
```

## 9. 현재 구현상 주의점

- `patients`는 개발 편의를 위한 환자 메타 저장소이다. 환자 건강기록 원본 저장소가 아니다.
- `patient_registered_hospitals`는 환자가 다닌다고 등록한 병원 목록이다.
- `hospital_patient_links`는 병원이 우리병원 환자라고 확인한 연결 목록이다.
- `submitted_health_data`는 QR 제출용 임시 데이터이다. 장기 보관 데이터가 아니다.
- 병원 화면 API는 로그인한 사용자의 `hospital_users.hospital_id` 기준으로 병원 데이터를 제한해야 한다.
