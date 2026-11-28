export type MainViewMode = 'CAMPUS' | 'ROSTER' | 'HALL_OF_FAME';

export type ManagementTab =
  | 'ADMISSIONS'
  | 'FACULTY'
  | 'BUILD'
  | 'POLICY'
  | 'FINANCE'
  | 'RANKING'
  | null;

export type SubjectGroup = 'CIVIL' | 'CRIMINAL' | 'PUBLIC' | 'ELECTIVE';

/** 과목군별 최대 교수 슬롯 상수 (총 20슬롯: 민9, 형5, 공4, 선2) */
export const SUBJECT_SLOT_CAPS: Record<SubjectGroup, number> = {
  CIVIL: 9,
  CRIMINAL: 5,
  PUBLIC: 4,
  ELECTIVE: 2,
};

export const SUBJECT_SLOT_OFFSETS: Record<SubjectGroup, { start: number; count: number }> = {
  CIVIL: { start: 0, count: 9 },
  CRIMINAL: { start: 9, count: 5 },
  PUBLIC: { start: 14, count: 4 },
  ELECTIVE: { start: 18, count: 2 },
};

export const SUBJECT_GROUP_LABELS: Record<SubjectGroup, string> = {
  CIVIL: '민사법',
  CRIMINAL: '형사법',
  PUBLIC: '공법',
  ELECTIVE: '선택법',
};

export type ProfGrade = 'C' | 'B' | 'A' | 'S' | 'SSR';
export type ProfOrigin = 'PRACTITIONER' | 'SCHOLAR';
export type RecruitTier = 'STANDARD' | 'SPECIAL' | 'HEADHUNT';

export type UndergradTier =
  | 'SKY_KAIST'
  | 'YK'
  | 'SSHY'
  | 'JKWS'
  | 'LOCAL_NAT'
  | 'SELF'
  | 'OVERSEAS';

export type SpecialTrait =
  | 'NONE'
  | 'CPA'
  | 'PATENT_ATTY'
  | 'DEV_ENG'
  | 'MED_PHARM'
  | 'LAW_MAJOR'
  | 'CORP_PUBLIC';

export type SupernovaArchetype =
  | 'DAEBUP_CLERK'
  | 'BIGLAW_CPA'
  | 'BAR_TOP_SCORER'
  | 'EX_SASI';

export type OutputCareer =
  | 'DAEBUP_CLERK'
  | 'CLERK'
  | 'PROSECUTOR'
  | 'BIG_LAW'
  | 'PUBLIC_CONST'
  | 'GENERAL_LAW';

export type FacilityType =
  | 'STUDY_ROOM'
  | 'MEDIUM_LECTURE_HALL'
  | 'LECTURE_HALL'
  | 'PROF_OFFICE'
  | 'MOOT_COURT'
  | 'SLEEP_LOUNGE'
  | 'GROUP_STUDY'
  | 'COPY_ROOM'
  | 'CAFE_LOUNGE'
  | 'CBT_LAB'
  | 'LAW_LIBRARY';

export interface FacilitySpec {
  type: FacilityType;
  name: string;
  shortName: string;
  width: number;
  height: number;
  buildCost: number;
  monthlyMaintenance: number;
  color: string;
  accentColor: string;
  summary: string;
  effects: {
    studentCapacity?: number;
    lectureCapacity?: number;
    profSlots?: number;
    studyBonus?: number;
    outputBonus?: number;
    stressRelief?: number;
    cbtBonus?: number;
    infraScore?: number;
    satisfaction?: number;
    monthlyRevenue?: number;
  };
}

export interface SynergyBadge {
  id: string;
  facilityId: string;
  label: string;
  description: string;
  positive: boolean;
  bonusStudy?: number;
  bonusOutput?: number;
}

export interface Student {
  id: string;
  name: string;
  cohortYear: number;
  cohortNumber: number;
  grade: 1 | 2 | 3 | 'NSU';
  barAttempts: number;
  undergrad: UndergradTier;
  undergradGpa: number;
  leetScore: number;
  trait: SpecialTrait;
  supernova?: SupernovaArchetype;

  studyPower: number;
  lawGpa: number;
  classRankPct: number;
  mockScores: {
    june?: number;
    august?: number;
    october?: number;
  };
  stress: number;
  transferRisk: number;

  hasSpecialScholarship: boolean;
  hasDeanRecommendation: boolean;
  counseledThisSemester: boolean;
  gradExamOverride?: 'PASS' | 'HOLD';
  heldBackForGradExam?: boolean;
  avatarSeed: number;
}

