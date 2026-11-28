import { generateKoreanName } from '../data/names';
import type {
  SpecialTrait,
  Student,
  SupernovaArchetype,
  UndergradTier,
} from '../types/game';
import { clamp, gaussianRandom } from '../utils/format';

export interface AdmissionContext {
  barPassRate: number;        // 0 ~ 100
  outputScore: number;        // 0 ~ 100
  reputation: number;         // 0 ~ 100
  tuitionPerSemester: number; // 480 ~ 1100
  rank: number;               // 1 ~ 26
  admissionWeights: {
    leet: number;
    gpa: number;
    qualitative: number;
  };
}

/** 학교 입시 매력도 Q_in ∈ [35, 100] 산출 */
export function computeAdmissionQuality(ctx: AdmissionContext): number {
  const fTuition = Math.max(0, 100 - ((ctx.tuitionPerSemester - 480) / 620) * 80);
  const rankFactor = clamp(100 - (ctx.rank - 1) * 2.6, 30, 100);
  const qIn =
    0.30 * ctx.barPassRate +
    0.25 * ctx.outputScore +
    0.20 * ctx.reputation +
    0.15 * rankFactor +
    0.10 * fTuition;
  return clamp(qIn, 35, 100);
}

/**
 * 순위 및 입시 조건 기반 신입생 평균 LEET 산출
 * - 20위권: 약 125 내외
 * - 상위 10위권: 약 135 내외
 * - 상위 3위권: 140대 다수 (평균 141~144)
 */
export function computeExpectedMeanLeet(ctx: AdmissionContext): number {
  const r = clamp(ctx.rank, 1, 26);
  let base: number;
  if (r <= 3) {
    base = 144.2 - (r - 1) * 1.4; // 1위 144.2, 2위 142.8, 3위 141.4
  } else if (r <= 10) {
    base = 139.6 - (r - 4) * 0.85; // 4위 139.6 ~ 10위 134.5
  } else {
    base = 133.4 - (r - 11) * 0.85; // 11위 133.4, 15위 130.0, 20위 125.75, 22위 124.05
  }

  // 등록금 가성비 및 LEET 반영 비중 보정 (최대 ±2.5점)
  const tuitionMod = clamp((660 - ctx.tuitionPerSemester) * 0.0045, -1.8, 1.4);
  const weightMod = (ctx.admissionWeights.leet - 40) * 0.05;
  return Math.round(clamp(base + tuitionMod + weightMod, 117, 147) * 10) / 10;
}

function pickUndergradTier(rank: number, qualWeight: number): UndergradTier {
  const topFactor = clamp((24 - rank) / 23, 0, 1);
  const qualBoost = (qualWeight - 25) / 100;
  const weights: { tier: UndergradTier; w: number }[] = [
    { tier: 'SKY_KAIST', w: Math.max(1.5, 2.5 + topFactor * 36 + qualBoost * 6) },
    { tier: 'YK', w: Math.max(4, 6 + topFactor * 28 + qualBoost * 5) },
    { tier: 'SSHY', w: 15 + topFactor * 10 },
    { tier: 'JKWS', w: Math.max(6, 22 - topFactor * 12) },
    { tier: 'LOCAL_NAT', w: Math.max(4, 26 - topFactor * 19) },
    { tier: 'SELF', w: Math.max(3, 25 - topFactor * 19) },
    { tier: 'OVERSEAS', w: Math.max(1.5, 2.5 + topFactor * 11 + qualBoost * 4) },
  ];
  const total = weights.reduce((acc, item) => acc + item.w, 0);
  let r = Math.random() * total;
  for (const item of weights) {
    r -= item.w;
    if (r <= 0) return item.tier;
  }
  return 'LOCAL_NAT';
}

function pickSpecialTrait(rank: number, qualWeight: number): SpecialTrait {
  const qualFactor = clamp(qualWeight / 30, 0.5, 1.7);
  const tierFactor = clamp((26 - rank) / 25, 0.15, 1.15);
  const r = Math.random();

  const pMed = 0.008 * tierFactor * qualFactor;
  const pCpa = 0.038 * qualFactor * (0.45 + 0.75 * tierFactor);
  const pPatent = 0.032 * qualFactor * (0.5 + 0.65 * tierFactor);
  const pDev = 0.055 * qualFactor;
  const pCorp = 0.08 * qualFactor;
  const pLaw = 0.14;

  let acc = pMed;
  if (r < acc) return 'MED_PHARM';
  acc += pCpa;
  if (r < acc) return 'CPA';
  acc += pPatent;
  if (r < acc) return 'PATENT_ATTY';
  acc += pDev;
  if (r < acc) return 'DEV_ENG';
  acc += pCorp;
  if (r < acc) return 'CORP_PUBLIC';
  acc += pLaw;
  if (r < acc) return 'LAW_MAJOR';
  return 'NONE';
}

