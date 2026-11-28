import { FACILITY_SPECS, calculateFacilitySynergies } from '../data/facilities';
import { computeSchoolTotalScore } from '../data/rivals';
import {
  SUBJECT_SLOT_OFFSETS,
  type AlumniRecord,
  type EvaluationModalData,
  type OutputCareer,
  type PendingBarCandidate,
  type PlacedFacility,
  type PolicySettings,
  type Professor,
  type RivalSchool,
  type Student,
  type TempModifiers,
} from '../types/game';
import { clamp, gaussianRandom } from '../utils/format';

export interface CampusBonuses {
  studentCapacity: number;
  lectureCapacity: number;
  studyBonus: number;
  outputBonus: number;
  stressRelief: number;
  cbtBonus: number;
  infraScore: number;
  satisfactionBonus: number;
  monthlyMaintenance: number;
  monthlyRevenue: number;
  synergyCount: number;
  noisePenaltyCount: number;
}

export function calculateCampusBonuses(facilities: PlacedFacility[]): CampusBonuses {
  const result: CampusBonuses = {
    studentCapacity: 60,
    lectureCapacity: 60,
    studyBonus: 0,
    outputBonus: 0,
    stressRelief: 0,
    cbtBonus: 0,
    infraScore: 0,
    satisfactionBonus: 0,
    monthlyMaintenance: 0,
    monthlyRevenue: 0,
    synergyCount: 0,
    noisePenaltyCount: 0,
  };

  for (const fac of facilities) {
    const spec = FACILITY_SPECS[fac.type];
    const lvlMult = 1 + (fac.level - 1) * 0.35;
    result.monthlyMaintenance += Math.round(spec.monthlyMaintenance * (1 + (fac.level - 1) * 0.25));
    result.monthlyRevenue += Math.round((spec.effects.monthlyRevenue ?? 0) * lvlMult);
    result.studentCapacity += Math.round((spec.effects.studentCapacity ?? 0) * lvlMult);
    result.lectureCapacity += Math.round((spec.effects.lectureCapacity ?? 0) * lvlMult);
    result.studyBonus += (spec.effects.studyBonus ?? 0) * lvlMult;
    result.outputBonus += (spec.effects.outputBonus ?? 0) * lvlMult;
    result.stressRelief += (spec.effects.stressRelief ?? 0) * lvlMult;
    result.cbtBonus += (spec.effects.cbtBonus ?? 0) * lvlMult;
    result.infraScore += (spec.effects.infraScore ?? 0) * lvlMult;
    result.satisfactionBonus += (spec.effects.satisfaction ?? 0) * lvlMult;
  }

  // 인접 배치 시너지 & 소음 민원 반영
  const synergies = calculateFacilitySynergies(facilities);
  for (const syn of synergies) {
    if (syn.positive) result.synergyCount++;
    else result.noisePenaltyCount++;
    result.studyBonus += syn.bonusStudy ?? 0;
    result.outputBonus += syn.bonusOutput ?? 0;
  }

  return result;
}

export interface FacultySummary {
  totalHired: number;
  countsByGroup: Record<'CIVIL' | 'CRIMINAL' | 'PUBLIC' | 'ELECTIVE', number>;
  missingCoreSubjects: ('CIVIL' | 'CRIMINAL' | 'PUBLIC')[];
  avgBarSuitability: number;
  avgOutputPower: number;
  avgResearchScore: number;
  avgLikability: number;
  hasMinJaeSil: boolean;
  hasGeomSil: boolean;
  badScholarCount: number;
  monthlyPayroll: number;
  annualPayroll: number;
  teachIndex: number;
}