export interface PendingBarCandidate {
  student: Student;
  barScore: number;
  passed: boolean;
  isFirstAttempt: boolean;
}

export interface AlumniRecord {
  id: string;
  name: string;
  cohortNumber: number;
  gradYear: number;
  undergrad: UndergradTier;
  trait: SpecialTrait;
  supernova?: SupernovaArchetype;
  finalLawGpa: number;
  barExamScore: number;
  career: OutputCareer;
  organization: string;
  totalDonated: number;
}

export interface Professor {
  id: string;
  name: string;
  subject: SubjectGroup;
  subSubject: string;
  grade: ProfGrade;
  origin: ProfOrigin;
  title: string;
  almaMater: 'SNU' | 'SKY' | 'LOCAL' | 'OVERSEAS';
  stats: {
    barSuitability: number;
    outputPower: number;
    researchScore: number;
    studentLikability: number;
  };
  tags: string[];
  annualSalary: number;
  signingBonus: number;
}

export interface PlacedFacility {
  id: string;
  type: FacilityType;
  gridX: number;
  gridY: number;
  level: 1 | 2 | 3;
}

export interface PolicySettings {
  antiTransferLevel: 0 | 1 | 2;
  deanPatrol: boolean;
  professorMentoring: boolean;
  gradExamCut: 'LENIENT' | 'STANDARD' | 'STRICT';
  privateLectureSupport: boolean;
  eliteTrackActive: boolean;
}

export type InvestmentCategory = 'BOND' | 'STOCK' | 'REAL_ESTATE';

export interface InvestmentAsset {
  id: string;
  name: string;
  category: InvestmentCategory;
  subLabel: string;
  unitLabel: string;
  currentPrice: number;
  priceHistory: number[];
  volatility: number;
  drift: number;
  annualYieldRate: number;
  isHighRisk?: boolean;
  ownedUnits: number;
  avgBuyPrice: number;
}

export interface RivalSchool {
  id: string;
  name: string;
  region: string;
  quota: number;
  barPassRate: number;
  outputScore: number;
  reputation: number;
  totalScore: number;
  isPlayer?: boolean;
}

export interface AnnualReport {
  year: number;
  calendarYear: number;
  barExamPassRate: number;
  cohortPassRate: number;
  barCutoff: number;
  totalExaminees: number;
  totalPassed: number;
  outputs: Record<OutputCareer, number>;
  evalGrade?: 'S' | 'A' | 'B' | 'C' | 'D';
  evalScore?: number;
  quotaDelta?: number;
}

export interface AdmissionModalData {
  kind: 'ADMISSION';
  year: number;
  calendarYear: number;
  cohortNumber: number;
  admittedCount: number;
  avgLeet: number;
  avgGpa: number;
  qualityScore: number;
  traitCounts: Partial<Record<SpecialTrait, number>>;
  supernovas: Student[];
  graduatedCount: number;
  heldBackCount: number;
  isFirstOpening?: boolean;
}

export interface BarExamModalData {
  kind: 'BAR_EXAM';
  year: number;
  calendarYear: number;
  cutoff: number;
  totalExaminees: number;
  totalPassed: number;
  passRate: number;
  cohortPassRate: number;
  firstAttemptCount: number;
  firstAttemptPassed: number;
  fiveFailCount: number;
  outputs: Record<OutputCareer, number>;
  newHallOfFame: AlumniRecord[];
  topScorer?: { name: string; score: number; organization: string };
}

export interface EvaluationModalData {
  kind: 'EVALUATION';
  year: number;
  calendarYear: number;
  totalScore: number;
  breakdown: {
    barPerformance: number;
    outputPrestige: number;
    infraFaculty: number;
    researchWelfare: number;
  };
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  previousQuota: number;
  newQuota: number;
  quotaDelta: number;
  govGrant: number;
  newRank: number;
  previousRank: number;
  comment: string;
}

export interface TransferModalData {
  kind: 'TRANSFER';
  year: number;
  calendarYear: number;
  departedStudents: { name: string; leetScore: number; undergrad: UndergradTier; isSupernova: boolean }[];
  defendedCount: number;
}

export interface RandomEventModalData {
  kind: 'RANDOM_EVENT';
  eventId: string;
  title: string;
  badge: string;
  description: string;
  choiceA: {
    label: string;
    detail: string;
  };
  choiceB: {
    label: string;
    detail: string;
  };
  targetStudentId?: string;
  targetProfessorSlot?: number;
  targetAlumniName?: string;
}

