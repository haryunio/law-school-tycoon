import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildAuditEvent, pickDynamicRandomEvent } from '../data/events';
import {
  FACILITY_SPECS,
  INITIAL_FACILITIES,
  canPlaceFacilityAt,
  findOpenPlacement,
  getUnlockedProfessorSlots,
} from '../data/facilities';
import { INITIAL_INVESTMENTS } from '../data/investments';
import { createInitialProfessors, RECRUIT_TIERS } from '../data/professors';
import { INITIAL_RIVAL_SCHOOLS, computeSchoolTotalScore } from '../data/rivals';
import { rollRecruitCandidates } from '../engine/gacha';
import {
  administerBarExam,
  assignGraduateCareers,
  calculateCampusBonuses,
  calculateFacultySummary,
  computeMockExamScore,
  evaluateLawSchool,
  findEmptySlotForSubject,
  getGradExamHoldIds,
  getPolicyMonthlyCost,
  simulateMonthlyStudentTick,
} from '../engine/simulation';
import {
  assignCohortLawGpa,
  createInitialStudents,
  generateCohortStudents,
  type AdmissionContext,
} from '../engine/studentGenerator';
import {
  SUBJECT_SLOT_OFFSETS,
  type AdmissionModalData,
  type AdvisorModalData,
  type FacilityType,
  type FinancialLogEntry,
  type GameState,
  type MainViewMode,
  type ManagementTab,
  type PolicySettings,
  type RecruitTier,
  type SpecialTrait,
} from '../types/game';
import { clamp, formatManWon } from '../utils/format';
import { playSfx } from '../utils/sound';

export interface GameActions {
  // 온보딩 & 사운드 & 엔딩
  goToNaming: () => void;
  continueSavedGame: () => void;
  confirmSchoolName: (name: string) => void;
  finishTutorial: () => void;
  toggleSound: () => void;
  continueEndlessMode: () => void;
  openTitleScreen: () => void;

  // 시간 루프 & UI 네비게이션
  tick: (deltaMs: number) => void;
  advanceMonth: () => void;
  setSpeed: (speed: 0 | 1 | 2 | 4) => void;
  setMainView: (view: MainViewMode) => void;
  setMobileShowManagement: (show: boolean) => void;
  setManagementTab: (tab: ManagementTab) => void;
  selectStudent: (studentId: string | null) => void;
  closeModal: () => void;
  handleAdvisorAction: () => void;
  resolveRandomEvent: (choice: 'A' | 'B') => void;
  dismissToast: () => void;
  dismissCelebration: () => void;

  // 원장 개입 액션 (학생 상세 프로필 드로어)
  counselStudent: (studentId: string) => void;
  grantSpecialScholarship: (studentId: string) => void;
  writeDeanRecommendation: (studentId: string) => void;
  setGradExamOverride: (studentId: string, override: 'PASS' | 'HOLD' | undefined) => void;

  // 경영 패널 1: 입시 & 등록금
  setTuition: (amount: number) => void;
  setAdmissionWeights: (weights: { leet: number; gpa: number; qualitative: number }) => void;

  // 경영 패널 2: 교수진 & 채용 가챠
  runRecruitment: (tier: RecruitTier) => void;
  hireCandidate: (candidateId: string, replaceSlotIndex?: number) => void;
  dismissProfessor: (slotIndex: number) => void;
  clearCandidates: () => void;

  // 경영 패널 3: 캠퍼스 건축 & 확장 (배치 모드 / 이동 / 업그레이드 / 철거)
  setPlacingFacility: (type: FacilityType | null) => void;
  setMovingFacility: (facilityId: string | null) => void;
  placeFacilityAt: (type: FacilityType, gridX: number, gridY: number) => boolean;
  moveFacilityTo: (facilityId: string, gridX: number, gridY: number) => boolean;
  buildFacility: (type: FacilityType) => void;
  upgradeFacility: (facilityId: string) => void;
  demolishFacility: (facilityId: string) => void;
  expandCampusGrid: () => void;

  // 경영 패널 4: 학사 & 변시 정책
  updatePolicy: <K extends keyof PolicySettings>(key: K, value: PolicySettings[K]) => void;

  // 경영 패널 5: 발전기금 투자
  buyInvestment: (assetId: string, units: number) => void;
  sellInvestment: (assetId: string, units: number) => void;

  // 초기화
  resetGame: (customSchoolName?: string) => void;
}

export type GameStore = GameState & GameActions;

let pendingCutoffCache = 918;

function makeAdmissionModalFromFreshmen(
  freshmen: GameState['students'],
  year: number,
  calendarYear: number,
  cohortNumber: number,
  qualityScore: number,
  graduatedCount: number,
  heldBackCount: number,
  isFirstOpening = false
): AdmissionModalData {
  const avgLeet =
    Math.round(
      (freshmen.reduce((a, s) => a + s.leetScore, 0) / Math.max(1, freshmen.length)) * 10
    ) / 10;
  const avgGpa =
    Math.round(
      (freshmen.reduce((a, s) => a + s.undergradGpa, 0) / Math.max(1, freshmen.length)) * 100
    ) / 100;
  const traitCounts: Partial<Record<SpecialTrait, number>> = {};
  for (const s of freshmen) {
    traitCounts[s.trait] = (traitCounts[s.trait] ?? 0) + 1;
  }
  const supernovas = freshmen.filter((s) => Boolean(s.supernova));

  return {
    kind: 'ADMISSION',
    year,
    calendarYear,
    cohortNumber,
    admittedCount: freshmen.length,
    avgLeet,
    avgGpa,
    qualityScore,
    traitCounts,
    supernovas,
    graduatedCount,
    heldBackCount,
    isFirstOpening,
  };
}

function createFreshGameState(
  schoolName = '한빛대 로스쿨',
  onboardingPhase: GameState['onboardingPhase'] = 'TITLE'
): GameState {
  const initialQuota = 40;
  const rivals = INITIAL_RIVAL_SCHOOLS.map((r) => ({ ...r }));
  const sortedRivals = [...rivals].sort((a, b) => b.totalScore - a.totalScore);

  // 시작 랭킹: 전국 20~22위 랜덤 배정
  const startRank = 20 + Math.floor(Math.random() * 3);
  const upperScore = sortedRivals[startRank - 2]?.totalScore ?? 52;
  const lowerScore = sortedRivals[startRank - 1]?.totalScore ?? 46;
  const targetScore = (upperScore + lowerScore) / 2;

  const initBarPassRate = 54.0;
  const initReputation = startRank === 20 ? 49 : startRank === 21 ? 47 : 44;
  const quotaScore = (initialQuota / 150) * 100;
  const neededOutput = Math.round(
    clamp(
      (targetScore - initBarPassRate * 0.34 - initReputation * 0.16 - quotaScore * 0.25) / 0.25,
      32,
      62
    )
  );

  const computedPlayerScore = computeSchoolTotalScore({
    barPassRate: initBarPassRate,
    outputScore: neededOutput,
    reputation: initReputation,
    quota: initialQuota,
  });
  const actualStartRank =
    [...rivals, { totalScore: computedPlayerScore, isPlayer: true }]
      .sort((a, b) => b.totalScore - a.totalScore)
      .findIndex((s) => 'isPlayer' in s) + 1;

  const initAdmissionCtx: AdmissionContext = {
    barPassRate: initBarPassRate,
    outputScore: neededOutput,
    reputation: initReputation,
    tuitionPerSemester: 660,
    rank: actualStartRank,
    admissionWeights: { leet: 40, gpa: 30, qualitative: 30 },
  };

  // 1년차 2월 시작: 1기(3학년), 2기(2학년), 3기(1학년 신입생)
  const initialStudents = createInitialStudents(initialQuota, initAdmissionCtx);
  const initialProfessors = createInitialProfessors();

  return {
    onboardingPhase,
    hasSavedGame: onboardingPhase === 'PLAYING',
    soundEnabled: true,
    endlessMode: false,
    ending: null,
    celebration: null,

    year: 1,
    calendarYear: 2026,
    month: 2,
    tickProgress: 0,
    speed: 1,
    previousSpeed: 1,
    schoolName,
    budget: 35000, // 초기 3억 5,000만 원 (1~5년차 안정적 초반 성장 기반)
    deanAp: 5,
    maxDeanAp: 5,
    quota: initialQuota,
    reputation: initReputation,
    satisfaction: 70,
    rank: actualStartRank,
    latestBarPassRate: initBarPassRate,
    latestCohortPassRate: 51.0,
    latestOutputScore: neededOutput,
    consecutiveDGrades: 0,
    bankruptMonths: 0,
    nextCohortNumber: 4, // 1기=3학년, 2기=2학년, 3기=1학년(신입) -> 내년 신입생은 4기

    monthsSinceLastHire: 0,
    monthsSinceLastBuild: 0,
    monthsSinceLastEvent: 0,
    advisorCooldownMonths: 1,
    recentEventIds: [],
    auditTriggeredRecently: false,
    tempModifiers: {
      studyBoostMonths: 0,
      studyBoostAmount: 0,
      cbtBonusPerm: 0,
      bigLawBonusTemp: 0,
      prosecutorBonusTemp: 0,
      evalPenaltyNext: 0,
      admissionRepMod: 0,
    },

    tuitionPerSemester: 660,
    admissionWeights: { leet: 40, gpa: 30, qualitative: 30 },

    gridSize: 12,
    facilities: INITIAL_FACILITIES.map((f) => ({ ...f })),
    placingFacilityType: null,
    movingFacilityId: null,
    professors: initialProfessors,
    recruitCandidates: [],
    recruitTierUsed: null,

    students: initialStudents,
    pendingBarCandidates: [], // 1년차에는 변시 응시자 없음 -> 2년차 1월에 1기 첫 변시 응시!
    pendingBarYear: null,
    alumniHallOfFame: [],
    totalAlumniCount: 0,
    totalFiveFailCount: 0,

    policies: {
      antiTransferLevel: 0,
      deanPatrol: false,
      professorMentoring: false,
      gradExamCut: 'STANDARD',
      privateLectureSupport: false,
      eliteTrackActive: false,
    },
    investments: INITIAL_INVESTMENTS.map((a) => ({ ...a, priceHistory: [...a.priceHistory] })),
    rivals,
    history: [],
    financialLogs: [
      {
        id: 'log-init',
        year: 1,
        month: 2,
        label: '신임 원장 취임 초기 운영 예산 편성',
        amount: 35000,
        category: 'GRANT',
      },
    ],

    mainView: 'CAMPUS',
    mobileShowManagement: false,
    activeManagementTab: 'FACULTY',
    selectedStudentId: null,
    activeModal: null,
    newsFeed: [
      `⚖️ [개교/취임] ${schoolName}(정원 40명, 전국 ${actualStartRank}위) 신임 원장 취임! 3기 신입생 40명이 입학했습니다.`,
      '🎓 [학사 안내] 1기(3학년)는 올해 6/8/10모와 졸시를 거쳐 내년 1월 첫 변호사시험에 도전합니다.',
      '💡 [경영 팁] 우측 [교수] 탭에서 실무가 교수를 영입하고, [건축] 탭에서 캠퍼스 시설을 배치해 시너지를 만들어 보세요.',
    ],
    toastMessage: null,
  };
}

function computeSatisfaction(
  students: GameState['students'],
  tuition: number,
  campusSatBonus: number,
  avgLikability: number,
  policies: PolicySettings
): number {
  const active = students.filter((s) => s.grade !== 'NSU');
  const avgStress = active.length
    ? active.reduce((acc, s) => acc + s.stress, 0) / active.length
    : 50;

  let sat = 76 - (avgStress - 40) * 0.45;
  sat += (680 - tuition) * 0.025;
  sat += Math.min(18, campusSatBonus * 0.7);
  sat += avgLikability * 0.35;

  if (policies.antiTransferLevel === 1) sat -= 8;
  if (policies.antiTransferLevel === 2) sat -= 18;
  if (policies.deanPatrol) sat -= 4;
  if (policies.professorMentoring) sat += 7;
  if (policies.gradExamCut === 'LENIENT') sat += 6;
  if (policies.gradExamCut === 'STRICT') sat -= 11;
  if (policies.privateLectureSupport) sat += 5;
  if (policies.eliteTrackActive) sat -= 5;

  return Math.round(clamp(sat, 5, 99));
}