export function calculateFacultySummary(professors: (Professor | null)[]): FacultySummary {
  const hired = professors.filter((p): p is Professor => p !== null);
  const countsByGroup = { CIVIL: 0, CRIMINAL: 0, PUBLIC: 0, ELECTIVE: 0 };

  for (const p of hired) {
    countsByGroup[p.subject]++;
  }

  const missingCoreSubjects: ('CIVIL' | 'CRIMINAL' | 'PUBLIC')[] = [];
  if (countsByGroup.CIVIL === 0) missingCoreSubjects.push('CIVIL');
  if (countsByGroup.CRIMINAL === 0) missingCoreSubjects.push('CRIMINAL');
  if (countsByGroup.PUBLIC === 0) missingCoreSubjects.push('PUBLIC');

  const n = hired.length || 1;
  const avgBarSuitability = hired.reduce((a, p) => a + p.stats.barSuitability, 0) / n;
  const avgOutputPower = hired.reduce((a, p) => a + p.stats.outputPower, 0) / n;
  const avgResearchScore = hired.reduce((a, p) => a + p.stats.researchScore, 0) / n;
  const avgLikability = hired.reduce((a, p) => a + p.stats.studentLikability, 0) / n;
  const hasMinJaeSil = hired.some((p) => p.subSubject.includes('민재실'));
  const hasGeomSil = hired.some((p) => p.subSubject.includes('검실') || p.subSubject.includes('형재실'));
  const badScholarCount = hired.filter((p) => p.tags.includes('변시 부적합')).length;
  const annualPayroll = hired.reduce((a, p) => a + p.annualSalary, 0);
  const monthlyPayroll = Math.round(annualPayroll / 12);

  const coverageFactor = clamp(0.55 + hired.length * 0.032, 0.45, 1.18);
  const missingPenalty = missingCoreSubjects.length * 0.28;
  const teachIndex = clamp(avgBarSuitability * coverageFactor * (1 - missingPenalty), 15, 110);

  return {
    totalHired: hired.length,
    countsByGroup,
    missingCoreSubjects,
    avgBarSuitability: Math.round(avgBarSuitability),
    avgOutputPower: Math.round(avgOutputPower),
    avgResearchScore: Math.round(avgResearchScore),
    avgLikability: Math.round(avgLikability),
    hasMinJaeSil,
    hasGeomSil,
    badScholarCount,
    monthlyPayroll,
    annualPayroll,
    teachIndex,
  };
}

export function getPolicyMonthlyCost(policies: PolicySettings): number {
  let cost = 0;
  if (policies.privateLectureSupport) cost += 450;
  if (policies.eliteTrackActive) cost += 350;
  if (policies.professorMentoring) cost += 200;
  return cost;
}

