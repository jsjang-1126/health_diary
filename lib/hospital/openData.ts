export type HospitalOpenDataItem = {
  managementNumber: string;
  name: string;
  roadAddress: string;
  lotAddress: string;
  phone: string;
  postalCode: string;
  businessStatusName: string;
  businessStatusCode: string;
  detailStatusName: string;
  detailStatusCode: string;
  licenseDate: string;
  medicalInstitutionType: string;
  businessTypeName: string;
  doctorCount: number | null;
  bedCount: number | null;
  roomCount: number | null;
  departmentNames: string;
  totalArea: number | null;
  x: string;
  y: string;
  raw: Record<string, unknown>;
};

const stringValue = (item: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = item[key];
    if (value !== undefined && value !== null && String(value).trim()) {
      return String(value).trim();
    }
  }
  return '';
};

const numberValue = (item: Record<string, unknown>, keys: string[]) => {
  const value = stringValue(item, keys);
  if (!value) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const normalizeHospitalOpenDataItem = (item: Record<string, unknown>): HospitalOpenDataItem => {
  return {
    managementNumber: stringValue(item, ['managementNumber', '관리번호', 'mgtNo', 'MGT_NO', 'MGMT_NO', 'MNG_NO']),
    name: stringValue(item, ['name', '사업장명', 'bplcNm', 'BPLC_NM']),
    roadAddress: stringValue(item, ['roadAddress', '도로명주소', 'rdnWhlAddr', 'RDN_WHL_ADDR', 'ROAD_NM_ADDR']),
    lotAddress: stringValue(item, ['lotAddress', '지번주소', 'siteWhlAddr', 'SITE_WHL_ADDR', 'LOTNO_ADDR']),
    phone: stringValue(item, ['phone', '전화번호', 'siteTel', 'SITE_TEL', 'TELNO']),
    postalCode: stringValue(item, ['postalCode', '도로명우편번호', 'rdnPostNo', 'RDN_POST_NO', '소재지우편번호', 'ROAD_NM_ZIP']),
    businessStatusName: stringValue(item, ['businessStatusName', '영업상태명', 'trdStateNm', 'TRD_STATE_NM', 'SALS_STTS_NM']),
    businessStatusCode: stringValue(item, ['businessStatusCode', '영업상태코드', 'trdStateGbn', 'TRD_STATE_GBN', 'SALS_STTS_CD']),
    detailStatusName: stringValue(item, ['detailStatusName', '상세영업상태명', 'dtlStateNm', 'DTL_STATE_NM', 'DTL_SALS_STTS_NM']),
    detailStatusCode: stringValue(item, ['detailStatusCode', '상세영업상태코드', 'dtlStateGbn', 'DTL_STATE_GBN', 'DTL_SALS_STTS_CD']),
    licenseDate: stringValue(item, ['licenseDate', '인허가일자', 'apvPermYmd', 'APV_PERM_YMD', 'LCPT_YMD', 'LCPMT_YMD']),
    medicalInstitutionType: stringValue(item, ['medicalInstitutionType', '의료기관종별명', 'MDLCR_INST_BTP_NM']),
    businessTypeName: stringValue(item, ['businessTypeName', '업태구분명', 'uptaeNm', 'UPTAE_NM']),
    doctorCount: numberValue(item, ['doctorCount', '의료인수']),
    bedCount: numberValue(item, ['bedCount', '병상수']),
    roomCount: numberValue(item, ['roomCount', '입원실수']),
    departmentNames: stringValue(item, ['departmentNames', '진료과목내용명', 'MDEXM_SBJCT_CN_NM']),
    totalArea: numberValue(item, ['totalArea', '총면적', 'siteArea', 'SITE_AREA']),
    x: stringValue(item, ['x', '좌표정보(X)', 'X', 'ORD_INFO_X']),
    y: stringValue(item, ['y', '좌표정보(Y)', 'Y', 'ORD_INFO_Y']),
    raw: item,
  };
};

export const isOpenHospital = (item: HospitalOpenDataItem) => {
  const statusText = `${item.businessStatusName} ${item.detailStatusName}`;
  return statusText.includes('영업') || statusText.includes('정상') || statusText.includes('영업중');
};
