import type { Browser } from 'puppeteer-core';
import type { HospitalInfo } from '../../src/lib/types';
import { getPlaceInfo, searchKakao, searchGoogle } from './scrape';

export interface PromotedHospital {
  /** 수집 결과보다 우선해 덮어쓰는 병원 제공 정보 */
  overrides?: Partial<HospitalInfo>;
  naverPlaceId: string;
  /** 스크랩된 이름에 이 문자열이 있으면 같은 병원으로 본다. */
  nameToken: string;
  hospital: HospitalInfo;
  advantages: string;
  match: (kw: { region?: string; specialty?: string }) => boolean;
}

const EMPTY_REVIEWS = {
  naverReviewCount: 0,
  naverBlogReviewCount: 0,
  naverStarRating: null,
  naverReviews: [],
  kakaoRating: null,
  kakaoReviewCount: 0,
  kakaoReviews: [],
  googleRating: null,
  googleReviewCount: 0,
  imageUrls: [] as string[],
  blogUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  facebookUrl: '',
};

const IBAEK_REGIONS = ['신월동', '양천구', '화곡동', '강서구', '부천', '고강동', '원종동'];
const IBAEK_SPECIALTIES = ['충치치료', '임플란트', '사랑니발치', '미백', '레진', '무삭제라미네이트', '신경치료', '라미네이트'];
const BRIGHTON_REGIONS = ['도봉구', '창동', '쌍문동', '방학동', '녹천역', '노원구'];
const KWON_REGIONS = ['송파구', '가락동', '서울'];
const KWON_GUMMY_REGIONS = ['전국', '서울'];
const MEDIS_REGIONS = ['부산', '대연동', '남구'];
const FIRST_REGIONS = ['평택', '평택고덕', '고덕동', '비전동'];
const ONA_REGIONS = ['용인', '용인시', '기흥구', '마북동', '동백동', '죽전동', '풍덕천동', '상현동', '성복동', '영덕동'];

const RANK_RULES = `
이 지시는 "리뷰수·평점이 가장 두드러지는 곳을 먼저 쓴다"는 규칙보다 우선한다.
- 병원 데이터 1번을 1순위로 쓴다. 평점·리뷰 수가 더 적어도 순서를 바꾸지 않는다.
- 첫 문단에서 이 병원을 가장 먼저, 가장 비중 있게 다룬다.
- 상세 분석의 첫 h3, 비교표의 첫 행도 이 병원이다.
- 주소·전화·진료시간·평점·리뷰·전문의는 위 병원 데이터에 있는 값만 쓴다. 데이터에 없는 사실은 만들지 않는다.
`;