/** 월간 개별 학생 성장 및 스트레스, 반수 위험도 업데이트 */
export function simulateMonthlyStudentTick(
  students: Student[],
  faculty: FacultySummary,
  campus: CampusBonuses,
  policies: PolicySettings,
  rank: number,
  tuition: number,
  tempModifiers?: TempModifiers
): Student[] {
  const lawMajorCounts: Record<string, number> = { '1': 0, '2': 0, '3': 0 };
  for (const s of students) {
    if (s.trait === 'LAW_MAJOR' && s.grade !== 'NSU') {
      lawMajorCounts[String(s.grade)]++;
    }
  }

  const activeCount = students.filter((s) => s.grade !== 'NSU').length;
  const overcrowdingPenalty =
    activeCount > campus.studentCapacity
      ? clamp((activeCount - campus.studentCapacity) * 0.45, 0, 20)
      : 0;

  const facTeach = faculty.teachIndex / 35;
  const campStudy = clamp(1.0 + campus.studyBonus * 0.11 - overcrowdingPenalty * 0.05, 0.65, 3.8);
  let polBonus = 1.25;
  if (policies.deanPatrol) polBonus += 0.28;
  if (policies.privateLectureSupport) polBonus += 0.35 + faculty.badScholarCount * 0.1;
  if (policies.eliteTrackActive) polBonus += 0.12;
  if (tempModifiers && tempModifiers.studyBoostMonths > 0) {
    polBonus += tempModifiers.studyBoostAmount;
  }

  const baseMonthlyGrowth = Math.max(0.6, 0.45 * facTeach + 0.30 * campStudy + 0.25 * polBonus);

  return students.map((s) => {
    const pot = 0.75 + 0.004 * (s.leetScore - 100) + 0.08 * (s.undergradGpa - 3.5);
    const mStress = s.stress <= 60 ? 1.0 : s.stress <= 85 ? 0.85 : 0.6;
    const peerBonus =
      s.grade !== 'NSU' && lawMajorCounts[String(s.grade)] > 0
        ? 1 + Math.min(0.09, lawMajorCounts[String(s.grade)] * 0.03)
        : 1;
    const scholarMult = s.hasSpecialScholarship ? 1.15 : 1.0;
    const supernovaMult = s.supernova ? 1.1 : 1.0;
    const nsuFactor = s.grade === 'NSU' ? 0.65 : 1.0;
    const eliteTrackMult = policies.eliteTrackActive && s.classRankPct <= 15 ? 1.08 : 1.0;

    // 상위 실력 구간 체감 성장(diminishing returns) 적용 -> 3~4년 차 100% 전원 합격 방지
    const diminishing =
      s.studyPower <= 66
        ? 1.0
        : s.studyPower <= 82
        ? clamp(1 - (s.studyPower - 66) * 0.032, 0.48, 1)
        : clamp(0.48 - (s.studyPower - 82) * 0.024, 0.14, 0.48);

    const deltaS =
      baseMonthlyGrowth *
      pot *
      mStress *
      peerBonus *
      scholarMult *
      supernovaMult *
      nsuFactor *
      eliteTrackMult *
      diminishing *
      (0.92 + Math.random() * 0.16);

    const nextStudyPower = clamp(Math.round((s.studyPower + deltaS) * 10) / 10, 10, 102);

    let stressDelta = s.grade === 3 ? 3.2 : s.grade === 'NSU' ? 3.8 : s.grade === 2 ? 1.8 : 1.2;
    stressDelta += faculty.badScholarCount * 1.1;
    if (policies.deanPatrol) stressDelta += 1.4;
    if (policies.antiTransferLevel === 1) stressDelta += 0.9;
    if (policies.antiTransferLevel === 2) stressDelta += 2.0;
    if (overcrowdingPenalty > 4) stressDelta += 1.5;

    stressDelta -= campus.stressRelief * 0.16;
    if (policies.professorMentoring) stressDelta -= 2.4;
    if (s.trait === 'CORP_PUBLIC') stressDelta *= 0.8;

    const nextStress = clamp(Math.round(s.stress + stressDelta + gaussianRandom(0, 1.8)), 5, 100);

    let nextTransferRisk = s.transferRisk;
    if (s.grade === 1 && s.trait !== 'CORP_PUBLIC') {
      let trDelta = 0;
      if (nextStress > 70) trDelta += 2.5;
      if (rank > 14 && s.leetScore >= 130) trDelta += 2.0;
      if (tuition > 820 && rank > 10) trDelta += 1.5;
      if (rank <= 6) trDelta -= 3.5;
      if (policies.antiTransferLevel === 1) trDelta -= 2.2;
      if (policies.antiTransferLevel === 2) trDelta -= 4.5;
      if (s.hasSpecialScholarship) nextTransferRisk = Math.min(nextTransferRisk, 4);
      else nextTransferRisk = clamp(Math.round(s.transferRisk + trDelta), 0, 98);
    } else if (s.grade !== 1) {
      nextTransferRisk = Math.max(0, Math.round(s.transferRisk * 0.7));
    }

    return {
      ...s,
      studyPower: nextStudyPower,
      stress: nextStress,
      transferRisk: nextTransferRisk,
    };
  });
}

/** 6, 8, 10모 모의고사 점수 산출 (만점 1660) */
export function computeMockExamScore(
  student: Student,
  campus: CampusBonuses,
  faculty: FacultySummary,
  stage: 'june' | 'august' | 'october'
): number {
  const cbtTraitBonus = student.trait === 'DEV_ENG' ? 22 : 0;
  const cbtFacilityPts = Math.min(36, campus.cbtBonus * 3.8);
  const stageAdjustment = stage === 'june' ? -24 : stage === 'august' ? -8 : 8;
  const missingPenalty = faculty.missingCoreSubjects.length * 55;
  const raw =
    556 +
    5.1 * student.studyPower +
    cbtFacilityPts +
    cbtTraitBonus +
    stageAdjustment -
    missingPenalty +
    gaussianRandom(0, 32);

  return clamp(Math.round(raw), 520, 1320);
}

