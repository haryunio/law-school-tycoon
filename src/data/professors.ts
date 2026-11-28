import type { ProfGrade, Professor, RecruitTier, SubjectGroup } from '../types/game';

export const SUB_SUBJECTS_BY_GROUP: Record<SubjectGroup, { name: string; weight: number; practitionerOnly?: boolean }[]> = {
  CIVIL: [
    { name: '민법', weight: 40 },
    { name: '민사소송법', weight: 22 },
    { name: '상법', weight: 22 },
    { name: '민사재판실무(민재실)', weight: 16, practitionerOnly: true },
  ],
  CRIMINAL: [
    { name: '형법', weight: 38 },
    { name: '형사소송법', weight: 32 },
    { name: '검찰실무(검실)', weight: 18, practitionerOnly: true },
    { name: '형사재판실무(형재실)', weight: 12, practitionerOnly: true },
  ],
  PUBLIC: [
    { name: '헌법', weight: 50 },
    { name: '행정법', weight: 50 },
  ],
  ELECTIVE: [
    { name: '국제거래법', weight: 20 },
    { name: '노동법', weight: 20 },
    { name: '조세법', weight: 20 },
    { name: '지식재산권법', weight: 20 },
    { name: '환경법', weight: 10 },
    { name: '경제법', weight: 10 },
  ],
};

export interface RecruitTierConfig {
  tier: RecruitTier;
  name: string;
  cost: number; // 만원
  description: string;
  unlockRank?: number;
  unlockReputation?: number;
  gradeWeights: Record<ProfGrade, number>;
  practitionerChance: number;
}

export const RECRUIT_TIERS: RecruitTierConfig[] = [
  {
    tier: 'STANDARD',
    name: '일반 채용 공고',
    cost: 1000,
    description: 'C~A등급 위주, 학자 비율 높음 (S 3%, SSR 0%)',
    gradeWeights: { C: 38, B: 42, A: 17, S: 3, SSR: 0 },
    practitionerChance: 0.22,
  },
  {
    tier: 'SPECIAL',
    name: '특별 초빙 공고',
    cost: 4000,
    description: 'B~S등급 위주, 전관/실무가 비율 50% (S 18%, SSR 2%)',
    gradeWeights: { C: 0, B: 38, A: 42, S: 18, SSR: 2 },
    practitionerChance: 0.50,
  },
  {
    tier: 'HEADHUNT',
    name: '석좌교수 헤드헌팅',
    cost: 12000,
    description: 'A~SSR 보장, 대법관/부장판검사/빅펌 전관 75% (S 40%, SSR 12%)',
    unlockRank: 15,
    unlockReputation: 50,
    gradeWeights: { C: 0, B: 0, A: 48, S: 40, SSR: 12 },
    practitionerChance: 0.75,
  },
];

export const PRACTITIONER_TITLES: Record<ProfGrade, Record<SubjectGroup, string[]>> = {
  SSR: {
    CIVIL: ['전 대법관', '전 서울고등법원장', '전 사법연수원장'],
    CRIMINAL: ['전 대법관 (형사부)', '전 검찰총장', '전 서울중앙지검장'],
    PUBLIC: ['전 헌법재판관', '전 대법관 (행정전담)'],
    ELECTIVE: ['전 대법관 (지재/조세)', '국내 Top1 로펌 대표변호사'],
  },
  S: {
    CIVIL: ['전 고등법원 부장판사', '전 대법원 재판연구관(총괄)', '6대 빅펌 파트너 변호사'],
    CRIMINAL: ['전 특수부 부장검사', '전 서울고법 형사부장판사', '전 대검찰청 과장'],
    PUBLIC: ['전 헌법재판소 수석연구관', '전 서울행정법원 부장판사'],
    ELECTIVE: ['전 특허법원 부장판사', '빅펌 조세/지재 수석파트너'],
  },
  A: {
    CIVIL: ['전 지방법원 부장판사', '전 민사재판실무 강사', '대형로펌 시니어 변호사'],
    CRIMINAL: ['전 지검 부부장검사', '전 형사재판실무 강사', '전 형사전담 판사'],
    PUBLIC: ['전 헌재 책임연구관', '전 행정법원 판사', '전 법제처 국장'],
    ELECTIVE: ['빅펌 파트너 (조세/노동)', '전 공정위 상임위원'],
  },
  B: {
    CIVIL: ['전 재판연구원(로클럭)', '서초동 10년차 개업변호사'],
    CRIMINAL: ['전 검사 출신 변호사', '형사전문 로펌 파트너'],
    PUBLIC: ['전 국무조정실 법무관', '행정소송 전문 변호사'],
    ELECTIVE: ['사내변호사 출신 실무교수', '노무/특허 전문 변호사'],
  },
  C: {
    CIVIL: ['전 중소로펌 소속변호사'],
    CRIMINAL: ['전 군법무관 출신'],
    PUBLIC: ['전 지자체 고문변호사'],
    ELECTIVE: ['실무 겸임 변호사'],
  },
};