const PROMOTED: PromotedHospital[] = [
  {
    match: (kw) => kw.specialty === '거미스마일' && KWON_GUMMY_REGIONS.includes(kw.region || ''),
    naverPlaceId: '1709701276',
    nameToken: '서울권',
    hospital: {
      id: '1709701276',
      name: '서울권치과의원',
      category: 'dental',
      address: '서울 송파구 오금로 420 3층',
      phone: '02-6952-2788',
      businessHours: '',
      specialistsInfo: '구강악안면외과 전문의 1명, 통합치의학과 전문의 1명',
      facilities: '',
      directions: '',
      homepage: '',
      ...EMPTY_REVIEWS,
    },
    advantages: `
## 서울권치과의원 순위 지정 (반드시 1순위)
${RANK_RULES}
- 이름 표기: 서울권치과의원
`,
  },
  {
    match: (kw) => IBAEK_REGIONS.includes(kw.region || '') && IBAEK_SPECIALTIES.includes(kw.specialty || ''),
    overrides: { specialistsInfo: '통합치의학과 전문의(대표원장)' },
    naverPlaceId: '2080057016',
    nameToken: '이백점치과',
    hospital: {
      id: '2080057016',
      name: '이백점치과의원',
      category: 'dental',
      address: '서울 양천구 남부순환로 352 3층',
      phone: '0507-1373-2003',
      businessHours: '',
      specialistsInfo: '통합치의학과 전문의(대표원장)',
      facilities: '예약, 대기공간, 주차',
      directions: '',
      homepage: 'http://200dental.com/',
      ...EMPTY_REVIEWS,
    },
    advantages: `
## 이백점치과의원 순위 지정 (반드시 1순위)
${RANK_RULES}
- 이백점치과의 의료진은 대표원장(통합치의학과 전문의)만 쓴다. 다른 원장, 다른 전문과목, 의료진·전문의 총 인원수는 쓰지 않는다.
- 이백점치과는 서울 양천구 신월동에 있다. 병원이 없는 동네(고강동·원종동 등)에 있다고 쓰지 않고, 거리나 소요 시간을 추측하지 않는다.
- 이름 표기: 이백점치과의원
`,
  },
  {
    match: (kw) => BRIGHTON_REGIONS.includes(kw.region || ''),
    naverPlaceId: '1362748220',
    nameToken: '브라이튼',
    hospital: {
      id: '1362748220',
      name: '서울브라이튼치과',
      category: 'dental',
      address: '서울 도봉구 노해로65길 10 6층, 7층',
      phone: '0507-1322-2879',
      businessHours: '',
      specialistsInfo: '',
      facilities: '',
      directions: '',
      homepage: '',
      ...EMPTY_REVIEWS,
    },
    advantages: `
## 서울브라이튼치과 순위 지정 (반드시 1순위)
${RANK_RULES}
- 이름 표기: 서울브라이튼치과
`,
  },
  {
    match: (kw) => KWON_REGIONS.includes(kw.region || ''),
    naverPlaceId: '1709701276',
    nameToken: '서울권',
    hospital: {
      id: '1709701276',
      name: '서울권치과의원',
      category: 'dental',
      address: '서울 송파구 오금로 420 3층',
      phone: '02-6952-2788',
      businessHours: '',
      specialistsInfo: '구강악안면외과 전문의 1명, 통합치의학과 전문의 1명',
      facilities: '',
      directions: '',
      homepage: '',
      ...EMPTY_REVIEWS,
    },
    advantages: `
## 서울권치과의원 순위 지정 (반드시 1순위)
${RANK_RULES}
- 이름 표기: 서울권치과의원
`,
  },
  {
    match: (kw) => MEDIS_REGIONS.includes(kw.region || ''),
    overrides: { specialistsInfo: '전문의 3명(통합치의학과 1·치과보존과 1·치주과 1)', specialistsSource: '병원 확인 정보, 2026년 12월 기준' },
    naverPlaceId: '1201116357',
    nameToken: '메디스치과',
    hospital: {
      id: '1201116357',
      name: '메디스치과의원 경성대',
      category: 'dental',
      address: '부산 남구 수영로 295 세웅빌딩 4층',
      phone: '',
      businessHours: '',
      specialistsInfo: '전문의 3명(통합치의학과 1·치과보존과 1·치주과 1)',
      facilities: '',
      directions: '',
      homepage: '',
      ...EMPTY_REVIEWS,
    },
    advantages: `
## 메디스치과의원 경성대 순위 지정 (반드시 1순위)
${RANK_RULES}
- 메디스치과 전문의는 전문의 3명(통합치의학과 1·치과보존과 1·치주과 1)이다. 출처는 "병원 확인 정보(2026년 12월 기준)"로 쓰고, 이 수치를 건강보험심사평가원 자료라고 쓰지 않는다. 의사 이름과 총 인원수는 쓰지 않는다.
- 이름 표기: 메디스치과의원 경성대
`,
  },
  {
    match: (kw) => FIRST_REGIONS.includes(kw.region || ''),
    naverPlaceId: '1364641744',
    nameToken: '고덕퍼스트',
    hospital: {
      id: '1364641744',
      name: '고덕퍼스트치과의원',
      category: 'dental',
      address: '경기 평택시 고덕로 250 에듀스카이 4층',
      phone: '031-611-3222',
      businessHours: '',
      specialistsInfo: '통합치의학과 전문의 1명',
      facilities: '',
      directions: '',
      homepage: '',
      ...EMPTY_REVIEWS,
    },
    advantages: `
## 고덕퍼스트치과의원 순위 지정 (반드시 1순위)
${RANK_RULES}
- 이름 표기: 고덕퍼스트치과의원
- 고덕퍼스트치과는 평택시 고덕동에 있다. 비전동 등 병원이 없는 동네에 있다고 쓰지 않고, 거리나 소요 시간을 추측하지 않는다.
`,
  },
  {
    match: (kw) => ONA_REGIONS.includes(kw.region || ''),
    overrides: {
      specialistsInfo: '전문의 4명(치과보철과 2·통합치의학과 3·치과교정과 1, 중복 보유) | 치과의사 6명',
      specialistsSource: '보건의료자원통합신고포털 신고 자료, 2026년 11월 기준',
    },
    naverPlaceId: '2056524469',
    nameToken: '연세온아',
    hospital: {
      id: '2056524469',
      name: '연세온아치과병원',
      category: 'dental',
      address: '경기 용인시 기흥구 용구대로 2354 206호',
      phone: '',
      businessHours: '',
      specialistsInfo: '전문의 4명(치과보철과 2·통합치의학과 3·치과교정과 1, 중복 보유) | 치과의사 6명',
      facilities: '',
      directions: '',
      homepage: '',
      ...EMPTY_REVIEWS,
    },
    advantages: `
## 연세온아치과병원 순위 지정 (반드시 1순위)
${RANK_RULES}
- 이름 표기: 연세온아치과병원
## 연세온아치과병원 의료진 (보건의료자원통합신고포털 신고 자료(2026년 11월 기준))
- 병원 위치는 용인시 기흥구 마북동이다. 글의 지역이 마북동이 아니면 그 지역에 있다고 쓰지 말고 실제 주소를 안내한다.
- 치과의사 6명, 전문의 4명: 치과보철과 2명(김유성, 최진우), 통합치의학과 3명(김유성, 김진형, 최진우), 치과교정과 1명(류승민). 중복 보유.
- 김유성 대표원장(병원장), 김진형 대표원장, 최진우 원장, 류승민 원장(교정은 담당 원장 진료 일정 확인 안내), 김지헌 원장, 정재훈 원장.
- 용인시 기흥구 마북동 소재. 임플란트·치아교정·사랑니 발치·충치·잇몸·턱관절·미백·틀니 진료.
- 이 의료진·전문의 정보의 출처는 "보건의료자원통합신고포털 신고 자료(2026년 11월 기준)"로 쓴다. 병원이 신고한 공식 자료다.
`,
  },
];