export interface AdvisorModalData {
  kind: 'ADVISOR';
  advisorId: 'FACULTY' | 'FACILITY' | 'TRANSFER' | 'STRESS' | 'GRAD_EXAM';
  title: string;
  subtitle: string;
  message: string;
  primaryLabel: string;
  targetView?: MainViewMode;
  targetTab?: ManagementTab;
}

export type ActiveModal =
  | AdmissionModalData
  | BarExamModalData
  | EvaluationModalData
  | TransferModalData
  | RandomEventModalData
  | AdvisorModalData
  | null;

export interface TempModifiers {
  studyBoostMonths: number;
  studyBoostAmount: number;
  cbtBonusPerm: number;
  bigLawBonusTemp: number;
  prosecutorBonusTemp: number;
  evalPenaltyNext: number;
  admissionRepMod: number;
}

export type OnboardingPhase = 'TITLE' | 'NAMING' | 'TUTORIAL' | 'PLAYING';

export type EndingState =
  | null
  | {
      type: 'VICTORY';
      year: number;
      calendarYear: number;
      quota: number;
      rank: number;
      alumniCount: number;
    }
  | {
      type: 'DEFEAT';
      reason: 'BANKRUPTCY' | 'REVOKED_D' | 'REVOKED_PASS' | 'DISMISSED' | 'AUDIT';
      title: string;
      description: string;
      year: number;
      calendarYear: number;
    };

export interface CelebrationPayload {
  id: number;
  title: string;
  subtitle: string;
  tone: 'gold' | 'emerald' | 'purple';
}

export interface FinancialLogEntry {
  id: string;
  year: number;
  month: number;
  label: string;
  amount: number;
  category:
    | 'TUITION'
    | 'GRANT'
    | 'DONATION'
    | 'SALARY'
    | 'MAINTENANCE'
    | 'RECRUIT'
    | 'BUILD'
    | 'POLICY'
    | 'SCHOLARSHIP'
    | 'INVEST'
    | 'EVENT';
}

export interface GameState {
  onboardingPhase: OnboardingPhase;
  hasSavedGame: boolean;
  soundEnabled: boolean;
  endlessMode: boolean;
  ending: EndingState;
  celebration: CelebrationPayload | null;

  year: number;
  calendarYear: number;
  month: number;
  tickProgress: number;
  speed: 0 | 1 | 2 | 4;
  previousSpeed: 1 | 2 | 4;
  schoolName: string;
  budget: number;
  deanAp: number;
  maxDeanAp: number;
  quota: number;
  reputation: number;
  satisfaction: number;
  rank: number;
  latestBarPassRate: number;
  latestCohortPassRate: number;
  latestOutputScore: number;
  consecutiveDGrades: number;
  bankruptMonths: number;
  nextCohortNumber: number;

  // 경영 활동 추적 (어드바이저 안내 모달용)
  monthsSinceLastHire: number;
  monthsSinceLastBuild: number;
  monthsSinceLastEvent: number;
  advisorCooldownMonths: number;
  recentEventIds: string[];
  auditTriggeredRecently: boolean;
  tempModifiers: TempModifiers;

  tuitionPerSemester: number;
  admissionWeights: {
    leet: number;
    gpa: number;
    qualitative: number;
  };

  gridSize: number;
  facilities: PlacedFacility[];
  placingFacilityType: FacilityType | null;
  movingFacilityId: string | null;
  professors: (Professor | null)[];
  recruitCandidates: Professor[];
  recruitTierUsed: RecruitTier | null;

  students: Student[];
  pendingBarCandidates: PendingBarCandidate[];
  pendingBarYear: number | null;
  alumniHallOfFame: AlumniRecord[];
  totalAlumniCount: number;
  totalFiveFailCount: number;

  policies: PolicySettings;
  investments: InvestmentAsset[];
  rivals: RivalSchool[];
  history: AnnualReport[];
  financialLogs: FinancialLogEntry[];

  mainView: MainViewMode;
  mobileShowManagement: boolean;
  activeManagementTab: ManagementTab;
  selectedStudentId: string | null;
  activeModal: ActiveModal;
  newsFeed: string[];
  toastMessage: { text: string; tone: 'gold' | 'emerald' | 'rose' | 'sky'; id: number } | null;
}