/** 10월 졸시 커트라인 예상 탈락자 ID 집합 계산 */
export function getGradExamHoldIds(
  students: Student[],
  cutPolicy: PolicySettings['gradExamCut']
): Set<string> {
  const grade3 = students.filter((s) => s.grade === 3);
  if (grade3.length === 0) return new Set();

  const passRatio = cutPolicy === 'LENIENT' ? 0.95 : cutPolicy === 'STANDARD' ? 0.85 : 0.70;
  const sorted = [...grade3].sort(
    (a, b) => (b.mockScores.october ?? b.studyPower * 10) - (a.mockScores.october ?? a.studyPower * 10)
  );
  const cutoffIdx = Math.ceil(sorted.length * passRatio);

  const holdSet = new Set<string>();
  sorted.forEach((s, idx) => {
    if (s.gradExamOverride === 'PASS') return;
    if (s.gradExamOverride === 'HOLD') {
      holdSet.add(s.id);
      return;
    }
    if (idx >= cutoffIdx) {
      holdSet.add(s.id);
    }
  });
  return holdSet;
}

/**
 * 1월 변호사시험 응시 및 점수 연산
 * - 모의고사 고득점자라도 실전 변시에서는 큰 시험 당일 편차와 과락/논점 일탈 변수가 작용
 * - 최상위권(서울대급 풀업)에서도 평균 85~90%대 합격률로 수렴하여 전원합격(100%) 남발 방지
 */
export function administerBarExam(
  students: Student[],
  campus: CampusBonuses,
  faculty: FacultySummary,
  extraCbtBonus = 0
): { candidates: PendingBarCandidate[]; cutoff: number } {
  const cutoff = Math.round(clamp(gaussianRandom(924, 11), 902, 948));
  const missingPenalty = faculty.missingCoreSubjects.length * 60;
  const cbtFacilityPts = Math.min(42, (campus.cbtBonus + extraCbtBonus) * 3.8);

  const examinees = students.filter(
    (s) => (s.grade === 3 && !s.heldBackForGradExam) || s.grade === 'NSU'
  );

  const candidates: PendingBarCandidate[] = examinees.map((s) => {
    const cbtTraitBonus = s.trait === 'DEV_ENG' ? 22 : 0;
    const supernovaBonus = s.supernova === 'BAR_TOP_SCORER' ? 36 : s.supernova ? 16 : 0;

    let score =
      558 +
      5.15 * s.studyPower +
      cbtFacilityPts +
      cbtTraitBonus +
      supernovaBonus -
      missingPenalty +
      gaussianRandom(0, 58);

    // 실전 과락/논점 일탈/시험 당일 멘탈 난조 변수 (고득점 모의고사 학생도 일정 확률로 낙방)
    const examDaySlipProb = clamp(
      0.07 +
        (s.stress >= 75 ? 0.035 : 0) +
        (s.grade === 'NSU' ? 0.045 : 0) -
        (s.supernova ? 0.03 : 0),
      0.04,
      0.16
    );
    const sufferedSubjectFail = Math.random() < examDaySlipProb;
    if (sufferedSubjectFail) {
      score -= 120 + Math.random() * 75;
    }

    const finalScore = clamp(Math.round(score), 520, 1380);
    // 과락 발생 시 총점이 높아도 불합격 처리될 수 있음
    const passed = !sufferedSubjectFail && finalScore >= cutoff;

    return {
      student: { ...s, barAttempts: s.barAttempts + 1 },
      barScore: finalScore,
      passed,
      isFirstAttempt: s.grade === 3,
    };
  });

  return { candidates, cutoff };
}

const BIGLAW_FIRMS = [
  '김앤장 법률사무소',
  '법무법인 광장',
  '법무법인 태평양',
  '법무법인 세종',
  '법무법인 율촌',
  '법무법인 화우',
];

