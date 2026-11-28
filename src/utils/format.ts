import type {
  OutputCareer,
  ProfGrade,
  SpecialTrait,
  SupernovaArchetype,
  UndergradTier,
} from '../types/game';

/** 만원 단위 숫자를 한국어 금액 문자열로 포맷 (예: 42500 -> "4억 2,500만") */
export function formatManWon(amount: number, showSign = false): string {
  const sign = amount < 0 ? '-' : showSign && amount > 0 ? '+' : '';
  const abs = Math.round(Math.abs(amount));
  if (abs === 0) return '0원';
  const eok = Math.floor(abs / 10000);
  const man = abs % 10000;
  if (eok > 0 && man > 0) {
    return `${sign}${eok.toLocaleString('ko-KR')}억 ${man.toLocaleString('ko-KR')}만`;
  }
  if (eok > 0) {
    return `${sign}${eok.toLocaleString('ko-KR')}억`;
  }
  return `${sign}${man.toLocaleString('ko-KR')}만`;
}

export const UNDERGRAD_LABELS: Record<UndergradTier, string> = {
  SKY_KAIST: '설카포',
  YK: '연고',
  SSHY: '서성한',
  JKWS: '중경외시',
  LOCAL_NAT: '지거국',
  SELF: '자교',
  OVERSEAS: '해외대',
};

export const TRAIT_LABELS: Record<SpecialTrait, string> = {
  NONE: '쌩신입',
  CPA: 'CPA',
  PATENT_ATTY: '변리사',
  DEV_ENG: '개발자/이공계',
  MED_PHARM: '의사/약사',
  LAW_MAJOR: '법학사',
  CORP_PUBLIC: '공직/대기업',
};

export const TRAIT_DESCRIPTIONS: Record<SpecialTrait, string> = {
  NONE: '학부 졸업 직후 진학. 성장 속도 무난, 고LEET 시 반수 위험 주의.',
  CPA: '빅펌(조세/기업자문) 진출 확률 +25%, 졸업 후 발전기금 기부 확률↑.',
  PATENT_ATTY: '빅펌(지재권) 진출 확률 +22%, 특허법원 로클럭 가산점.',
  DEV_ENG: '빅펌(IT/AI/지재) 진출 확률 +15%, CBT 적응력 +30점.',
  MED_PHARM: '의료/제약 전문 빅펌 확률 +25%, 입학 시 언론 홍보(명성 +1).',
  LAW_MAJOR: '1학년 초기 법학 실력 대폭↑, 같은 학년 동기 공부 효율 +3%(스터디 리더).',
  CORP_PUBLIC: '스트레스 저항 +20%, 반수 이탈 위험 거의 0%, 공직 아웃풋↑.',
};

export const SUPERNOVA_LABELS: Record<SupernovaArchetype, { label: string; desc: string }> = {
  DAEBUP_CLERK: { label: '대법클 유망주', desc: '민법과 기록형 최상위. 전국 상위권 진입 시 대법클 도전 가능.' },
  BIGLAW_CPA: { label: '빅4 CPA+고LEET', desc: '회계사 경력과 높은 LEET 점수. 대형로펌 선호 스펙.' },
  BAR_TOP_SCORER: { label: '변시 수석급', desc: '압도적인 법학 성장 잠재력. 변시 고득점 기대주.' },
  EX_SASI: { label: '사시 유경험자', desc: '이미 완성된 법리 실력으로 학년 스터디를 견인.' },
};

export const CAREER_LABELS: Record<OutputCareer, { label: string; short: string; color: string }> = {
  DAEBUP_CLERK: { label: '대법원 재판연구원(대법클)', short: '대법클', color: 'text-amber-300 bg-amber-500/20 border-amber-400/50' },
  CLERK: { label: '일반 재판연구원(로클럭)', short: '로클럭', color: 'text-sky-300 bg-sky-500/20 border-sky-400/50' },
  PROSECUTOR: { label: '신규 검사', short: '검사', color: 'text-rose-300 bg-rose-500/20 border-rose-400/50' },
  BIG_LAW: { label: '6대 대형로펌(빅펌)', short: '빅펌', color: 'text-emerald-300 bg-emerald-500/20 border-emerald-400/50' },
  PUBLIC_CONST: { label: '헌재/공직/입법부', short: '공직', color: 'text-violet-300 bg-violet-500/20 border-violet-400/50' },
  GENERAL_LAW: { label: '중견로펌/사내변/개업', short: '일반변', color: 'text-slate-300 bg-slate-600/30 border-slate-500/40' },
};

export const GRADE_BADGE_STYLES: Record<ProfGrade, string> = {
  SSR: 'bg-gradient-to-r from-amber-500/30 to-yellow-300/30 text-amber-200 border-amber-400/70 shadow-[0_0_10px_rgba(245,158,11,0.3)]',
  S: 'bg-purple-500/25 text-purple-200 border-purple-400/60',
  A: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
  B: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
  C: 'bg-slate-600/30 text-slate-300 border-slate-500/40',
};

export const MONTH_SCHEDULE_HINTS: Record<number, string> = {
  1: '🔥 변호사시험(CBT) 시행',
  2: '🎓 신입생 입학 & 학년 진급',
  3: '🌸 1학기 개강 & 등록금 수납',
  4: '📢 변시 합격 발표 & 검클빅 정산',
  5: '📊 법전협 정기평가 & 정원 조정',
  6: '📝 6월 모의고사(6모) & 1학기 내신',
  7: '☀️ 여름방학 & LEET 반수 판정',
  8: '📝 8월 모의고사(8모) 성적 공개',
  9: '🍂 2학기 개강 & 등록금 수납',
  10: '📝 10모 & 졸업시험(졸시) 지정',
  11: '⚖️ 졸시 확정 & 검실/민재실 시즌',
  12: '❄️ 2학기 내신 확정 & 동문 발전기금',
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function gaussianRandom(mean = 0, stdDev = 1): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return z * stdDev + mean;
}
