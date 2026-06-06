import { NextResponse } from 'next/server';
import { isOpenHospital, normalizeHospitalOpenDataItem } from '@/lib/hospital/openData';

type ApiMode = 'odcloud' | 'data-go-kr';

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const getRecords = (payload: unknown): Record<string, unknown>[] => {
  if (!payload || typeof payload !== 'object') {
    return [];
  }

  const data = payload as Record<string, unknown>;
  const candidates = [
    data.data,
    data.items,
    data.records,
    (data.response as Record<string, unknown> | undefined)?.body
      ? ((data.response as Record<string, unknown>).body as Record<string, unknown>).items
      : undefined,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate.filter((item): item is Record<string, unknown> => {
        return Boolean(item && typeof item === 'object' && !Array.isArray(item));
      });
    }

    if (candidate && typeof candidate === 'object') {
      const item = (candidate as Record<string, unknown>).item;
      if (Array.isArray(item)) {
        return item.filter((entry): entry is Record<string, unknown> => {
          return Boolean(entry && typeof entry === 'object' && !Array.isArray(entry));
        });
      }
    }
  }

  return [];
};

const textValue = (source: string, tag: string) => {
  const pattern = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = source.match(pattern);
  if (!match) {
    return '';
  }
  return match[1]
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
};

const getRecordsFromXml = (source: string): Record<string, unknown>[] => {
  const matches = Array.from(source.matchAll(/<item>([\s\S]*?)<\/item>/gi));
  return matches.map((match) => {
    const itemXml = match[1];
    return {
      BPLC_NM: textValue(itemXml, 'BPLC_NM'),
      ROAD_NM_ADDR: textValue(itemXml, 'ROAD_NM_ADDR'),
      LOTNO_ADDR: textValue(itemXml, 'LOTNO_ADDR'),
      MNG_NO: textValue(itemXml, 'MNG_NO'),
      TELNO: textValue(itemXml, 'TELNO'),
      ROAD_NM_ZIP: textValue(itemXml, 'ROAD_NM_ZIP'),
      SALS_STTS_NM: textValue(itemXml, 'SALS_STTS_NM'),
      SALS_STTS_CD: textValue(itemXml, 'SALS_STTS_CD'),
      DTL_SALS_STTS_NM: textValue(itemXml, 'DTL_SALS_STTS_NM'),
      DTL_SALS_STTS_CD: textValue(itemXml, 'DTL_SALS_STTS_CD'),
      LCPMT_YMD: textValue(itemXml, 'LCPMT_YMD'),
      MDLCR_INST_BTP_NM: textValue(itemXml, 'MDLCR_INST_BTP_NM'),
      MDEXM_SBJCT_CN_NM: textValue(itemXml, 'MDEXM_SBJCT_CN_NM'),
      ORD_INFO_X: textValue(itemXml, 'ORD_INFO_X'),
      ORD_INFO_Y: textValue(itemXml, 'ORD_INFO_Y'),
      rawXml: itemXml,
    };
  });
};

const hasSearchParams = (url: URL) => {
  return Array.from(url.searchParams.keys()).length > 0;
};