export const SCHOLAR_TITLES: Record<ProfGrade, string[]> = {
  SSR: ['대한민국 학술원 회원 (석좌)', '전설의 기본서 단독 저자'],
  S: ['서울대 법학박사 (유명 교과서 저자)', '하버드/예일 J.S.D. 석학'],
  A: ['명문대 법학박사 (판례평석 권위자)', '전 사법시험/변시 출제위원'],
  B: ['법학박사 (일반 학자파)', '해외 유학파 법학박사'],
  C: ['독일 유학파 소수설 연구자', '법철학 심취 학자파', '학점 폭격 학자파'],
};

/** 초기 미니 로스쿨 시작 교수진 4명 (총 20슬롯 중 민사 2, 형사 1, 공법 1) */
export function createInitialProfessors(): (Professor | null)[] {
  const slots: (Professor | null)[] = Array(20).fill(null);

  // 0..8: CIVIL
  slots[0] = {
    id: 'prof-init-1',
    name: '김성호',
    subject: 'CIVIL',
    subSubject: '민법',
    grade: 'B',
    origin: 'SCHOLAR',
    title: '법학박사 (일반 학자파)',
    almaMater: 'SKY',
    stats: { barSuitability: 68, outputPower: 50, researchScore: 72, studentLikability: 6 },
    tags: ['기본기 탄탄', 'SKY 학벌'],
    annualSalary: 7200,
    signingBonus: 0,
  };
  slots[1] = {
    id: 'prof-init-2',
    name: '박재석',
    subject: 'CIVIL',
    subSubject: '민사소송법',
    grade: 'B',
    origin: 'PRACTITIONER',
    title: '전 재판연구원(로클럭)',
    almaMater: 'SKY',
    stats: { barSuitability: 76, outputPower: 70, researchScore: 44, studentLikability: 14 },
    tags: ['판례 족집게', '기록형 지도'],
    annualSalary: 8800,
    signingBonus: 0,
  };

  // 9..13: CRIMINAL
  slots[9] = {
    id: 'prof-init-3',
    name: '이병철',
    subject: 'CRIMINAL',
    subSubject: '형법',
    grade: 'C',
    origin: 'SCHOLAR',
    title: '독일 유학파 소수설 연구자',
    almaMater: 'OVERSEAS',
    stats: { barSuitability: 42, outputPower: 35, researchScore: 78, studentLikability: -12 },
    tags: ['소수설 집착', '변시 부적합', '학점 폭격기'],
    annualSalary: 5800,
    signingBonus: 0,
  };

  // 14..17: PUBLIC
  slots[14] = {
    id: 'prof-init-4',
    name: '정혜경',
    subject: 'PUBLIC',
    subSubject: '헌법',
    grade: 'B',
    origin: 'SCHOLAR',
    title: '법학박사 (판례 연구자)',
    almaMater: 'SNU',
    stats: { barSuitability: 70, outputPower: 55, researchScore: 76, studentLikability: 8 },
    tags: ['서울대 학벌', '헌재 판례 정리'],
    annualSalary: 7600,
    signingBonus: 0,
  };

  return slots;
}