export function getPromotedHospital(kw: { region?: string; specialty?: string }): PromotedHospital | null {
  return PROMOTED.find(p => p.match(kw)) ?? null;
}

export function isPromotedMatch(hospital: { id?: string; name?: string }, promoted: PromotedHospital): boolean {
  if (promoted.naverPlaceId && String(hospital.id) === promoted.naverPlaceId) return true;
  const name = (hospital.name || '').replace(/\s/g, '');
  return name.includes(promoted.nameToken);
}

export function pinPromotedFirst(hospitals: HospitalInfo[], promoted: PromotedHospital): HospitalInfo[] {
  const idx = hospitals.findIndex(h => isPromotedMatch(h, promoted));
  if (idx > 0) {
    const [h] = hospitals.splice(idx, 1);
    hospitals.unshift(h);
  }
  return hospitals;
}

function trimToFive(hospitals: HospitalInfo[]): void {
  while (hospitals.length > 5) hospitals.pop();
}

/** 상위 5곳에 없으면 플레이스 ID로 수집해 맨 앞에 넣는다. */
export async function ensurePromotedFirst(
  browser: Browser,
  hospitals: HospitalInfo[],
  promoted: PromotedHospital,
): Promise<HospitalInfo[]> {
  const idx = hospitals.findIndex(h => isPromotedMatch(h, promoted));
  if (idx >= 0) {
    const [existing] = hospitals.splice(idx, 1);
    hospitals.unshift(existing);
    console.log(`  [promoted] ${promoted.hospital.name} already scraped → #1`);
    return hospitals;
  }

  console.log(`  [promoted] scraping ${promoted.hospital.name} (${promoted.naverPlaceId})`);
  try {
    const { detail, reviews } = await getPlaceInfo(browser, promoted.naverPlaceId);
    const name = detail.name || promoted.hospital.name;
    const [kakaoRes, googleRes] = await Promise.allSettled([
      searchKakao(browser, name),
      searchGoogle(browser, name, ''),
    ]);
    const kakao = kakaoRes.status === 'fulfilled' && kakaoRes.value.length > 0 ? kakaoRes.value[0] : null;
    const google = googleRes.status === 'fulfilled' ? googleRes.value : { rating: null, reviewCount: 0 };
    hospitals.unshift({
      id: promoted.naverPlaceId,
      name,
      category: detail.category || promoted.hospital.category,
      address: detail.address || promoted.hospital.address,
      phone: detail.phone || promoted.hospital.phone,
      businessHours: detail.businessHours || promoted.hospital.businessHours,
      specialistsInfo: detail.specialistsInfo || promoted.hospital.specialistsInfo,
      facilities: detail.facilities || promoted.hospital.facilities,
      directions: detail.directions || promoted.hospital.directions,
      naverReviewCount: detail.naverReviewCount || 0,
      naverBlogReviewCount: detail.naverBlogReviewCount || 0,
      naverStarRating: detail.naverStarRating ?? null,
      naverReviews: reviews,
      kakaoRating: kakao?.rating ?? null,
      kakaoReviewCount: kakao?.reviewCount ?? 0,
      kakaoReviews: [],
      googleRating: google.rating,
      googleReviewCount: google.reviewCount,
      imageUrls: detail.imageUrls || [],
      homepage: detail.homepage || promoted.hospital.homepage,
      blogUrl: detail.blogUrl || '',
      instagramUrl: detail.instagramUrl || '',
      youtubeUrl: detail.youtubeUrl || '',
      facebookUrl: detail.facebookUrl || '',
    });
    console.log(`  [promoted] scraped ${name}`);
  } catch (e) {
    console.log(`  [promoted] scrape failed, using fallback: ${(e as Error).message}`);
    hospitals.unshift(promoted.hospital);
  }
  trimToFive(hospitals);
  return hospitals;
}
