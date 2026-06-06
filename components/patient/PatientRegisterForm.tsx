'use client';

import { FormEvent, useState } from 'react';
import type { HospitalOpenDataItem } from '@/lib/hospital/openData';
import type { ReferenceCodeRow } from '@/lib/admin/referenceCodes';

type PatientRegisterFormProps = {
  careCategories: ReferenceCodeRow[];
  systemHospitals: HospitalSelection[];
  registeredPatients: RegisteredPatient[];
};

type HospitalSelection = HospitalOpenDataItem & {
  hospitalId?: string;
  source?: 'system' | 'open_api';
};

type RegisteredPatientHospital = {
  hospitalId?: string;
  managementNumber: string;
  name: string;
  roadAddress: string;
  lotAddress: string;
  phone: string;
  departmentNames: string;
  raw: Record<string, unknown>;
};

type RegisteredPatient = {
  id: string;
  displayName: string;
  residentBirthCode: string;
  residentGenderDigit: string;
  phone: string;
  address: string;
  bloodType: string;
  heightCm: number | null;
  weightKg: number | null;
  primaryCareCategory: string;
  specialNotes: string;
  hospitals: RegisteredPatientHospital[];
};

export default function PatientRegisterForm({ careCategories, systemHospitals, registeredPatients }: PatientRegisterFormProps) {
  const [editingPatientId, setEditingPatientId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [residentBirthCode, setResidentBirthCode] = useState('');
  const [residentGenderDigit, setResidentGenderDigit] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [bloodType, setBloodType] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [specialNotes, setSpecialNotes] = useState('');
  const [careCategoryCodes, setCareCategoryCodes] = useState<string[]>([]);
  const [hospitalName, setHospitalName] = useState('');
  const [hospitalRegion, setHospitalRegion] = useState('');
  const [hospitalResults, setHospitalResults] = useState<HospitalSelection[]>([]);
  const [selectedHospitals, setSelectedHospitals] = useState<HospitalSelection[]>([]);
  const [patientImporterOpen, setPatientImporterOpen] = useState(false);
  const [hospitalFinderOpen, setHospitalFinderOpen] = useState(false);
  const [temporaryHospitalFinderOpen, setTemporaryHospitalFinderOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [registeredPatientId, setRegisteredPatientId] = useState('');

  const toggleCareCategory = (code: string) => {
    setCareCategoryCodes((current) => (
      current.includes(code) ? current.filter((item) => item !== code) : [...current, code]
    ));
  };

  const loadPatient = (patient: RegisteredPatient) => {
    setEditingPatientId(patient.id);
    setDisplayName(patient.displayName);
    setResidentBirthCode(patient.residentBirthCode);
    setResidentGenderDigit(patient.residentGenderDigit);
    setPhone(patient.phone);
    setAddress(patient.address);
    setBloodType(patient.bloodType);
    setHeightCm(patient.heightCm ? String(patient.heightCm) : '');
    setWeightKg(patient.weightKg ? String(patient.weightKg) : '');
    setSpecialNotes(patient.specialNotes);
    setCareCategoryCodes(patient.primaryCareCategory ? [patient.primaryCareCategory] : []);
    setSelectedHospitals(patient.hospitals.map((hospital) => ({
      hospitalId: hospital.hospitalId,
      source: hospital.hospitalId ? 'system' : 'open_api',
      managementNumber: hospital.managementNumber,
      name: hospital.name,
      roadAddress: hospital.roadAddress,
      lotAddress: hospital.lotAddress,
      phone: hospital.phone,
      postalCode: '',
      businessStatusName: '',
      businessStatusCode: '',
      detailStatusName: '',
      detailStatusCode: '',
      licenseDate: '',
      medicalInstitutionType: '',
      businessTypeName: '',
      doctorCount: null,
      bedCount: null,
      roomCount: null,
      departmentNames: hospital.departmentNames,
      totalArea: null,
      x: '',
      y: '',
      raw: hospital.raw,
    })));
    setRegisteredPatientId(patient.id);
    setMessage('등록된 환자 정보를 불러왔습니다. 수정 후 환자등록 버튼을 누르면 저장됩니다.');
    setPatientImporterOpen(false);
  };

  const searchHospitals = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearching(true);
    setMessage(null);

    try {
      const params = new URLSearchParams({ name: hospitalName, region: hospitalRegion });
      const response = await fetch(`/api/hospital/search?${params.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? '병원 조회에 실패했습니다.');
      }

      setHospitalResults(data.items ?? []);
      if ((data.items ?? []).length === 0) {
        setMessage('검색 결과가 없습니다. 병원명 또는 지역을 조금 더 넓게 입력해 보세요.');
      }
    } catch (err) {
      setHospitalResults([]);
      setMessage(err instanceof Error ? err.message : '병원 조회 중 오류가 발생했습니다.');
    } finally {
      setSearching(false);
    }
  };

  const addHospital = (hospital: HospitalSelection) => {
    setSelectedHospitals((current) => {
      if (current.some((item) => item.managementNumber === hospital.managementNumber)) {
        return current;
      }
      return [...current, hospital];
    });
    setHospitalFinderOpen(false);
    setTemporaryHospitalFinderOpen(false);
  };

  const removeHospital = (managementNumber: string) => {
    setSelectedHospitals((current) => current.filter((hospital) => hospital.managementNumber !== managementNumber));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    if (!editingPatientId) {
      setRegisteredPatientId('');
    }

    try {
      const response = await fetch('/api/patient/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: editingPatientId,
          displayName,
          residentBirthCode,
          residentGenderDigit,
          phone,
          address,
          bloodType,
          heightCm,
          weightKg,
          specialNotes,
          careCategoryCodes,
          hospitals: selectedHospitals,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? '환자 등록에 실패했습니다.');
      }

      setRegisteredPatientId(data.patientId);
      setEditingPatientId(data.patientId);
      setMessage(
        data.duplicateWarning
          ? `저장되었습니다. 같은 성명, 주민번호 입력값, 전화번호 조합이 ${data.duplicateCount}건 있습니다.`
          : data.mode === 'updated' ? '환자 정보가 수정되었습니다.' : '환자 등록이 완료되었습니다.',
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '환자 등록 중 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="rounded-[28px] bg-white p-5 shadow-lg sm:p-8">
        <section>
          <p className="text-sm font-semibold text-slate-500">필수 정보</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              <span className="flex items-center justify-between gap-3">
                <span>성명</span>
                <button
                  type="button"
                  onClick={() => setPatientImporterOpen(true)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-500"
                >
                  가져오기(임시)
                </button>
              </span>
              <input
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                required
                className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              전화번호
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
                autoComplete="tel"
                inputMode="tel"
                placeholder="01012345678"
                className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              주민번호
              <div className="mt-2 flex w-full max-w-[29ch] items-center overflow-hidden rounded-2xl border border-slate-300 bg-white focus-within:border-slate-900">
                <input
                  type="text"
                  value={residentBirthCode}
                  onChange={(event) => setResidentBirthCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  inputMode="numeric"
                  minLength={6}
                  maxLength={6}
                  placeholder="예: 700101"
                  className="w-[9ch] border-0 px-3 py-3 text-base outline-none"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="text"
                  value={residentGenderDigit}
                  onChange={(event) => setResidentGenderDigit(event.target.value.replace(/\D/g, '').slice(0, 1))}
                  required
                  inputMode="numeric"
                  minLength={1}
                  maxLength={1}
                  placeholder="1"
                  className="w-[4ch] border-0 px-2 py-3 text-center text-base outline-none"
                />
                <span className="select-none pr-3 text-base tracking-[0.12em] text-slate-400">●●●●●●</span>
              </div>
            </label>

          </div>
        </section>

        <section className="mt-8">
          <p className="text-sm font-semibold text-slate-500">선택 정보</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              주소
              <input
                type="text"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                autoComplete="street-address"
                className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              혈액형
              <select
                value={bloodType}
                onChange={(event) => setBloodType(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
              >
                <option value="">선택 안 함</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium text-slate-700">
                키 cm
                <input
                  type="number"
                  value={heightCm}
                  onChange={(event) => setHeightCm(event.target.value)}
                  inputMode="decimal"
                  className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                체중 kg
                <input
                  type="number"
                  value={weightKg}
                  onChange={(event) => setWeightKg(event.target.value)}
                  inputMode="decimal"
                  className="mt-2 w-full rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
                />
              </label>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <p className="text-sm font-semibold text-slate-500">본인 관리 항목</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {careCategories.map((category) => (
              <label key={category.code} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={careCategoryCodes.includes(category.code)}
                  onChange={() => toggleCareCategory(category.code)}
                  className="h-4 w-4"
                />
                {category.name}
              </label>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <p className="text-sm font-semibold text-slate-500">특이사항</p>
          <textarea
            value={specialNotes}
            onChange={(event) => setSpecialNotes(event.target.value)}
            className="mt-4 min-h-[110px] w-full rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
          />
        </section>

        <button
          type="submit"
          disabled={submitting}
          className="mt-8 w-full rounded-3xl bg-slate-950 px-5 py-4 text-lg font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? '등록 중...' : '환자 등록'}
        </button>

        {message ? (
          <div className="mt-4 rounded-2xl bg-slate-100 p-4 text-sm text-slate-700">
            <p>{message}</p>
            {registeredPatientId ? <p className="mt-2 break-all text-xs text-slate-500">환자 ID: {registeredPatientId}</p> : null}
          </div>
        ) : null}
      </form>

      <section className="rounded-[28px] bg-white p-5 shadow-lg sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-500">다니는 병원</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setHospitalFinderOpen(true)}
              className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500"
            >
              병원찾기
            </button>
            <button
              type="button"
              onClick={() => setTemporaryHospitalFinderOpen(true)}
              className="rounded-2xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              병원찾기(임시)
            </button>
          </div>
        </div>

        {selectedHospitals.length > 0 ? (
          <div className="mt-4">
            <div className="mt-3 space-y-2">
              {selectedHospitals.map((hospital) => (
                <div key={hospital.managementNumber} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <div>
                    <p className="font-semibold text-slate-950">{hospital.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{hospital.roadAddress || hospital.lotAddress}</p>
                    {hospital.source === 'system' ? <p className="mt-1 text-xs font-semibold text-emerald-700">시스템 등록 병원</p> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeHospital(hospital.managementNumber)}
                    className="shrink-0 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-500"
                  >
                    삭제
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
            등록된 병원이 없습니다. 병원찾기로 다니는 병원을 추가하세요.
          </p>
        )}
      </section>

      {patientImporterOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-sm font-semibold text-slate-500">개발용</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-950">환자 가져오기(임시)</h2>
              </div>
              <button
                type="button"
                onClick={() => setPatientImporterOpen(false)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500"
              >
                닫기
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {registeredPatients.map((patient) => (
                <button
                  type="button"
                  key={patient.id}
                  onClick={() => loadPatient(patient)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-slate-400"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">{patient.displayName}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {patient.residentBirthCode}-{patient.residentGenderDigit}●●●●●● · {patient.phone || '전화번호 없음'}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        {patient.primaryCareCategory || '관리 항목 없음'} · 등록 병원 {patient.hospitals.length}개
                      </p>
                      {patient.hospitals.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {patient.hospitals.slice(0, 3).map((hospital) => (
                            <span key={hospital.managementNumber} className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-slate-600">
                              {hospital.name}
                            </span>
                          ))}
                          {patient.hospitals.length > 3 ? (
                            <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-slate-500">
                              +{patient.hospitals.length - 3}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">불러오기</span>
                  </div>
                </button>
              ))}
              {registeredPatients.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                  등록된 환자가 없습니다.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {hospitalFinderOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-sm font-semibold text-slate-500">다니는 병원</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-950">병원찾기</h2>
              </div>
              <button
                type="button"
                onClick={() => setHospitalFinderOpen(false)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500"
              >
                닫기
              </button>
            </div>

            <form onSubmit={searchHospitals} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <input
                type="text"
                value={hospitalName}
                onChange={(event) => setHospitalName(event.target.value)}
                required
                placeholder="병원명"
                className="rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
              />
              <input
                type="text"
                value={hospitalRegion}
                onChange={(event) => setHospitalRegion(event.target.value)}
                required
                placeholder="지역 또는 주소"
                className="rounded-2xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-slate-900"
              />
              <button
                type="submit"
                disabled={searching}
                className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
              >
                {searching ? '조회 중' : '조회'}
              </button>
            </form>

            <div className="mt-5 space-y-3">
              {hospitalResults.map((hospital) => (
                <button
                  type="button"
                  key={hospital.managementNumber}
                  onClick={() => addHospital(hospital)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-slate-400"
                >
                  <p className="font-semibold text-slate-950">{hospital.name}</p>
                  <p className="mt-1 text-sm text-slate-600">{hospital.roadAddress || hospital.lotAddress}</p>
                  <p className="mt-2 text-xs text-slate-400">{hospital.phone || '-'} · {hospital.departmentNames || '-'}</p>
                </button>
              ))}
              {hospitalResults.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                  병원명과 지역을 입력해 조회하면 결과가 표시됩니다.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {temporaryHospitalFinderOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-sm font-semibold text-slate-500">개발용</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-950">병원찾기(임시)</h2>
              </div>
              <button
                type="button"
                onClick={() => setTemporaryHospitalFinderOpen(false)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500"
              >
                닫기
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {systemHospitals.map((hospital) => (
                <button
                  type="button"
                  key={hospital.managementNumber}
                  onClick={() => addHospital(hospital)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-slate-400"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">{hospital.name}</p>
                      <p className="mt-1 text-sm text-slate-600">{hospital.roadAddress || hospital.lotAddress}</p>
                      <p className="mt-2 text-xs text-slate-400">{hospital.phone || '-'} · {hospital.departmentNames || '-'}</p>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">시스템</span>
                  </div>
                </button>
              ))}
              {systemHospitals.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                  시스템에 등록된 병원이 없습니다.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