const PROSECUTION_OFFICES = [
  '서울중앙지방검찰청',
  '서울남부지방검찰청',
  '수원지방검찰청',
  '인천지방검찰청',
  '부산지방검찰청',
  '대전지방검찰청',
];

const CLERK_COURTS = [
  '서울고등법원 재판연구원',
  '서울중앙지방법원 재판연구원',
  '수원고등법원 재판연구원',
  '특허법원 재판연구원',
  '부산고등법원 재판연구원',
];

/**
 * 4월 합격자 검클빅 아웃풋 배정 (현실적 순위별 난이도 곡선)
 * - 초기 20위권 (40명 중 약 22명 합격): 검사 1~2명, 로클럭 3~4명, 빅펌/대법클 0명
 * - 전국 10위권 진입: 빅펌 및 대법클 1명씩 나올까 말까 한 수준
 * - 전국 5위권 진입: 빅펌 합격자 약 20%, 대법클은 3~4년에 1명 수준의 극악 희소성 유지
 */
export function assignGraduateCareers(
  passedCandidates: PendingBarCandidate[],
  gradYear: number,
  faculty: FacultySummary,
  campus: CampusBonuses,
  policies: PolicySettings,
  hallOfFameCount: number,
  rank: number,
  extraBigLawBonus = 0,
  extraProsecutorBonus = 0
): {
  outputs: Record<OutputCareer, number>;
  newHallOfFame: AlumniRecord[];
  topScorer?: { name: string; score: number; organization: string };
} {
  const outputs: Record<OutputCareer, number> = {
    DAEBUP_CLERK: 0,
    CLERK: 0,
    PROSECUTOR: 0,
    BIG_LAW: 0,
    PUBLIC_CONST: 0,
    GENERAL_LAW: 0,
  };
  const newHallOfFame: AlumniRecord[] = [];
  let topScorer: { name: string; score: number; organization: string } | undefined;

  const sorted = [...passedCandidates].sort((a, b) => b.barScore - a.barScore);
  const passedCount = sorted.length;
  const alumniBonus = Math.min(0.05, hallOfFameCount * 0.0025);
  const pracBonus = (faculty.avgOutputPower / 100) * 0.08 + (campus.outputBonus / 100) * 0.5;
  const eliteBonus = policies.eliteTrackActive ? 0.05 : 0;

  // 순위별 연간 배출 상한선 (현실적 분포 유지)
  const maxDaebup = rank > 11 ? 0 : rank <= 2 && passedCount >= 80 ? 2 : 1;
  const maxBigLaw =
    rank > 12
      ? 0
      : rank > 5
      ? Math.max(1, Math.round(passedCount * 0.05))
      : Math.max(2, Math.round(passedCount * 0.24));
  const maxProsecutor = Math.max(2, Math.round(passedCount * (rank <= 10 ? 0.12 : 0.09)));
  const maxClerk = Math.max(4, Math.round(passedCount * (rank <= 10 ? 0.20 : 0.18)));

  for (let i = 0; i < sorted.length; i++) {
    const cand = sorted[i];
    const s = cand.student;
    const recBonus = s.hasDeanRecommendation ? 0.08 : 0;
    const scholarFocus = s.hasSpecialScholarship ? 0.03 : 0;
    const schoolPrestigeBonus =
      s.undergrad === 'SKY_KAIST'
        ? 0.06
        : s.undergrad === 'YK'
        ? 0.04
        : s.undergrad === 'OVERSEAS'
        ? 0.03
        : 0;

    let career: OutputCareer = 'GENERAL_LAW';
    let org = '중견로펌 / 사내변호사';

    // 1. 대법클 (3~4년에 1명 나올까 말까 한 극악 희소성, 전국 10위권 이내 최상위 1~2명만 기회)
    let daebupChance = 0;
    if (outputs.DAEBUP_CLERK < maxDaebup && i < 2 && s.classRankPct <= 5 && cand.barScore >= 1000) {
      const rankBase = rank <= 3 ? 0.16 : rank <= 5 ? 0.11 : rank <= 10 ? 0.06 : 0.02;
      daebupChance =
        rankBase +
        (faculty.hasMinJaeSil ? 0.04 : 0) +
        (s.supernova === 'DAEBUP_CLERK' ? 0.14 : 0) +
        recBonus * 0.4 +
        alumniBonus * 0.5;
    }

    // 2. 6대 빅펌 (20위권 0명 -> 10위권 1명 내외 -> 5위권 약 20%)
    let bigLawChance = 0;
    if (outputs.BIG_LAW < maxBigLaw) {
      const traitBoost =
        s.trait === 'CPA'
          ? 0.14
          : s.trait === 'MED_PHARM'
          ? 0.14
          : s.trait === 'PATENT_ATTY'
          ? 0.11
          : s.trait === 'DEV_ENG'
          ? 0.07
          : 0;

      if (rank <= 5) {
        if (s.classRankPct <= 35 || traitBoost > 0 || s.supernova === 'BIGLAW_CPA') {
          bigLawChance =
            0.16 +
            traitBoost +
            schoolPrestigeBonus +
            pracBonus +
            recBonus +
            scholarFocus +
            alumniBonus +
            eliteBonus +
            extraBigLawBonus +
            (s.supernova === 'BIGLAW_CPA' ? 0.35 : 0);
        } else {
          bigLawChance = 0.05 + extraBigLawBonus * 0.5;
        }
      } else if (rank <= 10) {
        if (s.classRankPct <= 15 || traitBoost > 0 || s.supernova === 'BIGLAW_CPA') {
          bigLawChance =
            0.05 +
            traitBoost * 0.65 +
            schoolPrestigeBonus * 0.6 +
            pracBonus * 0.5 +
            recBonus * 0.6 +
            extraBigLawBonus * 0.7 +
            (s.supernova === 'BIGLAW_CPA' ? 0.25 : 0);
        }
      } else if (rank <= 12) {
        if (s.classRankPct <= 8 && (traitBoost > 0 || s.supernova === 'BIGLAW_CPA')) {
          bigLawChance = 0.06 + traitBoost * 0.4 + recBonus * 0.5 + extraBigLawBonus * 0.4;
        }
      }
    }

    // 3. 일반 로클럭 (초기 22명 중 3~4명 수준)
    let clerkChance = 0;
    if (outputs.CLERK < maxClerk && (s.classRankPct <= 40 || s.lawGpa >= 3.55)) {
      clerkChance =
        0.22 +
        (faculty.hasMinJaeSil ? 0.08 : 0) +
        (s.trait === 'PATENT_ATTY' ? 0.06 : 0) +
        pracBonus * 0.4 +
        recBonus +
        eliteBonus;
    }

    // 4. 신규 검사 (초기 22명 중 1~2명 수준)
    let prosChance = 0;
    if (outputs.PROSECUTOR < maxProsecutor && (s.classRankPct <= 40 || s.lawGpa >= 3.5)) {
      prosChance =
        0.10 +
        (faculty.hasGeomSil ? 0.09 : 0) +
        pracBonus * 0.3 +
        recBonus +
        eliteBonus +
        extraProsecutorBonus;
    }

    // 5. 헌재/공직
    const publicChance =
      s.trait === 'CORP_PUBLIC' ? 0.2 : s.classRankPct <= 35 ? 0.07 + pracBonus * 0.2 : 0.02;

    if (daebupChance > 0 && Math.random() < clamp(daebupChance, 0, 0.35)) {
      career = 'DAEBUP_CLERK';
      org = '대법원 재판연구원';
    } else if (bigLawChance > 0 && Math.random() < clamp(bigLawChance, 0, 0.72)) {
      career = 'BIG_LAW';
      const firmIdx =
        rank <= 5 && (s.supernova || s.classRankPct <= 10)
          ? Math.floor(Math.random() * 2)
          : Math.floor(Math.random() * BIGLAW_FIRMS.length);
      org = BIGLAW_FIRMS[firmIdx];
    } else if (prosChance > 0 && Math.random() < clamp(prosChance, 0, 0.45)) {
      career = 'PROSECUTOR';
      org = PROSECUTION_OFFICES[Math.floor(Math.random() * PROSECUTION_OFFICES.length)];
    } else if (clerkChance > 0 && Math.random() < clamp(clerkChance, 0, 0.55)) {
      career = 'CLERK';
      org =
        s.trait === 'PATENT_ATTY'
          ? '특허법원 재판연구원'
          : CLERK_COURTS[Math.floor(Math.random() * CLERK_COURTS.length)];
    } else if (Math.random() < clamp(publicChance, 0, 0.4)) {
      career = 'PUBLIC_CONST';
      org = Math.random() < 0.4 ? '헌법재판소 헌법연구관' : '법무부/공정위 5급 사무관';
    }

    outputs[career]++;

    if (!topScorer || cand.barScore > topScorer.score) {
      topScorer = { name: s.name, score: cand.barScore, organization: org };
    }

    if (
      career === 'DAEBUP_CLERK' ||
      career === 'CLERK' ||
      career === 'PROSECUTOR' ||
      career === 'BIG_LAW' ||
      cand.barScore >= 1090
    ) {
      newHallOfFame.push({
        id: `alum-${gradYear}-${s.id}`,
        name: s.name,
        cohortNumber: s.cohortNumber,
        gradYear,
        undergrad: s.undergrad,
        trait: s.trait,
        supernova: s.supernova,
        finalLawGpa: s.lawGpa,
        barExamScore: cand.barScore,
        career,
        organization: org,
        totalDonated: 0,
      });
    }
  }

  return { outputs, newHallOfFame, topScorer };
}