const buildApiUrl = (endpoint: string, serviceKey: string, name: string, region: string) => {
  const apiUrl = new URL(endpoint);
  const mode = (process.env.HOSPITAL_OPEN_API_MODE as ApiMode | undefined)
    ?? (apiUrl.hostname.includes('odcloud.kr') ? 'odcloud' : 'data-go-kr');
  const isClinicsApi = apiUrl.hostname === 'apis.data.go.kr' && apiUrl.pathname.endsWith('/1741000/clinics');

  if (isClinicsApi) {
    apiUrl.pathname = `${apiUrl.pathname}/info`;
  }

  const decodedKey = safeDecode(serviceKey);
  const keyParam = process.env.HOSPITAL_OPEN_API_KEY_PARAM
    ?? (mode === 'odcloud' ? 'serviceKey' : 'serviceKey');

  if (!apiUrl.searchParams.has(keyParam)) {
    apiUrl.searchParams.set(keyParam, decodedKey);
  }

  if (mode === 'odcloud') {
    if (!apiUrl.searchParams.has('page')) {
      apiUrl.searchParams.set('page', '1');
    }
    if (!apiUrl.searchParams.has('perPage')) {
      apiUrl.searchParams.set('perPage', '20');
    }
    if (!apiUrl.searchParams.has('returnType')) {
      apiUrl.searchParams.set('returnType', 'JSON');
    }
    apiUrl.searchParams.set('cond[사업장명::LIKE]', name);
    apiUrl.searchParams.set('cond[도로명주소::LIKE]', region);
    return { apiUrl, mode };
  }

  if (!apiUrl.searchParams.has('pageNo')) {
    apiUrl.searchParams.set('pageNo', '1');
  }
  if (!apiUrl.searchParams.has('numOfRows')) {
    apiUrl.searchParams.set('numOfRows', isClinicsApi ? '10' : '20');
  }
  if (!isClinicsApi && !apiUrl.searchParams.has('returnType') && !apiUrl.searchParams.has('type') && !apiUrl.searchParams.has('_type')) {
    apiUrl.searchParams.set('type', 'json');
  }

  const nameParam = process.env.HOSPITAL_OPEN_API_NAME_PARAM
    ?? (isClinicsApi ? 'cond[BPLC_NM::LIKE]' : undefined);
  const regionParam = process.env.HOSPITAL_OPEN_API_REGION_PARAM
    ?? (isClinicsApi ? 'cond[ROAD_NM_ADDR::LIKE]' : undefined);

  if (nameParam) {
    apiUrl.searchParams.set(nameParam, name);
  }
  if (regionParam) {
    apiUrl.searchParams.set(regionParam, region);
  }

  return { apiUrl, mode };
};

const sanitizeUrl = (url: URL) => {
  const copied = new URL(url.toString());
  for (const key of ['serviceKey', 'ServiceKey', 'service_key', 'authKey']) {
    if (copied.searchParams.has(key)) {
      copied.searchParams.set(key, '***');
    }
  }
  return copied.toString();
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const name = (url.searchParams.get('name') ?? '').trim();
  const region = (url.searchParams.get('region') ?? '').trim();

  if (!name || !region) {
    return NextResponse.json({ error: '병원명과 지역을 모두 입력하세요.' }, { status: 400 });
  }

  const endpoint = process.env.HOSPITAL_OPEN_API_URL;
  const serviceKey = process.env.HOSPITAL_OPEN_API_SERVICE_KEY;

  if (!endpoint || !serviceKey) {
    return NextResponse.json(
      { error: '병원 공공데이터 API 환경변수가 설정되지 않았습니다.' },
      { status: 500 },
    );
  }

  const { apiUrl, mode } = buildApiUrl(endpoint, serviceKey, name, region);
  const endpointUrl = new URL(endpoint);

  if (mode === 'data-go-kr'
    && !endpointUrl.pathname.endsWith('/1741000/clinics')
    && !hasSearchParams(endpointUrl)
    && !process.env.HOSPITAL_OPEN_API_NAME_PARAM) {
    return NextResponse.json(
      {
        error: '병원 공공데이터 API 호출 정보가 부족합니다.',
        detail: 'apis.data.go.kr 방식은 실제 operation이 포함된 전체 URL과 검색 파라미터명이 필요합니다.',
        example: 'HOSPITAL_OPEN_API_URL=https://apis.data.go.kr/.../.../getList',
      },
      { status: 500 },
    );
  }

  const response = await fetch(apiUrl, { cache: 'no-store' });

  if (!response.ok) {
    const text = await response.text();
    return NextResponse.json(
      {
        error: '병원 공공데이터 조회에 실패했습니다.',
        status: response.status,
        requestedUrl: sanitizeUrl(apiUrl),
        responsePreview: text.slice(0, 300),
      },
      { status: 502 },
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const responseText = await response.text();
  const payload = contentType.includes('application/json')
    ? JSON.parse(responseText)
    : (() => {
      try {
        return JSON.parse(responseText);
      } catch {
        return { rawText: responseText };
      }
    })();

  const records = getRecords(payload);
  const fallbackRecords = records.length === 0 && typeof payload === 'object' && payload && 'rawText' in payload
    ? getRecordsFromXml(String((payload as { rawText: string }).rawText))
    : [];

  const items = [...records, ...fallbackRecords]
    .map(normalizeHospitalOpenDataItem)
    .filter((item) => item.managementNumber && item.name)
    .filter(isOpenHospital);

  return NextResponse.json({ items, requestedUrl: sanitizeUrl(apiUrl) });
}