function computeInitialTransferRisk(
  leetScore: number,
  trait: SpecialTrait,
  rank: number,
  tuition: number,
  isSupernova: boolean
): number {
  if (trait === 'CORP_PUBLIC') return Math.round(clamp(gaussianRandom(4, 3), 0, 12));
  let risk = 10;
  if (leetScore >= 131) risk += (leetScore - 127) * 2.4;
  else if (leetScore >= 125) risk += (leetScore - 123) * 1.1;

  if (rank > 12) risk += (rank - 12) * 1.6;
  else if (rank <= 5) risk -= 20;

  if (tuition > 800 && rank > 10) risk += ((tuition - 800) / 100) * 8;
  if (tuition <= 540) risk -= 10;

  if (trait === 'NONE') risk += 6;
  if (trait === 'LAW_MAJOR') risk -= 6;
  if (isSupernova && rank > 8) risk += 18;

  return Math.round(clamp(risk + gaussianRandom(0, 6), 0, 95));
}

export function generateCohortStudents(params: {
  count: number;
  cohortYear: number;
  cohortNumber: number;
  grade: 1 | 2 | 3;
  ctx: AdmissionContext;
  existingNames: Set<string>;
  guaranteeSupernova?: boolean;
}): { students: Student[]; qualityScore: number } {
  const { count, cohortYear, cohortNumber, grade, ctx, existingNames, guaranteeSupernova } = params;
  const qIn = computeAdmissionQuality(ctx);
  const meanLeet = computeExpectedMeanLeet(ctx);
  const students: Student[] = [];

  // 슈퍼노바는 하위권에서는 매우 희귀, 상위권일수록 등장 확률 증가
  const rankBoost = clamp((22 - ctx.rank) / 21, 0, 1);
  const supernovaPerStudentProb = clamp(
    0.006 + rankBoost * 0.028 + (ctx.admissionWeights.qualitative / 100) * 0.018,
    0.006,
    0.05
  );

  let hasSupernova = false;

  for (let i = 0; i < count; i++) {
    const name = generateKoreanName(existingNames);
    let isSupernova = Math.random() < supernovaPerStudentProb;
    if (guaranteeSupernova && !hasSupernova && i === count - 1) {
      isSupernova = true;
    }

    let supernova: SupernovaArchetype | undefined;
    let trait = pickSpecialTrait(ctx.rank, ctx.admissionWeights.qualitative);
    let undergrad = pickUndergradTier(ctx.rank, ctx.admissionWeights.qualitative);

    let leetScore = clamp(gaussianRandom(meanLeet, 3.6), 108, 155);
    const meanGpa = 3.68 + (26 - ctx.rank) * 0.016 + (ctx.admissionWeights.gpa - 30) * 0.003;
    let undergradGpa = clamp(gaussianRandom(meanGpa, 0.2), 3.1, 4.5);

    if (isSupernova) {
      hasSupernova = true;
      const archetypes: SupernovaArchetype[] = [
        'DAEBUP_CLERK',
        'BIGLAW_CPA',
        'BAR_TOP_SCORER',
        'EX_SASI',
      ];
      supernova = archetypes[Math.floor(Math.random() * archetypes.length)];
      leetScore = clamp(meanLeet + 7 + Math.random() * 5.5, 131, 155);
      undergradGpa = clamp(Math.max(undergradGpa + 0.22, gaussianRandom(4.18, 0.12)), 3.9, 4.5);
      if (supernova === 'BIGLAW_CPA') trait = 'CPA';
      if (supernova === 'EX_SASI') trait = 'LAW_MAJOR';
      if (Math.random() < 0.7) {
        undergrad = Math.random() < 0.5 ? 'SKY_KAIST' : 'YK';
      }
    }

    leetScore = Math.round(leetScore * 10) / 10;
    undergradGpa = Math.round(undergradGpa * 100) / 100;

    // 초기 법학 실력 S_{i,0}
    let studyPower =
      trait === 'LAW_MAJOR'
        ? 40 + Math.random() * 10
        : 18 + 0.14 * (leetScore - 105) + gaussianRandom(0, 3.8);

    if (supernova === 'EX_SASI') studyPower = Math.max(studyPower, 55 + Math.random() * 6);
    else if (supernova) studyPower += 7;

    // 1년차 2월 개강 시점 기준: 1기(3학년)는 3학년을 막 시작하므로 11개월 추가 학습 후 내년 1월 첫 변시 응시
    const pot = 0.75 + 0.004 * (leetScore - 100) + 0.08 * (undergradGpa - 3.5);
    if (grade === 2) {
      studyPower += (16 + Math.random() * 6) * pot;
    } else if (grade === 3) {
      studyPower += (33 + Math.random() * 9) * pot;
    }
    studyPower = clamp(Math.round(studyPower * 10) / 10, 12, 108);

    const baseStress =
      grade === 3
        ? clamp(Math.round(gaussianRandom(48, 13)), 20, 82)
        : grade === 2
        ? clamp(Math.round(gaussianRandom(38, 12)), 15, 76)
        : clamp(Math.round(gaussianRandom(28, 11)), 10, 68);

    const stress =
      trait === 'CORP_PUBLIC' ? Math.max(10, Math.round(baseStress * 0.8)) : baseStress;

    const transferRisk =
      grade === 1
        ? computeInitialTransferRisk(leetScore, trait, ctx.rank, ctx.tuitionPerSemester, isSupernova)
        : Math.max(
            0,
            Math.round(
              computeInitialTransferRisk(
                leetScore,
                trait,
                ctx.rank,
                ctx.tuitionPerSemester,
                isSupernova
              ) * 0.2
            )
          );

    // 3학년 모의고사는 1년차 6월, 8월, 10월에 순차 공개
    const mockScores: Student['mockScores'] = {};

    students.push({
      id: `stu-${cohortYear}-${cohortNumber}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      cohortYear,
      cohortNumber,
      grade,
      barAttempts: 0,
      undergrad,
      undergradGpa,
      leetScore,
      trait,
      supernova,
      studyPower,
      lawGpa: 3.3,
      classRankPct: 50,
      mockScores,
      stress,
      transferRisk,
      hasSpecialScholarship: false,
      hasDeanRecommendation: false,
      counseledThisSemester: false,
      avatarSeed: Math.floor(Math.random() * 100000),
    });
  }

  assignCohortLawGpa(students);

  return { students, qualityScore: Math.round(qIn * 10) / 10 };
}

/** 같은 학년(기수) 내 상대평가 로스쿨 내신 산출 */
export function assignCohortLawGpa(cohortStudents: Student[], blendWithExisting = false): void {
  if (cohortStudents.length === 0) return;

  const scored = cohortStudents.map((s) => ({
    student: s,
    examPerf: s.studyPower + gaussianRandom(0, 3.5) + (s.hasSpecialScholarship ? 2.5 : 0),
  }));

  scored.sort((a, b) => b.examPerf - a.examPerf);
  const total = scored.length;

  scored.forEach((item, idx) => {
    const pct = Math.max(1, Math.round(((idx + 1) / total) * 100));
    const ratio = (idx + 1) / total;

    let semGpa: number;
    if (ratio <= 0.15) {
      semGpa = 4.3 - (ratio / 0.15) * 0.2;
    } else if (ratio <= 0.4) {
      semGpa = 4.05 - ((ratio - 0.15) / 0.25) * 0.35;
    } else if (ratio <= 0.85) {
      semGpa = 3.65 - ((ratio - 0.4) / 0.45) * 0.65;
    } else {
      semGpa = 2.95 - ((ratio - 0.85) / 0.15) * 0.85;
    }

    const updatedGpa = blendWithExisting ? item.student.lawGpa * 0.6 + semGpa * 0.4 : semGpa;

    item.student.lawGpa = Math.round(clamp(updatedGpa, 1.8, 4.3) * 100) / 100;
    item.student.classRankPct = pct;
  });
}

/** 게임 시작 시 1~3학년 총 120명 (기수별 40명) 초기 생성 */
export function createInitialStudents(quota: number, ctx: AdmissionContext): Student[] {
  const existingNames = new Set<string>();

  const grade3 = generateCohortStudents({
    count: quota,
    cohortYear: 2023,
    cohortNumber: 1,
    grade: 3,
    ctx,
    existingNames,
    guaranteeSupernova: false,
  }).students;

  const grade2 = generateCohortStudents({
    count: quota,
    cohortYear: 2024,
    cohortNumber: 2,
    grade: 2,
    ctx,
    existingNames,
    guaranteeSupernova: false,
  }).students;

  const grade1 = generateCohortStudents({
    count: quota,
    cohortYear: 2025,
    cohortNumber: 3,
    grade: 1,
    ctx,
    existingNames,
    guaranteeSupernova: true,
  }).students;

  return [...grade3, ...grade2, ...grade1];
}
