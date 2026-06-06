export type RecordType =
  | 'blood_pressure'
  | 'blood_glucose'
  | 'body_status'
  | 'medication'
  | 'symptom';

export type HealthRecord = {
  id: string;
  recordType: RecordType;
  measuredAt: string;
  values: Record<string, number | string | boolean | null>;
  tags?: Record<string, string | number | boolean | null>;
  memo?: string;
  createdAt: string;
  updatedAt: string;
};

export type PatientProfile = {
  id: string;
  name: string;
  birthYear?: number;
  gender?: 'M' | 'F' | 'OTHER' | '';
  createdAt: string;
  updatedAt: string;
};

export type SubmitHistory = {
  id: string;
  hospitalName: string;
  submittedAt: string;
  fromDate: string;
  toDate: string;
  includedTypes: string[];
  success: boolean;
};