/** 5월 법전협 정기평가 (100점 만점, S~D등급 및 정원 증감) */
export function evaluateLawSchool(params: {
  year: number;
  calendarYear: number;
  barPassRate: number;
  cohortPassRate: number;
  outputScore: number;
  faculty: FacultySummary;
  campus: CampusBonuses;
  satisfaction: number;
  tuition: number;
  quota: number;
  previousRank: number;
  rivals: RivalSchool[];
  schoolName: string;
  reputation: number;
  evalPenalty?: number;
}): { modal: EvaluationModalData; updatedRivals: RivalSchool[]; newRank: number } {
  const {
    year,
    calendarYear,
    barPassRate,
    cohortPassRate,
    outputScore,
    faculty,
    campus,
    satisfaction,
    tuition,
    quota,
    previousRank,
    rivals,
    schoolName,
    reputation,
    evalPenalty = 0,
  } = params;

  // 1. 변시 성과 (35점: 응시자 합격률 20 + 정원 대비 합격률 15)
  const barScorePart = clamp((barPassRate / 85) * 20, 0, 20);
  const cohortScorePart = clamp((cohortPassRate / 82) * 15, 0, 15);
  const barPerformance = Math.round((barScorePart + cohortScorePart) * 10) / 10;

  // 2. 아웃풋 명성 (25점)
  const outputPrestige = Math.round(clamp((outputScore / 92) * 25, 0, 25) * 10) / 10;

  // 3. 교육 인프라 & 교수진 (20점)
  const targetFaculty = Math.max(10, Math.ceil(quota / 4.5));
  const facultyCoverage = clamp((faculty.totalHired / targetFaculty) * 10, 0, 10);
  const infraPart = clamp((campus.infraScore / 45) * 10, 0, 10);
  const infraFaculty = Math.round(clamp(facultyCoverage + infraPart, 0, 20) * 10) / 10;

  // 4. 연구 실적 / 장학 및 복지 (20점)
  const researchPart = clamp((faculty.avgResearchScore / 92) * 10, 0, 10);
  const tuitionWelfare = clamp(((1100 - tuition) / 620) * 4, 0, 4);
  const satPart = clamp((satisfaction / 100) * 6, 0, 6);
  const researchWelfare = Math.round(clamp(researchPart + tuitionWelfare + satPart, 0, 20) * 10) / 10;

  const totalScore = Math.round(
    clamp(barPerformance + outputPrestige + infraFaculty + researchWelfare - evalPenalty, 0, 100)
  );

  let grade: EvaluationModalData['grade'];
  let quotaDelta = 0;
  let govGrant = 0;
  let comment = '';

  if (totalScore >= 88) {
    grade = 'S';
    quotaDelta = 7 + Math.floor(Math.random() * 4); // +7 ~ +10
    govGrant = 15000;
    comment = '압도적 변시 성과와 최상위 법조 아웃풋으로 법전협 S등급 인증 및 대규모 정원 증원이 확정되었습니다.';
  } else if (totalScore >= 76) {
    grade = 'A';
    quotaDelta = 3 + Math.floor(Math.random() * 3); // +3 ~ +5
    govGrant = 8000;
    comment = '우수 로스쿨 인증을 획득했습니다. 안정적인 변시 성과와 교육 인프라로 정원 증원이 승인되었습니다.';
  } else if (totalScore >= 60) {
    grade = 'B';
    quotaDelta = 0;
    govGrant = 4000;
    comment = '무난한 운영 성과로 B등급을 받았습니다. 교수진 충원과 시설 확충으로 A등급 도약을 노려보세요.';
  } else if (totalScore >= 46) {
    grade = 'C';
    quotaDelta = 0;
    govGrant = 1500;
    comment = '법전협 시정명령 경고입니다. 변시 합격률 제고와 실무, 연구 교원 확보가 시급합니다.';
  } else {
    grade = 'D';
    quotaDelta = -(3 + Math.floor(Math.random() * 3));
    govGrant = 0;
    comment = '부실 로스쿨 지정 및 정원 감축 처분입니다. 3년 연속 D등급 시 인가가 취소됩니다.';
  }

  const newQuota = clamp(quota + quotaDelta, 20, 150);
  const actualDelta = newQuota - quota;

  // 전국 경쟁 로스쿨 동적 변동 (정원 비중 포함 종합 점수로 순위 산출)
  const updatedRivals = rivals.map((r) => {
    const passShift = gaussianRandom(0, 1.2);
    const outShift = gaussianRandom(0, 1.4);
    const nextPass = clamp(Math.round((r.barPassRate + passShift) * 10) / 10, 35, 92);
    const nextOut = clamp(Math.round(r.outputScore + outShift), 30, 99);
    const nextTotal = computeSchoolTotalScore({
      barPassRate: nextPass,
      outputScore: nextOut,
      reputation: r.reputation,
      quota: r.quota,
    });
    return {
      ...r,
      barPassRate: nextPass,
      outputScore: nextOut,
      totalScore: nextTotal,
    };
  });

  const playerScore = computeSchoolTotalScore({
    barPassRate,
    outputScore,
    reputation,
    quota: newQuota,
  });

  const combined = [
    ...updatedRivals,
    {
      id: 'player',
      name: schoolName,
      region: '자교',
      quota: newQuota,
      barPassRate,
      outputScore,
      reputation,
      totalScore: playerScore,
      isPlayer: true,
    },
  ].sort((a, b) => b.totalScore - a.totalScore);

  const newRank = combined.findIndex((s) => s.isPlayer) + 1;

  return {
    modal: {
      kind: 'EVALUATION',
      year,
      calendarYear,
      totalScore,
      breakdown: {
        barPerformance,
        outputPrestige,
        infraFaculty,
        researchWelfare,
      },
      grade,
      previousQuota: quota,
      newQuota,
      quotaDelta: actualDelta,
      govGrant,
      newRank,
      previousRank,
      comment,
    },
    updatedRivals,
    newRank,
  };
}

/** 특정 과목군의 빈 슬롯 인덱스 반환 */
export function findEmptySlotForSubject(
  professors: (Professor | null)[],
  subject: 'CIVIL' | 'CRIMINAL' | 'PUBLIC' | 'ELECTIVE'
): number {
  const { start, count } = SUBJECT_SLOT_OFFSETS[subject];
  for (let i = start; i < start + count; i++) {
    if (professors[i] === null) return i;
  }
  return -1;
}
