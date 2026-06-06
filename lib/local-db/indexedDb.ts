import { openDB } from 'idb';
import type { HealthRecord, PatientProfile, SubmitHistory } from '../health/types';

const DB_NAME = 'health_diary_db';
const DB_VERSION = 1;
const HEALTH_RECORD_STORE = 'health_records';
const PROFILE_STORE = 'patient_profile';
const SUBMIT_HISTORY_STORE = 'submit_history';

export const getDb = async () => {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(PROFILE_STORE)) {
        db.createObjectStore(PROFILE_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(HEALTH_RECORD_STORE)) {
        const store = db.createObjectStore(HEALTH_RECORD_STORE, { keyPath: 'id' });
        store.createIndex('measuredAt', 'measuredAt');
        store.createIndex('recordType', 'recordType');
      }
      if (!db.objectStoreNames.contains(SUBMIT_HISTORY_STORE)) {
        db.createObjectStore(SUBMIT_HISTORY_STORE, { keyPath: 'id' });
      }
    },
  });
};

export const savePatientProfile = async (profile: PatientProfile) => {
  const db = await getDb();
  await db.put(PROFILE_STORE, profile);
};

export const getPatientProfile = async (): Promise<PatientProfile | undefined> => {
  const db = await getDb();
  return db.get(PROFILE_STORE, 'default');
};

export const addHealthRecord = async (record: HealthRecord) => {
  const db = await getDb();
  await db.put(HEALTH_RECORD_STORE, record);
};

export const getHealthRecords = async (): Promise<HealthRecord[]> => {
  const db = await getDb();
  return db.getAllFromIndex(HEALTH_RECORD_STORE, 'measuredAt');
};

export const getHealthRecordsByType = async (recordType: HealthRecord['recordType']): Promise<HealthRecord[]> => {
  const db = await getDb();
  return db.getAllFromIndex(HEALTH_RECORD_STORE, 'recordType', recordType);
};

export const deleteHealthRecord = async (id: string) => {
  const db = await getDb();
  await db.delete(HEALTH_RECORD_STORE, id);
};

export const addSubmitHistory = async (history: SubmitHistory) => {
  const db = await getDb();
  await db.put(SUBMIT_HISTORY_STORE, history);
};

export const getSubmitHistory = async (): Promise<SubmitHistory[]> => {
  const db = await getDb();
  return db.getAll(SUBMIT_HISTORY_STORE);
};