function makeLog(
  year: number,
  month: number,
  label: string,
  amount: number,
  category: FinancialLogEntry['category']
): FinancialLogEntry {
  return {
    id: `log-${year}-${month}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    year,
    month,
    label,
    amount,
    category,
  };
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...createFreshGameState('한빛대 로스쿨', 'TITLE'),

      // =========================================================================
      // 온보딩, 사운드, 엔딩
      // =========================================================================
      goToNaming: () => {
        playSfx('click', get().soundEnabled);
        set({ onboardingPhase: 'NAMING' });
      },

      continueSavedGame: () => {
        playSfx('click', get().soundEnabled);
        set({ onboardingPhase: 'PLAYING' });
      },

      confirmSchoolName: (rawName) => {
        const cleanName = rawName.trim() || '한빛대 로스쿨';
        const finalName = cleanName.endsWith('로스쿨') || cleanName.endsWith('법학전문대학원')
          ? cleanName
          : `${cleanName} 로스쿨`;
        const soundOn = get().soundEnabled;
        playSfx('hire', soundOn);
        const fresh = createFreshGameState(finalName, 'TUTORIAL');
        set({ ...fresh, soundEnabled: soundOn, hasSavedGame: true });
      },

      finishTutorial: () => {
        const state = get();
        playSfx('fanfare', state.soundEnabled);
        const freshmen = state.students.filter((s) => s.grade === 1);
        const openingModal = makeAdmissionModalFromFreshmen(
          freshmen,
          1,
          state.calendarYear,
          3,
          50,
          0,
          0,
          true
        );
        set({
          onboardingPhase: 'PLAYING',
          hasSavedGame: true,
          speed: 1,
          activeModal: openingModal,
        });
      },

      toggleSound: () =>
        set((s) => {
          const next = !s.soundEnabled;
          if (next) playSfx('click', true);
          return { soundEnabled: next };
        }),

      continueEndlessMode: () => {
        playSfx('click', get().soundEnabled);
        set({ endlessMode: true, ending: null });
      },

      openTitleScreen: () => {
        playSfx('click', get().soundEnabled);
        set({ onboardingPhase: 'TITLE', speed: 0 });
      },

      // =========================================================================
      // 시간 루프 & 월별 진행
      // =========================================================================
      tick: (deltaMs) => {
        const state = get();
        if (
          state.onboardingPhase !== 'PLAYING' ||
          state.speed === 0 ||
          state.activeModal !== null ||
          state.ending !== null
        ) {
          return;
        }

        const increment = (deltaMs / 7500) * 100 * state.speed;
        const nextProgress = state.tickProgress + increment;

        if (nextProgress >= 100) {
          set({ tickProgress: nextProgress - 100 });
          get().advanceMonth();
        } else {
          set({ tickProgress: nextProgress });
        }
      },

      advanceMonth: () => {
        const state = get();
        const campus = calculateCampusBonuses(state.facilities);
        const faculty = calculateFacultySummary(state.professors);

        // 1) 월간 고정 수지 정산
        const monthlyExpense =
          faculty.monthlyPayroll + campus.monthlyMaintenance + getPolicyMonthlyCost(state.policies);
        const monthlyFacilityRev = campus.monthlyRevenue;

        // 2) 발전기금 투자 시세 갱신 & 채권 이자 / 주식 배당 / 부동산 월세 정산
        let bondInterest = 0;
        let stockDividend = 0;
        let realEstateRent = 0;
        const updatedInvestments = state.investments.map((asset) => {
          const shock = (Math.random() - 0.5) * 2 * asset.volatility;
          const nextPrice = Math.max(
            100,
            Math.round(asset.currentPrice * (1 + (asset.drift ?? 0.002) + shock))
          );
          if (asset.ownedUnits > 0 && asset.annualYieldRate > 0) {
            const income = Math.round((asset.ownedUnits * nextPrice * asset.annualYieldRate) / 12);
            if (asset.category === 'BOND') bondInterest += income;
            else if (asset.category === 'STOCK') stockDividend += income;
            else if (asset.category === 'REAL_ESTATE') realEstateRent += income;
          }
          return {
            ...asset,
            currentPrice: nextPrice,
            priceHistory: [...asset.priceHistory.slice(-11), nextPrice],
          };
        });
        const totalInvestIncome = bondInterest + stockDividend + realEstateRent;

        let nextBudget = state.budget - monthlyExpense + monthlyFacilityRev + totalInvestIncome;
        let nextYear = state.year;
        let nextCalendarYear = state.calendarYear;
        let nextMonth = state.month + 1;
        if (nextMonth > 12) {
          nextMonth = 1;
          nextYear += 1;
          nextCalendarYear += 1;
        }

        const nextTemp = {
          ...state.tempModifiers,
          studyBoostMonths: Math.max(0, state.tempModifiers.studyBoostMonths - 1),
          studyBoostAmount:
            state.tempModifiers.studyBoostMonths <= 1 ? 0 : state.tempModifiers.studyBoostAmount,
        };

        // 3) 개별 학생 월간 성장/스트레스/반수 시뮬레이션
        let nextStudents = simulateMonthlyStudentTick(
          state.students,
          faculty,
          campus,
          state.policies,
          state.rank,
          state.tuitionPerSemester,
          state.tempModifiers
        );

        let nextPendingBar = state.pendingBarCandidates;
        let nextPendingBarYear = state.pendingBarYear;
        let nextAlumni = state.alumniHallOfFame;
        let nextTotalAlumni = state.totalAlumniCount;
        let nextFiveFail = state.totalFiveFailCount;
        let nextQuota = state.quota;
        let nextRank = state.rank;
        let nextRivals = state.rivals;
        let nextReputation = state.reputation;
        let nextBarPassRate = state.latestBarPassRate;
        let nextCohortPassRate = state.latestCohortPassRate;
        let nextOutputScore = state.latestOutputScore;
        let nextConsecutiveD = state.consecutiveDGrades;
        let nextCohortNumber = state.nextCohortNumber;
        let nextDeanAp = state.deanAp;
        let nextHistory = state.history;
        let nextModal = state.activeModal;
        let nextCelebration = state.celebration;
        let nextEnding = state.ending;
        let nextMonthsSinceHire = state.monthsSinceLastHire + 1;
        let nextMonthsSinceBuild = state.monthsSinceLastBuild + 1;
        let nextMonthsSinceEvent = state.monthsSinceLastEvent + 1;
        let nextAdvisorCooldown = Math.max(0, state.advisorCooldownMonths - 1);
        let nextRecentEvents = state.recentEventIds;
        let nextAuditRecent = state.auditTriggeredRecently;
        const addedNews: string[] = [];
        const addedLogs: FinancialLogEntry[] = [];

        // =========================================================================
        // 월별 학사 이벤트 처리 (1년차 2월 시작 -> 2년차 1월 첫 변시 -> 2년차 4월 첫 변시 발표!)
        // =========================================================================

        // [1월] 변호사시험 CBT 시행 (2년차 1월부터 1기 3학년 첫 응시!)
        if (nextMonth === 1) {
          const barRes = administerBarExam(
            nextStudents,
            campus,
            faculty,
            nextTemp.cbtBonusPerm
          );
          nextPendingBar = barRes.candidates;
          nextPendingBarYear = nextCalendarYear;
          pendingCutoffCache = barRes.cutoff;
          addedNews.push(
            `🔥 [${nextCalendarYear}년 변호사시험 시행] 3학년/N수생 총 ${barRes.candidates.length}명 CBT 고사장 응시 완료 (4월 발표 예정)`
          );
        }

        // [2월] 진급, 졸업 및 신입생 입학 모달
        if (nextMonth === 2) {
          const heldBackCount = nextStudents.filter(
            (s) => s.grade === 3 && s.heldBackForGradExam
          ).length;
          const graduatedCount = nextStudents.filter(
            (s) => s.grade === 3 && !s.heldBackForGradExam
          ).length;

          const promoted = nextStudents
            .filter((s) => !(s.grade === 3 && !s.heldBackForGradExam))
            .map((s) => {
              if (s.grade === 3 && s.heldBackForGradExam) {
                return {
                  ...s,
                  heldBackForGradExam: false,
                  gradExamOverride: undefined,
                  mockScores: {},
                  counseledThisSemester: false,
                };
              }
              if (s.grade === 2) {
                return { ...s, grade: 3 as const, mockScores: {}, counseledThisSemester: false };
              }
              if (s.grade === 1) {
                return {
                  ...s,
                  grade: 2 as const,
                  transferRisk: Math.round(s.transferRisk * 0.2),
                  counseledThisSemester: false,
                };
              }
              return s;
            });

          const existingNames = new Set(promoted.map((s) => s.name));
          const { students: freshmen, qualityScore } = generateCohortStudents({
            count: nextQuota,
            cohortYear: nextCalendarYear,
            cohortNumber: nextCohortNumber,
            grade: 1,
            ctx: {
              barPassRate: nextBarPassRate,
              outputScore: nextOutputScore,
              reputation: clamp(nextReputation + nextTemp.admissionRepMod, 10, 100),
              tuitionPerSemester: state.tuitionPerSemester,
              rank: nextRank,
              admissionWeights: state.admissionWeights,
            },
            existingNames,
          });
          nextTemp.admissionRepMod = 0;

          const medCount = freshmen.filter((s) => s.trait === 'MED_PHARM').length;
          if (medCount > 0) {
            nextReputation = clamp(nextReputation + medCount, 0, 100);
          }

          nextStudents = [...promoted, ...freshmen];

          const admissionModal = makeAdmissionModalFromFreshmen(
            freshmen,
            nextYear,
            nextCalendarYear,
            nextCohortNumber,
            qualityScore,
            graduatedCount,
            heldBackCount
          );
          nextModal = admissionModal;

          addedNews.push(
            `🎓 [${nextCalendarYear}학년도 신입생] ${nextCohortNumber}기 ${freshmen.length}명 입학! 평균 LEET ${admissionModal.avgLeet}, 학점 ${admissionModal.avgGpa}${
              admissionModal.supernovas.length > 0
                ? ` (👑슈퍼노바 ${admissionModal.supernovas.map((s) => s.name).join(', ')} 합류)`
                : ''
            }`
          );
          nextCohortNumber += 1;
        }

        // [3월] 1학기 개강 & 등록금 수납
        if (nextMonth === 3) {
          const activeCount = nextStudents.filter((s) => s.grade !== 'NSU').length;
          const grossTuition = activeCount * state.tuitionPerSemester;
          const netTuition = Math.round(grossTuition * 0.62); // 1~5년차 안정적 운영 비율
          nextBudget += netTuition;
          nextDeanAp = state.maxDeanAp;
          nextStudents = nextStudents.map((s) => ({ ...s, counseledThisSemester: false }));
          playSfx('coin', state.soundEnabled);

          addedLogs.push(
            makeLog(
              nextYear,
              3,
              `1학기 등록금 순수입 (재학생 ${activeCount}명, 법정장학/전출 공제 후)`,
              netTuition,
              'TUITION'
            )
          );
          addedNews.push(
            `🌸 [1학기 개강] 재학생 ${activeCount}명 등록 완료! 등록금 순수입 +${formatManWon(
              netTuition
            )}원 유입, 원장 AP 완충.`
          );
        }

        // [4월] 변호사시험 합격 발표 (1년차에는 응시생 없음, 2년차 4월부터 1기 첫 발표!)
        if (nextMonth === 4) {
          if (nextPendingBar.length > 0) {
            const examinees = nextPendingBar;
            const passed = examinees.filter((c) => c.passed);
            const failed = examinees.filter((c) => !c.passed);

            const firstAttempts = examinees.filter((c) => c.isFirstAttempt);
            const firstAttemptPassed = firstAttempts.filter((c) => c.passed);
            const firstAttemptRate =
              firstAttempts.length > 0
                ? (firstAttemptPassed.length / firstAttempts.length) * 100
                : 100;

            const passRate =
              examinees.length > 0
                ? Math.round((passed.length / examinees.length) * 1000) / 10
                : 0;
            const cohortPassRate =
              nextQuota > 0
                ? Math.round(clamp((passed.length / nextQuota) * 100, 0, 100) * 10) / 10
                : passRate;

            const { outputs, newHallOfFame, topScorer } = assignGraduateCareers(
              passed,
              nextPendingBarYear ?? nextCalendarYear,
              faculty,
              campus,
              state.policies,
              nextAlumni.length,
              nextRank,
              nextTemp.bigLawBonusTemp,
              nextTemp.prosecutorBonusTemp
            );
            nextTemp.bigLawBonusTemp = 0;
            nextTemp.prosecutorBonusTemp = 0;

            let fiveFailsThisYear = 0;
            const returningNsu = failed
              .filter((c) => {
                if (c.student.barAttempts >= 5) {
                  fiveFailsThisYear++;
                  return false;
                }
                return true;
              })
              .map((c) => ({
                ...c.student,
                grade: 'NSU' as const,
                stress: clamp(c.student.stress + 18, 45, 100),
                transferRisk: 0,
                hasDeanRecommendation: false,
                gradExamOverride: undefined,
                heldBackForGradExam: false,
              }));

            const examineeIds = new Set(examinees.map((e) => e.student.id));
            nextStudents = [
              ...nextStudents.filter((s) => !examineeIds.has(s.id)),
              ...returningNsu,
            ];

            nextAlumni = [...newHallOfFame, ...nextAlumni];
            nextTotalAlumni += passed.length;
            nextFiveFail += fiveFailsThisYear;
            nextBarPassRate = passRate;
            nextCohortPassRate = cohortPassRate;

            const weightedOutput =
              outputs.DAEBUP_CLERK * 26 +
              outputs.BIG_LAW * 13 +
              outputs.PROSECUTOR * 10 +
              outputs.CLERK * 7 +
              outputs.PUBLIC_CONST * 3;
            const denom = Math.max(25, nextQuota);
            const rawOutputScore = clamp(Math.round(22 + (weightedOutput / denom) * 26), 22, 99);
            nextOutputScore = Math.round(nextOutputScore * 0.5 + rawOutputScore * 0.5);

            const repDelta =
              (passRate >= 72 ? 3 : passRate >= 60 ? 1 : passRate < 42 ? -3 : 0) +
              outputs.DAEBUP_CLERK * 2 +
              Math.min(3, Math.floor((outputs.BIG_LAW + outputs.PROSECUTOR) / 2));
            nextReputation = clamp(nextReputation + repDelta, 10, 100);

            nextHistory = [
              ...nextHistory,
              {
                year: nextYear,
                calendarYear: nextCalendarYear,
                barExamPassRate: passRate,
                cohortPassRate,
                barCutoff: pendingCutoffCache,
                totalExaminees: examinees.length,
                totalPassed: passed.length,
                outputs,
              },
            ];

            nextModal = {
              kind: 'BAR_EXAM',
              year: nextYear,
              calendarYear: nextCalendarYear,
              cutoff: pendingCutoffCache,
              totalExaminees: examinees.length,
              totalPassed: passed.length,
              passRate,
              cohortPassRate,
              firstAttemptCount: firstAttempts.length,
              firstAttemptPassed: firstAttemptPassed.length,
              fiveFailCount: fiveFailsThisYear,
              outputs,
              newHallOfFame,
              topScorer,
            };

            if (outputs.DAEBUP_CLERK > 0 || outputs.BIG_LAW > 0) {
              playSfx('fanfare', state.soundEnabled);
              nextCelebration = {
                id: Date.now(),
                title:
                  outputs.DAEBUP_CLERK > 0
                    ? `🏆 경축! 대법원 재판연구원(대법클) ${outputs.DAEBUP_CLERK}명 배출!`
                    : `💼 경축! 6대 대형로펌(빅펌) ${outputs.BIG_LAW}명 합격!`,
                subtitle: `${nextCalendarYear}년 변시 합격률 ${passRate}% 달성! 명예의 전당에 영구 등재되었습니다.`,
                tone: 'gold',
              };
            } else {
              playSfx('coin', state.soundEnabled);
            }

            // 패배 조건 체크: 변시 초시 합격률 25% 미만 추락
            if (firstAttempts.length >= 10 && firstAttemptRate < 25) {
              nextEnding = {
                type: 'DEFEAT',
                reason: 'REVOKED_PASS',
                title: '법학전문대학원 인가 취소 (변시 합격률 추락)',
                description: `초시 합격률이 ${firstAttemptRate.toFixed(
                  1
                )}%로 교육부 인가 유지 기준(25%) 미만으로 추락하여 법학전문대학원 인가가 취소되었습니다.`,
                year: nextYear,
                calendarYear: nextCalendarYear,
              };
              playSfx('alert', state.soundEnabled);
            }

            nextPendingBar = [];
            nextPendingBarYear = null;

            addedNews.push(
              `📢 [변시 합격 발표] 응시 ${examinees.length}명 중 ${passed.length}명 합격 (${passRate}%) / 대법클 ${outputs.DAEBUP_CLERK}, 로클럭 ${outputs.CLERK}, 검사 ${outputs.PROSECUTOR}, 빅펌 ${outputs.BIG_LAW}`
            );
          } else {
            addedNews.push(
              '📚 [1년차 수험 현황] 올해는 첫 기수(1기)가 3학년으로 진급한 첫해라 변시 발표가 없습니다. 내년 1월 첫 시험을 준비 중입니다!'
            );
          }
        }

        // [5월] 법전협 정기평가 (S~D등급) 및 정원 증감
        if (nextMonth === 5) {
          const satNow = computeSatisfaction(
            nextStudents,
            state.tuitionPerSemester,
            campus.satisfactionBonus,
            faculty.avgLikability,
            state.policies
          );

          const evalResult = evaluateLawSchool({
            year: nextYear,
            calendarYear: nextCalendarYear,
            barPassRate: nextBarPassRate,
            cohortPassRate: nextCohortPassRate,
            outputScore: nextOutputScore,
            faculty,
            campus,
            satisfaction: satNow,
            tuition: state.tuitionPerSemester,
            quota: nextQuota,
            previousRank: nextRank,
            rivals: nextRivals,
            schoolName: state.schoolName,
            reputation: nextReputation,
            evalPenalty: nextTemp.evalPenaltyNext,
          });
          nextTemp.evalPenaltyNext = 0;

          const { modal, updatedRivals, newRank } = evalResult;
          nextQuota = modal.newQuota;
          nextRivals = updatedRivals;
          nextRank = newRank;
          nextBudget += modal.govGrant;
          nextConsecutiveD = modal.grade === 'D' ? nextConsecutiveD + 1 : 0;

          if (modal.grade === 'S') {
            nextReputation = clamp(nextReputation + 5, 10, 100);
            playSfx('fanfare', state.soundEnabled);
            nextCelebration = {
              id: Date.now(),
              title: `🏆 법전협 정기평가 최우수 S등급! (+${modal.quotaDelta}명 증원)`,
              subtitle: `국고 지원금 +${formatManWon(modal.govGrant)}원 확보, 전국 ${newRank}위 도약!`,
              tone: 'purple',
            };
          } else if (modal.grade === 'A') {
            nextReputation = clamp(nextReputation + 2, 10, 100);
            playSfx('hire', state.soundEnabled);
          } else if (modal.grade === 'C') {
            nextReputation = clamp(nextReputation - 2, 10, 100);
          } else if (modal.grade === 'D') {
            nextReputation = clamp(nextReputation - 5, 10, 100);
            playSfx('alert', state.soundEnabled);
          }

          if (modal.govGrant > 0) {
            addedLogs.push(
              makeLog(nextYear, 5, `법전협 ${modal.grade}등급 국고 지원금`, modal.govGrant, 'GRANT')
            );
          }

          if (nextHistory.length > 0 && nextHistory[nextHistory.length - 1].year === nextYear) {
            const last = nextHistory[nextHistory.length - 1];
            nextHistory = [
              ...nextHistory.slice(0, -1),
              {
                ...last,
                evalGrade: modal.grade,
                evalScore: modal.totalScore,
                quotaDelta: modal.quotaDelta,
              },
            ];
          }

          nextModal = modal;
          addedNews.push(
            `📊 [법전협 정기평가] 종합 ${modal.totalScore}점 (${modal.grade}등급), 정원 ${
              modal.quotaDelta > 0
                ? `+${modal.quotaDelta}명 증원`
                : modal.quotaDelta < 0
                ? `${modal.quotaDelta}명 감축`
                : '유지'
            } (현 ${nextQuota}명), 전국 ${newRank}위`
          );

          // 승리 조건: 정원 150명 & 전국 1위 달성
          if (!state.endlessMode && nextQuota >= 150 && newRank === 1) {
            nextEnding = {
              type: 'VICTORY',
              year: nextYear,
              calendarYear: nextCalendarYear,
              quota: nextQuota,
              rank: newRank,
              alumniCount: nextAlumni.length,
            };
            playSfx('fanfare', state.soundEnabled);
          }

          // 패배 조건: 3년 연속 D등급 인가 취소
          if (nextConsecutiveD >= 3) {
            nextEnding = {
              type: 'DEFEAT',
              reason: 'REVOKED_D',
              title: '법학전문대학원 인가 취소 (3년 연속 D등급)',
              description:
                '법전협 정기평가에서 3년 연속 최하위 D등급을 받아 교육부로부터 인가 취소 처분을 받았습니다.',
              year: nextYear,
              calendarYear: nextCalendarYear,
            };
          }
        }

        // [6월] 6모 & 1학기 내신 산출
        if (nextMonth === 6) {
          let sum6 = 0;
          let cnt6 = 0;
          nextStudents = nextStudents.map((s) => {
            if (s.grade === 3) {
              const score = computeMockExamScore(s, campus, faculty, 'june');
              sum6 += score;
              cnt6++;
              return { ...s, mockScores: { ...s.mockScores, june: score } };
            }
            return s;
          });

          for (const g of [1, 2, 3] as const) {
            assignCohortLawGpa(
              nextStudents.filter((s) => s.grade === g),
              true
            );
          }

          const avg6 = cnt6 > 0 ? Math.round(sum6 / cnt6) : 0;
          addedNews.push(
            `📝 [6월 모의고사 & 1학기 내신] 3학년 6모 평균 ${avg6}점 기록! 전 학년 1학기 로스쿨 내신이 산출되었습니다.`
          );
        }

        // [7월] 여름방학 & LEET 반수 이탈 판정
        if (nextMonth === 7) {
          const antiFactor =
            state.policies.antiTransferLevel === 2
              ? 0.25
              : state.policies.antiTransferLevel === 1
              ? 0.6
              : 1.0;

          const departed: {
            name: string;
            leetScore: number;
            undergrad: GameState['students'][number]['undergrad'];
            isSupernova: boolean;
          }[] = [];
          let defendedCount = 0;

          nextStudents = nextStudents.filter((s) => {
            if (s.grade !== 1 || s.transferRisk < 35) return true;
            if (s.hasSpecialScholarship) {
              defendedCount++;
              return true;
            }
            const leaveProb = clamp((s.transferRisk - 25) * 0.0085 * antiFactor, 0.02, 0.48);
            if (Math.random() < leaveProb) {
              departed.push({
                name: s.name,
                leetScore: s.leetScore,
                undergrad: s.undergrad,
                isSupernova: Boolean(s.supernova),
              });
              return false;
            }
            defendedCount++;
            return true;
          });

          if (departed.length > 0) {
            nextModal = {
              kind: 'TRANSFER',
              year: nextYear,
              calendarYear: nextCalendarYear,
              departedStudents: departed,
              defendedCount,
            };
            playSfx('alert', state.soundEnabled);
            addedNews.push(
              `☀️ [7월 LEET 반수 리포트] 1학년 ${departed[0].name} 외 ${
                departed.length - 1
              }명이 상위 로스쿨 진학을 목표로 자퇴했습니다.`
            );
          } else {
            addedNews.push(
              '🛡️ [7월 반수 방어 성공] 올해 1학년 반수 이탈자 0명! 원장님의 멘탈 케어와 장학 정책이 빛을 발했습니다.'
            );
          }
        }

        // [8월] 8모
        if (nextMonth === 8) {
          let sum8 = 0;
          let cnt8 = 0;
          nextStudents = nextStudents.map((s) => {
            if (s.grade === 3) {
              const score = computeMockExamScore(s, campus, faculty, 'august');
              sum8 += score;
              cnt8++;
              return { ...s, mockScores: { ...s.mockScores, august: score } };
            }
            return s;
          });
          const avg8 = cnt8 > 0 ? Math.round(sum8 / cnt8) : 0;
          addedNews.push(
            `📝 [8월 모의고사 성적 공개] 3학년 8모 평균 ${avg8}점! 변시 D-5개월, 열람실 불빛이 꺼지지 않습니다.`
          );
        }

        // [9월] 2학기 개강 & 등록금 수납
        if (nextMonth === 9) {
          const activeCount = nextStudents.filter((s) => s.grade !== 'NSU').length;
          const grossTuition = activeCount * state.tuitionPerSemester;
          const netTuition = Math.round(grossTuition * 0.62);
          nextBudget += netTuition;
          nextDeanAp = state.maxDeanAp;
          nextStudents = nextStudents.map((s) => ({ ...s, counseledThisSemester: false }));
          playSfx('coin', state.soundEnabled);

          addedLogs.push(
            makeLog(
              nextYear,
              9,
              `2학기 등록금 순수입 (재학생 ${activeCount}명, 법정장학/전출 공제 후)`,
              netTuition,
              'TUITION'
            )
          );
          addedNews.push(
            `🍂 [2학기 개강] 2학기 등록금 순수입 +${formatManWon(
              netTuition
            )}원 수납 완료, 원장 AP(5/5) 충전.`
          );
        }

        // [10월] 10모 & 졸시 시즌
        if (nextMonth === 10) {
          let sum10 = 0;
          let cnt10 = 0;
          nextStudents = nextStudents.map((s) => {
            if (s.grade === 3) {
              const score = computeMockExamScore(s, campus, faculty, 'october');
              sum10 += score;
              cnt10++;
              return { ...s, mockScores: { ...s.mockScores, october: score } };
            }
            return s;
          });
          const avg10 = cnt10 > 0 ? Math.round(sum10 / cnt10) : 0;
          const holdCount = getGradExamHoldIds(nextStudents, state.policies.gradExamCut).size;
          addedNews.push(
            `📝 [10모 & 졸시 시즌] 3학년 10모 평균 ${avg10}점. 현재 정책 기준 유급 예정 ${holdCount}명이며, 명부에서 개별 구제나 유급을 지정할 수 있습니다.`
          );
        }

        // [11월] 졸시 확정 & 검실/민재실/빅펌 시즌
        if (nextMonth === 11) {
          const holdIds = getGradExamHoldIds(nextStudents, state.policies.gradExamCut);
          nextStudents = nextStudents.map((s) => {
            if (s.grade !== 3) return s;
            if (holdIds.has(s.id)) {
              return {
                ...s,
                heldBackForGradExam: true,
                stress: clamp(s.stress + 24, 50, 100),
              };
            }
            return { ...s, heldBackForGradExam: false };
          });
          const grade3Count = nextStudents.filter((s) => s.grade === 3).length;
          const passCount = grade3Count - holdIds.size;
          addedNews.push(
            `⚖️ [졸시 확정 & 실무 시즌] 3학년 ${passCount}명 졸시 통과(${holdIds.size}명 유급). 민재실/검실 및 빅펌 컨펌 최종 심사 돌입.`
          );
        }

        // [12월] 2학기 내신 확정, 동문 발전기금 정산
        if (nextMonth === 12) {
          for (const g of [1, 2, 3] as const) {
            assignCohortLawGpa(
              nextStudents.filter((s) => s.grade === g),
              true
            );
          }

          let totalDonation = 0;
          nextAlumni = nextAlumni.map((alum) => {
            const donateChance =
              alum.career === 'BIG_LAW'
                ? 0.45
                : alum.trait === 'CPA'
                ? 0.4
                : alum.career === 'DAEBUP_CLERK'
                ? 0.35
                : 0.25;
            if (Math.random() < donateChance) {
              const amt =
                alum.career === 'BIG_LAW'
                  ? 450 + Math.floor(Math.random() * 650)
                  : 180 + Math.floor(Math.random() * 320);
              totalDonation += amt;
              return { ...alum, totalDonated: alum.totalDonated + amt };
            }
            return alum;
          });

          if (totalDonation > 0) {
            nextBudget += totalDonation;
            playSfx('coin', state.soundEnabled);
            addedLogs.push(
              makeLog(
                nextYear,
                12,
                `명예의 전당 동문회 연말 발전기금 (${nextAlumni.length}명 네트워크)`,
                totalDonation,
                'DONATION'
              )
            );
          }

          addedNews.push(
            `❄️ [12월 연말 결산] 2학기 내신 확정 완료! ${
              totalDonation > 0
                ? `동문회 발전기금 +${formatManWon(totalDonation)}원 기탁!`
                : '명예의 전당 동문이 쌓이면 매년 12월 발전기금이 기탁됩니다.'
            }`
          );
        }

        // =========================================================================
        // 교육부 적립금 특별 감사(EV11) / 로생 공감 랜덤 이벤트(EV01~12) / 원장 어드바이저 모달
        // =========================================================================
        const portfolioVal = updatedInvestments.reduce(
          (acc, a) => acc + a.ownedUnits * a.currentPrice,
          0
        );
        const highRiskAssets = updatedInvestments.filter((a) => Boolean(a.isHighRisk));
        const highRiskVal = highRiskAssets.reduce((acc, a) => acc + a.ownedUnits * a.currentPrice, 0);
        const highRiskPnl = highRiskAssets.reduce(
          (acc, a) => acc + a.ownedUnits * (a.currentPrice - a.avgBuyPrice),
          0
        );
        const totalAssets = Math.max(0, nextBudget) + portfolioVal;

        if (
          !nextModal &&
          !nextEnding &&
          !nextAuditRecent &&
          totalAssets > 0 &&
          highRiskVal / totalAssets > 0.4 &&
          highRiskPnl < -500
        ) {
          nextModal = buildAuditEvent();
          nextAuditRecent = true;
          nextMonthsSinceEvent = 0;
          playSfx('alert', state.soundEnabled);
        } else if (!nextModal && !nextEnding) {
          // 1) 어드바이저 안내 모달 (학생 위기, 교수/시설 미투자, 10월 졸시 등)
          const activeNow = nextStudents.filter((s) => s.grade !== 'NSU');
          const avgStress =
            activeNow.reduce((acc, s) => acc + s.stress, 0) / Math.max(1, activeNow.length);
          const highTransferCount = nextStudents.filter(
            (s) => s.grade === 1 && s.transferRisk >= 50
          ).length;
          const unlockedSlots = getUnlockedProfessorSlots(state.facilities);

          let advisor: AdvisorModalData | null = null;
          if (nextAdvisorCooldown <= 0) {
            if (nextMonth === 6 && highTransferCount >= 4) {
              advisor = {
                kind: 'ADVISOR',
                advisorId: 'TRANSFER',
                title: '7월 LEET 반수 위기 대응을 고려해 보세요',
                subtitle: '학사처장 긴급 보고',
                message: `다음 달 7월은 LEET 시험 시즌입니다. 현재 1학년 중 반수 위험이 높은 학생이 ${highTransferCount}명 감지되었습니다. [재학생 명부]에서 1:1 면담이나 장학금을 지급하거나 [정책] 탭에서 반수 규제를 검토해 보세요.`,
                primaryLabel: '재학생 명부에서 확인하기',
                targetView: 'ROSTER',
              };
            } else if (nextMonth === 10) {
              advisor = {
                kind: 'ADVISOR',
                advisorId: 'GRAD_EXAM',
                title: '10월 졸업시험(졸시) 커트라인을 점검해 보세요',
                subtitle: '교무처 학사 알림',
                message:
                  '3학년 10모 성적이 공개되었습니다! 다음 달 11월에 졸시 탈락(유급)이 확정됩니다. [정책] 탭에서 졸시 커트라인을 조정하거나 [재학생 명부]에서 경계선 학생을 직접 구제/유급 지정할 수 있습니다.',
                primaryLabel: '3학년 명부 점검하기',
                targetView: 'ROSTER',
              };
            } else if (
              faculty.missingCoreSubjects.length > 0 ||
              (nextMonthsSinceHire >= 4 && faculty.totalHired < unlockedSlots && nextBudget >= 5000)
            ) {
              advisor = {
                kind: 'ADVISOR',
                advisorId: 'FACULTY',
                title: '교수 임용을 고려해 보세요',
                subtitle: '교원인사위원회 건의',
                message: `최근 교수 채용이 진행되지 않았습니다. 현재 ${faculty.totalHired}/${unlockedSlots}슬롯이 채워져 있습니다. 실무가 전관(민재실/검실) 교수를 충원하면 변시 합격률과 검클빅 아웃풋이 눈에 띄게 올라갑니다.`,
                primaryLabel: '교수 채용 탭 열기',
                targetTab: 'FACULTY',
              };
            } else if (
              activeNow.length > campus.studentCapacity ||
              (nextMonthsSinceBuild >= 5 && nextBudget >= 6000)
            ) {
              advisor = {
                kind: 'ADVISOR',
                advisorId: 'FACILITY',
                title: '캠퍼스 시설 확충을 고려해 보세요',
                subtitle: '시설관리팀 보고',
                message:
                  activeNow.length > campus.studentCapacity
                    ? `재학생(${activeNow.length}명) 대비 열람실 수용 인원(${campus.studentCapacity}명)이 부족해 학업 효율이 떨어지고 있습니다! [건축] 탭에서 열람실이나 CBT 실습실을 증축해 보세요.`
                    : '캠퍼스에 새로운 시설을 지을 예산이 확보되었습니다. CBT 전산실습실, 모의법정, 수면실 등을 배치해 인접 시너지를 노려보세요!',
                primaryLabel: '건축 탭 열기',
                targetView: 'CAMPUS',
                targetTab: 'BUILD',
              };
            } else if (avgStress >= 68) {
              advisor = {
                kind: 'ADVISOR',
                advisorId: 'STRESS',
                title: '재학생 멘탈 위기! 스트레스 관리를 고려해 보세요',
                subtitle: '학생상담센터 경보',
                message: `전교생 평균 스트레스가 ${Math.round(
                  avgStress
                )}까지 치솟았습니다. 스트레스가 높으면 학습 효율이 최대 40% 급감합니다. 수면실/카페 증축 또는 [정책] 탭의 교수 밀착 멘토링을 검토해 보세요.`,
                primaryLabel: '정책 탭 열기',
                targetTab: 'POLICY',
              };
            }
          }

          if (advisor) {
            nextModal = advisor;
            nextAdvisorCooldown = 4;
            playSfx('click', state.soundEnabled);
          } else if (nextMonthsSinceEvent >= 2 && Math.random() < 0.65) {
            // 2) 로생 공감 랜덤 이벤트 EV01~EV12
            const ev = pickDynamicRandomEvent({
              students: nextStudents,
              professors: state.professors,
              alumni: nextAlumni,
              quota: nextQuota,
              month: nextMonth,
              recentEventIds: nextRecentEvents,
            });
            if (ev) {
              nextModal = ev;
              nextMonthsSinceEvent = 0;
              nextRecentEvents = [ev.eventId, ...nextRecentEvents].slice(0, 10);
              playSfx('click', state.soundEnabled);
            }
          }
        }

        // 월간 투자 현금흐름 로그 (이자/배당/월세 발생 시)
        if (totalInvestIncome > 0) {
          const parts: string[] = [];
          if (bondInterest > 0) parts.push(`채권이자 ${formatManWon(bondInterest)}`);
          if (stockDividend > 0) parts.push(`배당 ${formatManWon(stockDividend)}`);
          if (realEstateRent > 0) parts.push(`월세 ${formatManWon(realEstateRent)}`);
          addedLogs.push(
            makeLog(nextYear, nextMonth, `투자 현금수익 (${parts.join(', ')})`, totalInvestIncome, 'INVEST')
          );
        }

        // 월간 운영비 요약 로그 기록
        addedLogs.push(
          makeLog(
            nextYear,
            nextMonth,
            `월간 운영비 (교수 급여 ${formatManWon(faculty.monthlyPayroll)}, 시설 ${formatManWon(
              campus.monthlyMaintenance
            )})`,
            -(monthlyExpense - monthlyFacilityRev),
            'SALARY'
          )
        );

        const nextSatisfaction = computeSatisfaction(
          nextStudents,
          state.tuitionPerSemester,
          campus.satisfactionBonus,
          faculty.avgLikability,
          state.policies
        );

        // 파산 및 해임 패배 조건 체크
        const nextBankruptMonths = nextBudget <= -50000 ? state.bankruptMonths + 1 : 0;
        if (!nextEnding && nextBankruptMonths >= 6) {
          nextEnding = {
            type: 'DEFEAT',
            reason: 'BANKRUPTCY',
            title: '학교 파산 및 관선이사 파견',
            description:
              '학교 예산이 -5억 원 이하로 2학기 연속 유지되어 교육부가 관선이사를 파견하고 원장을 해임했습니다.',
            year: nextYear,
            calendarYear: nextCalendarYear,
          };
          playSfx('alert', state.soundEnabled);
        } else if (!nextEnding && nextSatisfaction < 10 && faculty.avgLikability < 0) {
          nextEnding = {
            type: 'DEFEAT',
            reason: 'DISMISSED',
            title: '학생 및 교수회 불신임 원장 해임',
            description:
              '학생 만족도와 교수진 지지율이 모두 바닥을 쳐 이사회 의결로 원장직에서 해임되었습니다.',
            year: nextYear,
            calendarYear: nextCalendarYear,
          };
          playSfx('alert', state.soundEnabled);
        }

        set({
          year: nextYear,
          calendarYear: nextCalendarYear,
          month: nextMonth,
          budget: Math.round(nextBudget),
          deanAp: nextDeanAp,
          quota: nextQuota,
          reputation: nextReputation,
          satisfaction: nextSatisfaction,
          rank: nextRank,
          latestBarPassRate: nextBarPassRate,
          latestCohortPassRate: nextCohortPassRate,
          latestOutputScore: nextOutputScore,
          consecutiveDGrades: nextConsecutiveD,
          bankruptMonths: nextBankruptMonths,
          nextCohortNumber,
          monthsSinceLastHire: nextMonthsSinceHire,
          monthsSinceLastBuild: nextMonthsSinceBuild,
          monthsSinceLastEvent: nextMonthsSinceEvent,
          advisorCooldownMonths: nextAdvisorCooldown,
          recentEventIds: nextRecentEvents,
          auditTriggeredRecently: nextAuditRecent,
          tempModifiers: nextTemp,
          students: nextStudents,
          pendingBarCandidates: nextPendingBar,
          pendingBarYear: nextPendingBarYear,
          alumniHallOfFame: nextAlumni,
          totalAlumniCount: nextTotalAlumni,
          totalFiveFailCount: nextFiveFail,
          investments: updatedInvestments,
          rivals: nextRivals,
          history: nextHistory,
          activeModal: nextModal,
          celebration: nextCelebration,
          ending: nextEnding,
          financialLogs: [...addedLogs, ...state.financialLogs].slice(0, 40),
          newsFeed: [...addedNews, ...state.newsFeed].slice(0, 24),
        });
      },

      setSpeed: (speed) => {
        playSfx('click', get().soundEnabled);
        set((s) => ({
          speed,
          previousSpeed: speed === 0 ? s.previousSpeed : speed,
        }));
      },

      setMainView: (mainView) => {
        playSfx('click', get().soundEnabled);
        set({
          mainView,
          mobileShowManagement: false,
          placingFacilityType: mainView === 'CAMPUS' ? get().placingFacilityType : null,
          movingFacilityId: mainView === 'CAMPUS' ? get().movingFacilityId : null,
        });
      },

      setMobileShowManagement: (show) => {
        playSfx('click', get().soundEnabled);
        set({ mobileShowManagement: show, selectedStudentId: null });
      },

      setManagementTab: (tab) => {
        playSfx('click', get().soundEnabled);
        set((s) => ({
          activeManagementTab: tab,
          mobileShowManagement: tab !== null,
          selectedStudentId: null,
          mainView: tab === 'BUILD' ? 'CAMPUS' : s.mainView,
          placingFacilityType: tab === 'BUILD' ? s.placingFacilityType : null,
          movingFacilityId: tab === 'BUILD' ? s.movingFacilityId : null,
        }));
      },

      selectStudent: (studentId) => {
        if (studentId) playSfx('click', get().soundEnabled);
        set((s) => ({
          selectedStudentId: studentId,
          activeManagementTab: studentId ? s.activeManagementTab : s.activeManagementTab ?? 'FACULTY',
        }));
      },

      closeModal: () => set({ activeModal: null }),

      handleAdvisorAction: () => {
        const modal = get().activeModal;
        if (!modal || modal.kind !== 'ADVISOR') return;
        playSfx('click', get().soundEnabled);
        set((s) => ({
          activeModal: null,
          mainView: modal.targetView ?? s.mainView,
          activeManagementTab: modal.targetTab ?? s.activeManagementTab,
          mobileShowManagement: Boolean(modal.targetTab),
          selectedStudentId: null,
        }));
      },

      // =========================================================================
      // 로생 공감 랜덤 이벤트 EV01~EV12 선택지 처리
      // =========================================================================
      resolveRandomEvent: (choice) => {
        const state = get();
        const modal = state.activeModal;
        if (!modal || modal.kind !== 'RANDOM_EVENT') return;

        let budget = state.budget;
        let reputation = state.reputation;
        let satisfaction = state.satisfaction;
        let students = [...state.students];
        let professors = [...state.professors];
        let investments = [...state.investments];
        let temp = { ...state.tempModifiers };
        let ending = state.ending;
        let auditRecent = state.auditTriggeredRecently;
        const logs = [...state.financialLogs];
        const news = [...state.newsFeed];
        let toastText = '';
        let toastTone: 'gold' | 'emerald' | 'rose' | 'sky' = 'sky';

        const addEventLog = (label: string, amt: number) => {
          logs.unshift(makeLog(state.year, state.month, label, amt, 'EVENT'));
        };

        switch (modal.eventId) {
          case 'EV01': // 반수 열풍
            if (choice === 'A') {
              students = students.map((s) =>
                s.id === modal.targetStudentId
                  ? { ...s, transferRisk: Math.max(0, s.transferRisk - 40), stress: clamp(s.stress + 12, 0, 100) }
                  : s
              );
              satisfaction = clamp(satisfaction - 10, 5, 99);
              reputation = clamp(reputation - 1, 10, 100);
              toastText = '휴학계를 반려했습니다. 이탈은 줄였지만 로갤 여론이 뜨겁습니다.';
              toastTone = 'rose';
            } else {
              budget -= 2000;
              addEventLog('EV01 반수 방어 긴급 장학금', -2000);
              students = students.map((s) =>
                s.grade === 1 ? { ...s, transferRisk: Math.max(0, s.transferRisk - 30) } : s
              );
              satisfaction = clamp(satisfaction + 5, 5, 99);
              toastText = '긴급 장학금 약속으로 1학년 반수 열풍을 잠재웠습니다!';
              toastTone = 'emerald';
            }
            break;

          case 'EV02': // 소수설 교수의 역습
            if (choice === 'A') {
              temp = { ...temp, studyBoostMonths: 3, studyBoostAmount: -0.25 };
              satisfaction = clamp(satisfaction - 8, 5, 99);
              toastText = '교수님의 출제 권한을 존중했습니다. 학생들의 불만이 커졌습니다.';
              toastTone = 'rose';
            } else {
              satisfaction = clamp(satisfaction + 8, 5, 99);
              students = students.map((s) => ({ ...s, stress: Math.max(5, s.stress - 6) }));
              if (modal.targetProfessorSlot !== undefined && Math.random() < 0.2) {
                const prof = professors[modal.targetProfessorSlot];
                professors[modal.targetProfessorSlot] = null;
                toastText = `직권 중재에 반발한 ${prof?.name ?? '해당'} 교수가 사직서를 제출했습니다!`;
                toastTone = 'rose';
              } else {
                toastText = '원장 직권 중재로 기말고사 논란이 원만히 해결되었습니다!';
                toastTone = 'emerald';
              }
            }
            break;

          case 'EV03': // 열람실 빌런
            if (choice === 'A') {
              temp = { ...temp, studyBoostMonths: 3, studyBoostAmount: 0.25 };
              satisfaction = clamp(satisfaction + 6, 5, 99);
              toastText = '열람실 빌런을 강력 징계했습니다. 면학 분위기가 살아납니다!';
              toastTone = 'emerald';
            } else {
              temp = { ...temp, studyBoostMonths: 3, studyBoostAmount: -0.2 };
              students = students.map((s) => ({ ...s, stress: clamp(s.stress + 5, 0, 100) }));
              toastText = '주의 조치에 그쳐 열람실 소음 갈등이 당분간 이어집니다.';
              toastTone = 'rose';
            }
            break;

          case 'EV04': // 족보 유출
            if (choice === 'A') {
              reputation = clamp(reputation + 2, 10, 100);
              students = students.map((s) => ({ ...s, stress: clamp(s.stress + 12, 0, 100) }));
              toastText = '전체 재시험으로 공정성을 지켰지만 전교생 스트레스가 급증했습니다.';
              toastTone = 'sky';
            } else {
              satisfaction = clamp(satisfaction + 5, 5, 99);
              temp = { ...temp, studyBoostMonths: 2, studyBoostAmount: -0.15 };
              toastText = '족보를 공식 아카이브로 양성화해 학생들의 호응을 얻었습니다.';
              toastTone = 'emerald';
            }
            break;

          case 'EV05': // 대형로펌 설명회
            if (choice === 'A') {
              budget -= 1500;
              addEventLog('대형로펌 리크루팅 설명회 지원', -1500);
              temp = { ...temp, bigLawBonusTemp: temp.bigLawBonusTemp + 0.08 };
              reputation = clamp(reputation + 2, 10, 100);
              toastText = '최고급 리크루팅 설명회 성료! 올해 빅펌 컨펌 확률이 상승합니다.';
              toastTone = 'gold';
            } else {
              temp = { ...temp, bigLawBonusTemp: temp.bigLawBonusTemp + 0.02 };
              toastText = '강의실 대관으로 소박하게 설명회를 마쳤습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV06': // 변시 CBT 키보드 대란
            if (choice === 'A') {
              budget -= 3000;
              addEventLog('CBT 저소음 키보드 전면 교체', -3000);
              temp = { ...temp, cbtBonusPerm: temp.cbtBonusPerm + 3 };
              satisfaction = clamp(satisfaction + 5, 5, 99);
              toastText = '전산실 키보드 전면 최신화 완료! 영구 CBT 보너스 +3%.';
              toastTone = 'emerald';
            } else {
              satisfaction = clamp(satisfaction - 7, 5, 99);
              students = students.map((s) =>
                s.grade === 3 ? { ...s, stress: clamp(s.stress + 6, 0, 100) } : s
              );
              toastText = '교체 요청을 보류해 3학년 수험생들의 불만이 쌓였습니다.';
              toastTone = 'rose';
            }
            break;

          case 'EV07': // 오탈 졸업생 면담
            if (choice === 'A') {
              budget -= 500;
              addEventLog('오탈 졸업생 진로 지원', -500);
              reputation = clamp(reputation + 2, 10, 100);
              satisfaction = clamp(satisfaction + 5, 5, 99);
              toastText = '졸업생의 새 출발을 지원해 학내 평판과 신뢰도가 올라갔습니다.';
              toastTone = 'emerald';
            } else {
              reputation = clamp(reputation - 2, 10, 100);
              students = students.map((s) => ({ ...s, stress: clamp(s.stress + 4, 0, 100) }));
              toastText = '규정상 지원 불가 통보로 재학생들의 불안감이 커졌습니다.';
              toastTone = 'rose';
            }
            break;

          case 'EV08': // 사설 1타 강사 초빙 청원
            if (choice === 'A') {
              budget -= 1000;
              addEventLog('사설 1타 변호사 특강 초빙', -1000);
              students = students.map((s) =>
                s.grade === 3 ? { ...s, studyPower: clamp(s.studyPower + 3.5, 10, 118) } : s
              );
              satisfaction = clamp(satisfaction + 6, 5, 99);
              toastText = '1타 강사 특강 대성황! 3학년 변시 실력이 크게 올랐습니다.';
              toastTone = 'gold';
            } else {
              reputation = clamp(reputation + 1, 10, 100);
              satisfaction = clamp(satisfaction - 7, 5, 99);
              toastText = '교수회 권위를 존중해 특강 청원을 반려했습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV09': // 검찰실무 대박 조짐
            if (choice === 'A') {
              budget -= 1200;
              addEventLog('검사 임용 특훈반 운영', -1200);
              temp = { ...temp, prosecutorBonusTemp: temp.prosecutorBonusTemp + 0.14 };
              toastText = '검사 특훈반 가동! 올해 신규 검사 임용 확률이 대폭 상승합니다.';
              toastTone = 'gold';
            } else {
              temp = { ...temp, prosecutorBonusTemp: temp.prosecutorBonusTemp + 0.04 };
              toastText = '자율 스터디로 검실 기세를 이어갑니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV10': // 명예의 전당 동문 기부
            if (choice === 'A') {
              reputation = clamp(reputation + 4, 10, 100);
              satisfaction = clamp(satisfaction + 10, 5, 99);
              students = students.map((s) => ({ ...s, stress: Math.max(5, s.stress - 8) }));
              toastText = `${modal.targetAlumniName ?? '동문'}의 기부금을 전액 장학금으로 환원했습니다!`;
              toastTone = 'gold';
            } else {
              budget += 8000;
              addEventLog(`${modal.targetAlumniName ?? '동문'} 발전기금 기탁`, 8000);
              toastText = '동문 발전기금 +8,000만 원을 학교 운영 예산으로 편입했습니다!';
              toastTone = 'emerald';
            }
            break;

          case 'EV11': // 교육부 적립금 특별 감사
            if (choice === 'A') {
              let recovered = 0;
              investments = investments.map((a) => {
                if (a.isHighRisk && a.ownedUnits > 0) {
                  recovered += a.ownedUnits * a.currentPrice;
                  return { ...a, ownedUnits: 0, avgBuyPrice: 0 };
                }
                return a;
              });
              budget = budget + recovered - 3000;
              addEventLog('교육부 감사 강제 매도 회수 및 과태료', recovered - 3000);
              auditRecent = false;
              toastText = '고위험 자산을 전량 회수하고 과태료 3,000만 원으로 감사를 종결했습니다.';
              toastTone = 'rose';
            } else {
              budget -= 5000;
              addEventLog('교육부 감사 대형로펌 선임비', -5000);
              if (Math.random() < 0.6) {
                auditRecent = false;
                toastText = '대형로펌 법적 대응 성공! 적립금 운용 무혐의 처분을 받았습니다.';
                toastTone = 'emerald';
              } else {
                temp = { ...temp, evalPenaltyNext: temp.evalPenaltyNext + 15 };
                reputation = clamp(reputation - 8, 10, 100);
                auditRecent = false;
                toastText = '법적 대응 실패! 다음 법전협 평가 -15점 감점 및 경고 처분!';
                toastTone = 'rose';
                if (budget < -20000) {
                  ending = {
                    type: 'DEFEAT',
                    reason: 'AUDIT',
                    title: '적립금 부실 운용 감사 적발 (원장 해임)',
                    description:
                      '고위험 투자 손실에 대한 교육부 특별 감사 소명에 실패하여 원장직에서 해임되었습니다.',
                    year: state.year,
                    calendarYear: state.calendarYear,
                  };
                }
              }
            }
            break;

          case 'EV12': // 미니 로스쿨 통폐합설
            if (choice === 'A') {
              budget -= 2500;
              addEventLog('통폐합 루머 반박 홍보 캠페인', -2500);
              reputation = clamp(reputation + 3, 10, 100);
              toastText = '적극적 언론 반박으로 루머를 잠재우고 명성을 높였습니다!';
              toastTone = 'emerald';
            } else {
              reputation = clamp(reputation - 3, 10, 100);
              temp = { ...temp, admissionRepMod: -5 };
              students = students.map((s) => ({
                ...s,
                studyPower: clamp(s.studyPower + 1.2, 10, 102),
              }));
              toastText = '루머를 성과로 정면 돌파합니다. 재학생들의 결속력이 높아졌습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV13': // 기말고사 변시형 vs 학설형
            if (choice === 'A') {
              temp = { ...temp, studyBoostMonths: 3, studyBoostAmount: 0.25 };
              satisfaction = clamp(satisfaction + 6, 5, 99);
              reputation = clamp(reputation - 1, 10, 100);
              toastText = '변시형 출제 전면 권고로 학생들의 수험 몰입도가 높아졌습니다!';
              toastTone = 'emerald';
            } else {
              reputation = clamp(reputation + 2, 10, 100);
              satisfaction = clamp(satisfaction - 6, 5, 99);
              students = students.map((s) => ({ ...s, stress: clamp(s.stress + 4, 0, 100) }));
              toastText = '교수 출제 재량권을 존중해 학술적 권위를 지켰습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV14': // 2학년 대형로펌 여름 인턴 컨펌 대란
            if (choice === 'A') {
              budget -= 800;
              addEventLog('대형로펌 인턴 모의면접 캠프', -800);
              temp = { ...temp, bigLawBonusTemp: temp.bigLawBonusTemp + 0.06 };
              students = students.map((s) =>
                s.grade === 2 ? { ...s, studyPower: clamp(s.studyPower + 1.5, 10, 102) } : s
              );
              toastText = '전관 교수진 모의면접 캠프 대성황! 빅펌 실무 역량이 올라갔습니다.';
              toastTone = 'gold';
            } else {
              satisfaction = clamp(satisfaction + 2, 5, 99);
              toastText = '인턴 자소서 가이드북을 배포해 2학년들을 지원했습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV15': // 학점 비율 완화 청원
            if (choice === 'A') {
              satisfaction = clamp(satisfaction + 8, 5, 99);
              reputation = clamp(reputation - 2, 10, 100);
              students = students.map((s) => ({ ...s, stress: Math.max(5, s.stress - 7) }));
              toastText = 'A학점 비율을 소폭 완화해 학내 불만을 달랬습니다.';
              toastTone = 'emerald';
            } else {
              reputation = clamp(reputation + 2, 10, 100);
              satisfaction = clamp(satisfaction - 7, 5, 99);
              students = students.map((s) => ({ ...s, stress: clamp(s.stress + 5, 0, 100) }));
              toastText = '엄격한 상대평가 원칙을 고수해 대외 신뢰도를 높였습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV16': // 열람실 에어컨 온도 내전
            if (choice === 'A') {
              budget -= 1200;
              addEventLog('열람실 구역별 냉방 분리 시공', -1200);
              satisfaction = clamp(satisfaction + 8, 5, 99);
              students = students.map((s) => ({ ...s, stress: Math.max(5, s.stress - 6) }));
              toastText = '강냉이 구역과 온화 구역을 분리 시공해 온도 내전이 평화롭게 종결되었습니다!';
              toastTone = 'emerald';
            } else {
              satisfaction = clamp(satisfaction - 4, 5, 99);
              toastText = '24도 고정 조치에 강냉이파와 담요파 모두 아쉬움을 표했습니다.';
              toastTone = 'rose';
            }
            break;

          case 'EV17': // 가인 법정변론 경연대회 결선 진출
            if (choice === 'A') {
              budget -= 1000;
              addEventLog('가인 법정변론 결선 합숙 지원', -1000);
              reputation = clamp(reputation + 4, 10, 100);
              temp = { ...temp, bigLawBonusTemp: temp.bigLawBonusTemp + 0.04 };
              toastText = '가인 법정변론대회 우수상 쾌거! 전국 법조계에 학교 이름을 알렸습니다!';
              toastTone = 'gold';
            } else {
              budget -= 200;
              addEventLog('가인 법정변론팀 격려금', -200);
              reputation = clamp(reputation + 1, 10, 100);
              toastText = '변론팀에 격려금을 전달해 소중한 실무 경험을 응원했습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV18': // 지자체 지역인재 장학 협약
            if (choice === 'A') {
              budget += 4000;
              addEventLog('지자체 지역인재 법률클리닉 지원금', 4000);
              reputation = clamp(reputation + 2, 10, 100);
              students = students.map((s) => ({ ...s, stress: clamp(s.stress + 4, 0, 100) }));
              toastText = '지자체 협약으로 발전기금 +4,000만 원과 지역 평판을 확보했습니다!';
              toastTone = 'emerald';
            } else {
              students = students.map((s) => ({ ...s, stress: Math.max(5, s.stress - 3) }));
              toastText = '수험 집중을 위해 협약을 정중히 사양했습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV19': // 신입생 법전 & CBT 거치대 웰컴키트
            if (choice === 'A') {
              budget -= 900;
              addEventLog('1학년 최신 법전 및 CBT 거치대 선물', -900);
              satisfaction = clamp(satisfaction + 6, 5, 99);
              students = students.map((s) =>
                s.grade === 1 ? { ...s, transferRisk: Math.max(0, s.transferRisk - 12) } : s
              );
              toastText = '신입생 전원 웰컴키트 증정! 1학년 소속감이 커지고 반수 위험이 줄었습니다.';
              toastTone = 'emerald';
            } else {
              satisfaction = clamp(satisfaction - 2, 5, 99);
              toastText = '선배들의 중고 법전 물려주기 캠페인으로 대체했습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV20': // 변시 D-100 원장실 커피차 출동
            if (choice === 'A') {
              budget -= 800;
              addEventLog('변시 D-100 원장실 커피차 및 야식', -800);
              satisfaction = clamp(satisfaction + 7, 5, 99);
              students = students.map((s) =>
                s.grade === 3
                  ? {
                      ...s,
                      stress: Math.max(5, s.stress - 18),
                      studyPower: clamp(s.studyPower + 1.8, 10, 102),
                    }
                  : s
              );
              toastText = '원장님의 프리미엄 커피차에 3학년 열람실이 감동으로 물들었습니다!';
              toastTone = 'gold';
            } else {
              students = students.map((s) =>
                s.grade === 3 ? { ...s, stress: Math.max(5, s.stress - 2) } : s
              );
              toastText = '정문에 응원 현수막을 걸어 수험생들을 격려했습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV21': // 졸업생 사내변호사 실무 멘토링 데이
            if (choice === 'A') {
              budget -= 600;
              addEventLog('졸업생 변호사 멘토링 데이 개최', -600);
              satisfaction = clamp(satisfaction + 5, 5, 99);
              reputation = clamp(reputation + 1, 10, 100);
              students = students.map((s) => ({
                ...s,
                studyPower: clamp(s.studyPower + 1.5, 10, 102),
              }));
              toastText = '현직 동문 실무 특강 대성황! 전교생의 기록형 감각이 한층 올라갔습니다.';
              toastTone = 'emerald';
            } else {
              students = students.map((s) => ({ ...s, stress: Math.max(5, s.stress - 4) }));
              toastText = '소규모 간담회로 재학생들의 진로 고민을 나눴습니다.';
              toastTone = 'sky';
            }
            break;

          case 'EV22': // 열람실 24시간 심야 개방 청원
            if (choice === 'A') {
              budget -= 1000;
              addEventLog('열람실 24시간 심야 개방 운영비', -1000);
              temp = { ...temp, studyBoostMonths: 3, studyBoostAmount: 0.28 };
              satisfaction = clamp(satisfaction + 6, 5, 99);
              toastText = '열람실 24시간 심야 개방 승인! 밤샘 수험생들의 환호가 터졌습니다.';
              toastTone = 'emerald';
            } else {
              students = students.map((s) => ({ ...s, stress: Math.max(5, s.stress - 5) }));
              satisfaction = clamp(satisfaction - 4, 5, 99);
              toastText = '자정 폐관 원칙을 지켜 수험생들의 기본 수면 시간을 확보했습니다.';
              toastTone = 'sky';
            }
            break;
        }

        news.unshift(`📰 [학사 이벤트] ${modal.title}: ${toastText}`);
        playSfx(toastTone === 'rose' ? 'alert' : 'coin', state.soundEnabled);

        set({
          budget: Math.round(budget),
          reputation,
          satisfaction,
          students,
          professors,
          investments,
          tempModifiers: temp,
          ending,
          auditTriggeredRecently: auditRecent,
          activeModal: null,
          financialLogs: logs.slice(0, 40),
          newsFeed: news.slice(0, 24),
          toastMessage: { text: toastText, tone: toastTone, id: Date.now() },
        });
      },

      dismissToast: () => set({ toastMessage: null }),
      dismissCelebration: () => set({ celebration: null }),

      // =========================================================================
      // 원장 개입 액션
      // =========================================================================
      counselStudent: (studentId) => {
        const state = get();
        if (state.deanAp < 1) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: '원장 AP가 부족합니다. (3월, 9월 학기 초 충전)',
              tone: 'rose',
              id: Date.now(),
            },
          });
          return;
        }
        const target = state.students.find((s) => s.id === studentId);
        if (!target) return;
        playSfx('counsel', state.soundEnabled);

        set({
          deanAp: state.deanAp - 1,
          students: state.students.map((s) =>
            s.id === studentId
              ? {
                  ...s,
                  transferRisk: Math.max(0, Math.round(s.transferRisk * 0.5)),
                  stress: Math.max(5, s.stress - 25),
                  counseledThisSemester: true,
                }
              : s
          ),
          toastMessage: {
            text: `☕ ${target.name} 학생 1:1 면담 완료! 반수 위험 -50%, 스트레스 -25 회복.`,
            tone: 'emerald',
            id: Date.now(),
          },
        });
      },

      grantSpecialScholarship: (studentId) => {
        const state = get();
        const COST = 500;
        const target = state.students.find((s) => s.id === studentId);
        if (!target) return;
        if (target.hasSpecialScholarship) return;
        if (state.budget < COST) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: { text: '예산이 부족합니다. (필요: 500만 원)', tone: 'rose', id: Date.now() },
          });
          return;
        }
        playSfx('coin', state.soundEnabled);

        set({
          budget: state.budget - COST,
          students: state.students.map((s) =>
            s.id === studentId
              ? {
                  ...s,
                  hasSpecialScholarship: true,
                  transferRisk: Math.min(s.transferRisk, 2),
                  stress: Math.max(5, s.stress - 15),
                }
              : s
          ),
          financialLogs: [
            makeLog(state.year, state.month, `${target.name} 원장 특별 장학금 지급`, -COST, 'SCHOLARSHIP'),
            ...state.financialLogs,
          ].slice(0, 40),
          toastMessage: {
            text: `🏅 ${target.name} 학생에게 특별 장학금(500만) 지급! 반수 이탈 봉쇄 및 성장률 +15%.`,
            tone: 'gold',
            id: Date.now(),
          },
        });
      },

      writeDeanRecommendation: (studentId) => {
        const state = get();
        if (state.deanAp < 1) return;
        const target = state.students.find((s) => s.id === studentId);
        if (!target || target.grade !== 3 || target.classRankPct > 25 || target.hasDeanRecommendation) {
          return;
        }
        playSfx('hire', state.soundEnabled);

        set({
          deanAp: state.deanAp - 1,
          students: state.students.map((s) =>
            s.id === studentId ? { ...s, hasDeanRecommendation: true } : s
          ),
          toastMessage: {
            text: `⚖️ ${target.name} 학생에게 원장 직인 추천서 발급 완료!`,
            tone: 'gold',
            id: Date.now(),
          },
        });
      },

      setGradExamOverride: (studentId, override) => {
        const state = get();
        const target = state.students.find((s) => s.id === studentId);
        if (!target || target.grade !== 3) return;
        playSfx('click', state.soundEnabled);

        set({
          students: state.students.map((s) =>
            s.id === studentId ? { ...s, gradExamOverride: override } : s
          ),
          toastMessage: {
            text:
              override === 'PASS'
                ? `✅ ${target.name} 학생을 졸시 개별 구제(응시 허가) 지정했습니다.`
                : override === 'HOLD'
                ? `🚫 ${target.name} 학생을 졸시 개별 유급 지정했습니다.`
                : `↩️ ${target.name} 학생의 졸시 개별 지정을 해제했습니다.`,
            tone: override === 'HOLD' ? 'rose' : 'emerald',
            id: Date.now(),
          },
        });
      },

      // =========================================================================
      // 경영 패널 1: 입시 & 등록금
      // =========================================================================
      setTuition: (amount) =>
        set({ tuitionPerSemester: clamp(Math.round(amount / 20) * 20, 480, 1100) }),

      setAdmissionWeights: (weights) => set({ admissionWeights: weights }),

      // =========================================================================
      // 경영 패널 2: 교수진 & 채용 가챠
      // =========================================================================
      runRecruitment: (tier) => {
        const state = get();
        const cfg = RECRUIT_TIERS.find((t) => t.tier === tier);
        if (!cfg) return;

        if (
          tier === 'HEADHUNT' &&
          state.rank > (cfg.unlockRank ?? 15) &&
          state.reputation < (cfg.unlockReputation ?? 50)
        ) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: `석좌교수 헤드헌팅은 전국 랭킹 ${cfg.unlockRank}위 이내 또는 명성 ${cfg.unlockReputation} 이상에서 해금됩니다.`,
              tone: 'rose',
              id: Date.now(),
            },
          });
          return;
        }

        if (state.budget < cfg.cost) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: `공고 비용이 부족합니다. (필요: ${formatManWon(cfg.cost)}원)`,
              tone: 'rose',
              id: Date.now(),
            },
          });
          return;
        }

        const candidates = rollRecruitCandidates(tier, state.professors);
        const hasSsr = candidates.some((c) => c.grade === 'SSR');
        playSfx(hasSsr ? 'ssr' : 'click', state.soundEnabled);

        set({
          budget: state.budget - cfg.cost,
          recruitCandidates: candidates,
          recruitTierUsed: tier,
          financialLogs: [
            makeLog(state.year, state.month, `${cfg.name} 실행`, -cfg.cost, 'RECRUIT'),
            ...state.financialLogs,
          ].slice(0, 40),
          toastMessage: {
            text: hasSsr
              ? `✨ 대박! [${cfg.name}]에서 SSR 전설급 교수 후보가 지원했습니다!`
              : `🎲 [${cfg.name}] 교수 후보 4명이 지원서를 제출했습니다.`,
            tone: hasSsr ? 'gold' : 'sky',
            id: Date.now(),
          },
        });
      },

      hireCandidate: (candidateId, replaceSlotIndex) => {
        const state = get();
        const candidate = state.recruitCandidates.find((c) => c.id === candidateId);
        if (!candidate) return;

        const unlockedSlots = getUnlockedProfessorSlots(state.facilities);
        const currentHired = state.professors.filter((p) => p !== null).length;

        let targetSlot: number;
        let severance = 0;
        let replacedName: string | null = null;

        if (replaceSlotIndex !== undefined) {
          const { start, count } = SUBJECT_SLOT_OFFSETS[candidate.subject];
          if (replaceSlotIndex < start || replaceSlotIndex >= start + count) return;
          const oldProf = state.professors[replaceSlotIndex];
          if (oldProf) {
            severance = Math.round(oldProf.annualSalary * 0.25);
            replacedName = oldProf.name;
          }
          targetSlot = replaceSlotIndex;
        } else {
          if (currentHired >= unlockedSlots) {
            playSfx('alert', state.soundEnabled);
            set({
              toastMessage: {
                text: `교수 슬롯(${currentHired}/${unlockedSlots})이 가득 찼습니다! [건축]에서 교수 연구실을 증축하거나 기존 교수를 교체하세요.`,
                tone: 'rose',
                id: Date.now(),
              },
            });
            return;
          }
          targetSlot = findEmptySlotForSubject(state.professors, candidate.subject);
          if (targetSlot === -1) {
            playSfx('alert', state.soundEnabled);
            set({
              toastMessage: {
                text: '해당 과목군 슬롯이 가득 찼습니다. 기존 교수를 교체 채용하세요.',
                tone: 'rose',
                id: Date.now(),
              },
            });
            return;
          }
        }

        const totalCost = candidate.signingBonus + severance;
        if (state.budget < totalCost) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: `계약금 예산이 부족합니다. (필요: ${formatManWon(totalCost)}원)`,
              tone: 'rose',
              id: Date.now(),
            },
          });
          return;
        }

        const nextProfs = [...state.professors];
        nextProfs[targetSlot] = candidate;

        const isSsr = candidate.grade === 'SSR';
        playSfx(isSsr ? 'ssr' : 'hire', state.soundEnabled);

        set({
          budget: state.budget - totalCost,
          professors: nextProfs,
          monthsSinceLastHire: 0,
          recruitCandidates: state.recruitCandidates.filter((c) => c.id !== candidateId),
          reputation: isSsr
            ? clamp(state.reputation + 4, 0, 100)
            : candidate.grade === 'S'
            ? clamp(state.reputation + 2, 0, 100)
            : state.reputation,
          celebration: isSsr
            ? {
                id: Date.now(),
                title: `👑 SSR 석좌교수 '${candidate.name}' 전격 영입!`,
                subtitle: `${candidate.title} (${candidate.subSubject}) 부임! 언론과 법조계가 들썩입니다.`,
                tone: 'gold',
              }
            : state.celebration,
          financialLogs: [
            makeLog(
              state.year,
              state.month,
              `${candidate.name} 교수(${candidate.grade}, ${candidate.subSubject}) 영입 계약금`,
              -totalCost,
              'RECRUIT'
            ),
            ...state.financialLogs,
          ].slice(0, 40),
          newsFeed: [
            `🏛️ [교수 임용] ${candidate.title} '${candidate.name}' 교수(${candidate.grade}등급, ${candidate.subSubject}) 전격 부임!`,
            ...state.newsFeed,
          ].slice(0, 24),
          toastMessage: {
            text: replacedName
              ? `✅ ${replacedName} 교수 교체 -> ${candidate.name} 교수(${candidate.grade}) 임용 완료!`
              : `✅ ${candidate.name} 교수(${candidate.grade}, ${candidate.subSubject}) 임용 완료!`,
            tone: isSsr || candidate.grade === 'S' ? 'gold' : 'emerald',
            id: Date.now(),
          },
        });
      },

      dismissProfessor: (slotIndex) => {
        const state = get();
        const prof = state.professors[slotIndex];
        if (!prof) return;
        const severance = Math.round(prof.annualSalary * 0.25);
        if (state.budget < severance) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: `해임 위약금(${formatManWon(severance)}원)이 부족합니다.`,
              tone: 'rose',
              id: Date.now(),
            },
          });
          return;
        }
        playSfx('click', state.soundEnabled);

        const nextProfs = [...state.professors];
        nextProfs[slotIndex] = null;

        set({
          budget: state.budget - severance,
          professors: nextProfs,
          financialLogs: [
            makeLog(state.year, state.month, `${prof.name} 교수 해임 위약금`, -severance, 'RECRUIT'),
            ...state.financialLogs,
          ].slice(0, 40),
          toastMessage: {
            text: `${prof.name} 교수가 퇴임했습니다. (위약금 ${formatManWon(severance)}원)`,
            tone: 'sky',
            id: Date.now(),
          },
        });
      },

      clearCandidates: () => set({ recruitCandidates: [], recruitTierUsed: null }),

      // =========================================================================
      // 경영 패널 3: 캠퍼스 건축 & 직접 배치 / 업그레이드 / 철거
      // =========================================================================
      setPlacingFacility: (type) => {
        playSfx('click', get().soundEnabled);
        set((s) => ({
          placingFacilityType: type,
          movingFacilityId: null,
          mainView: type ? 'CAMPUS' : s.mainView,
          mobileShowManagement: type ? false : s.mobileShowManagement,
        }));
      },

      setMovingFacility: (facilityId) => {
        playSfx('click', get().soundEnabled);
        set((s) => ({
          movingFacilityId: facilityId,
          placingFacilityType: null,
          mainView: facilityId ? 'CAMPUS' : s.mainView,
          mobileShowManagement: facilityId ? false : s.mobileShowManagement,
        }));
      },

      moveFacilityTo: (facilityId, gridX, gridY) => {
        const state = get();
        const fac = state.facilities.find((f) => f.id === facilityId);
        if (!fac) return false;
        if (!canPlaceFacilityAt(state.gridSize, state.facilities, fac.type, gridX, gridY, fac.id)) {
          playSfx('alert', state.soundEnabled);
          return false;
        }
        playSfx('build', state.soundEnabled);
        const spec = FACILITY_SPECS[fac.type];
        set({
          facilities: state.facilities.map((f) =>
            f.id === facilityId ? { ...f, gridX, gridY } : f
          ),
          movingFacilityId: null,
          toastMessage: {
            text: `📦 ${spec.name} 위치 이동 완료!`,
            tone: 'sky',
            id: Date.now(),
          },
        });
        return true;
      },

      placeFacilityAt: (type, gridX, gridY) => {
        const state = get();
        const spec = FACILITY_SPECS[type];
        if (state.budget < spec.buildCost) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: `건축 예산이 부족합니다. (필요: ${formatManWon(spec.buildCost)}원)`,
              tone: 'rose',
              id: Date.now(),
            },
          });
          return false;
        }
        if (type === 'PROF_OFFICE') {
          const offices = state.facilities.filter((f) => f.type === 'PROF_OFFICE').length;
          if (offices >= 10) {
            set({
              toastMessage: {
                text: '교수 연구실은 최대 10개(20슬롯)까지 건축 가능합니다.',
                tone: 'sky',
                id: Date.now(),
              },
            });
            return false;
          }
        }
        if (!canPlaceFacilityAt(state.gridSize, state.facilities, type, gridX, gridY)) {
          playSfx('alert', state.soundEnabled);
          return false;
        }

        playSfx('build', state.soundEnabled);
        const newFacility = {
          id: `fac-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          type,
          gridX,
          gridY,
          level: 1 as const,
        };

        set({
          budget: state.budget - spec.buildCost,
          facilities: [...state.facilities, newFacility],
          monthsSinceLastBuild: 0,
          placingFacilityType: null,
          financialLogs: [
            makeLog(state.year, state.month, `${spec.name} 신축`, -spec.buildCost, 'BUILD'),
            ...state.financialLogs,
          ].slice(0, 40),
          newsFeed: [`🏗️ [캠퍼스 확충] 신규 ${spec.name} 준공 완료!`, ...state.newsFeed].slice(0, 24),
          toastMessage: {
            text: `🏗️ ${spec.name} 배치 완료!`,
            tone: 'emerald',
            id: Date.now(),
          },
        });
        return true;
      },

      buildFacility: (type) => {
        const state = get();
        const spec = FACILITY_SPECS[type];
        const pos = findOpenPlacement(state.gridSize, state.facilities, spec.width, spec.height);
        if (!pos) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: `캠퍼스 부지(${state.gridSize}x${state.gridSize})에 빈 공간이 부족합니다. 부지를 확장해 주세요.`,
              tone: 'rose',
              id: Date.now(),
            },
          });
          return;
        }
        get().placeFacilityAt(type, pos.gridX, pos.gridY);
      },

      upgradeFacility: (facilityId) => {
        const state = get();
        const fac = state.facilities.find((f) => f.id === facilityId);
        if (!fac || fac.level >= 3) return;
        const spec = FACILITY_SPECS[fac.type];
        const upgradeCost = Math.round(spec.buildCost * (fac.level === 1 ? 0.75 : 1.1));
        if (state.budget < upgradeCost) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: `업그레이드 비용이 부족합니다. (필요: ${formatManWon(upgradeCost)}원)`,
              tone: 'rose',
              id: Date.now(),
            },
          });
          return;
        }
        playSfx('build', state.soundEnabled);

        set({
          budget: state.budget - upgradeCost,
          monthsSinceLastBuild: 0,
          facilities: state.facilities.map((f) =>
            f.id === facilityId ? { ...f, level: (f.level + 1) as 1 | 2 | 3 } : f
          ),
          financialLogs: [
            makeLog(state.year, state.month, `${spec.name} Lv.${fac.level + 1} 리모델링`, -upgradeCost, 'BUILD'),
            ...state.financialLogs,
          ].slice(0, 40),
          toastMessage: {
            text: `✨ ${spec.name} Lv.${fac.level + 1} 리모델링 완료!`,
            tone: 'gold',
            id: Date.now(),
          },
        });
      },

      demolishFacility: (facilityId) => {
        const state = get();
        const fac = state.facilities.find((f) => f.id === facilityId);
        if (!fac) return;

        if (fac.type === 'PROF_OFFICE') {
          const remainingSlots = getUnlockedProfessorSlots(
            state.facilities.filter((f) => f.id !== facilityId)
          );
          const hiredCount = state.professors.filter((p) => p !== null).length;
          if (hiredCount > remainingSlots) {
            playSfx('alert', state.soundEnabled);
            set({
              toastMessage: {
                text: '재직 중인 교수가 사용 중인 연구실은 철거할 수 없습니다.',
                tone: 'rose',
                id: Date.now(),
              },
            });
            return;
          }
        }

        const spec = FACILITY_SPECS[fac.type];
        const refund = Math.round(spec.buildCost * 0.5);
        playSfx('click', state.soundEnabled);

        set({
          budget: state.budget + refund,
          facilities: state.facilities.filter((f) => f.id !== facilityId),
          financialLogs: [
            makeLog(state.year, state.month, `${spec.name} 철거 환급(50%)`, refund, 'BUILD'),
            ...state.financialLogs,
          ].slice(0, 40),
          toastMessage: {
            text: `🧱 ${spec.name} 철거 완료 (+${formatManWon(refund)}원 환급)`,
            tone: 'sky',
            id: Date.now(),
          },
        });
      },

      expandCampusGrid: () => {
        const state = get();
        if (state.gridSize >= 24) return;
        const nextSize = state.gridSize + 4;
        const cost = state.gridSize === 12 ? 15000 : state.gridSize === 16 ? 30000 : 50000;
        if (state.budget < cost) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: `부지 확장 비용이 부족합니다. (필요: ${formatManWon(cost)}원)`,
              tone: 'rose',
              id: Date.now(),
            },
          });
          return;
        }
        playSfx('build', state.soundEnabled);

        set({
          budget: state.budget - cost,
          gridSize: nextSize,
          monthsSinceLastBuild: 0,
          financialLogs: [
            makeLog(state.year, state.month, `캠퍼스 부지 확장 (${nextSize}x${nextSize})`, -cost, 'BUILD'),
            ...state.financialLogs,
          ].slice(0, 40),
          toastMessage: {
            text: `🗺️ 캠퍼스 부지가 ${nextSize}×${nextSize} 타일로 확장되었습니다!`,
            tone: 'gold',
            id: Date.now(),
          },
        });
      },

      // =========================================================================
      // 경영 패널 4: 학사 & 변시 정책
      // =========================================================================
      updatePolicy: (key, value) => {
        playSfx('click', get().soundEnabled);
        set((s) => ({
          policies: { ...s.policies, [key]: value },
        }));
      },

      // =========================================================================
      // 경영 패널 5: 발전기금 투자
      // =========================================================================
      buyInvestment: (assetId, units) => {
        const state = get();
        const asset = state.investments.find((a) => a.id === assetId);
        if (!asset || units <= 0) return;
        const totalCost = asset.currentPrice * units;
        if (state.budget < totalCost) {
          playSfx('alert', state.soundEnabled);
          set({
            toastMessage: {
              text: `매수 예산이 부족합니다. (필요: ${formatManWon(totalCost)}원)`,
              tone: 'rose',
              id: Date.now(),
            },
          });
          return;
        }
        playSfx('coin', state.soundEnabled);

        set({
          budget: state.budget - totalCost,
          investments: state.investments.map((a) => {
            if (a.id !== assetId) return a;
            const newUnits = a.ownedUnits + units;
            const newAvg = Math.round((a.ownedUnits * a.avgBuyPrice + totalCost) / newUnits);
            return { ...a, ownedUnits: newUnits, avgBuyPrice: newAvg };
          }),
          financialLogs: [
            makeLog(
              state.year,
              state.month,
              `[투자 매수] ${asset.name} ${units}${asset.unitLabel}`,
              -totalCost,
              'INVEST'
            ),
            ...state.financialLogs,
          ].slice(0, 40),
        });
      },

      sellInvestment: (assetId, units) => {
        const state = get();
        const asset = state.investments.find((a) => a.id === assetId);
        if (!asset || units <= 0 || asset.ownedUnits < units) return;
        const proceeds = asset.currentPrice * units;
        playSfx('coin', state.soundEnabled);

        set({
          budget: state.budget + proceeds,
          investments: state.investments.map((a) => {
            if (a.id !== assetId) return a;
            const rem = a.ownedUnits - units;
            return { ...a, ownedUnits: rem, avgBuyPrice: rem === 0 ? 0 : a.avgBuyPrice };
          }),
          financialLogs: [
            makeLog(
              state.year,
              state.month,
              `[투자 매도] ${asset.name} ${units}${asset.unitLabel}`,
              proceeds,
              'INVEST'
            ),
            ...state.financialLogs,
          ].slice(0, 40),
        });
      },

      resetGame: (customSchoolName) => {
        const soundOn = get().soundEnabled;
        const fresh = createFreshGameState(customSchoolName ?? get().schoolName, 'TITLE');
        set({ ...fresh, soundEnabled: soundOn, hasSavedGame: false });
      },
    }),
    {
      name: 'law-school-tycoon-save-v2',
      version: 3,
      migrate: (persistedState: unknown, version: number): Partial<GameState> => {
        const st = persistedState as Partial<GameState> | undefined;
        if (!st) return {};
        if (version < 3) {
          // 구 5종 투자 포트폴리오 보유액 현금 환산 후 신규 12종(채권3/주식5/부동산4)으로 업그레이드
          const oldInv = Array.isArray(st.investments) ? st.investments : [];
          const refund = oldInv.reduce(
            (acc, a) => acc + (a.ownedUnits ?? 0) * (a.currentPrice ?? 0),
            0
          );
          return {
            ...st,
            budget: (st.budget ?? 35000) + refund,
            investments: INITIAL_INVESTMENTS.map((a) => ({
              ...a,
              priceHistory: [...a.priceHistory],
            })),
          };
        }
        return st;
      },
      partialize: (state): Partial<GameState> => {
        const {
          toastMessage: _t,
          celebration: _c,
          placingFacilityType: _p,
          movingFacilityId: _m,
          mobileShowManagement: _mm,
          ...persisted
        } = state;
        return persisted;
      },
    }
  )
);
