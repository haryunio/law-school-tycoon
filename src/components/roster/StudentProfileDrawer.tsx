import {
  ArrowLeft,
  Award,
  BookOpen,
  Coffee,
  Crown,
  Flame,
  Scale,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { getGradExamHoldIds } from '../../engine/simulation';
import { useGameStore } from '../../store/useGameStore';
import {
  SUPERNOVA_LABELS,
  TRAIT_DESCRIPTIONS,
  TRAIT_LABELS,
  UNDERGRAD_LABELS,
} from '../../utils/format';

export function StudentProfileDrawer() {
  const selectedStudentId = useGameStore((s) => s.selectedStudentId);
  const students = useGameStore((s) => s.students);
  const month = useGameStore((s) => s.month);
  const deanAp = useGameStore((s) => s.deanAp);
  const budget = useGameStore((s) => s.budget);
  const gradExamCut = useGameStore((s) => s.policies.gradExamCut);

  const selectStudent = useGameStore((s) => s.selectStudent);
  const counselStudent = useGameStore((s) => s.counselStudent);
  const grantSpecialScholarship = useGameStore((s) => s.grantSpecialScholarship);
  const writeDeanRecommendation = useGameStore((s) => s.writeDeanRecommendation);
  const setGradExamOverride = useGameStore((s) => s.setGradExamOverride);

  const student = students.find((s) => s.id === selectedStudentId);
  if (!student) return null;

  const holdIds = getGradExamHoldIds(students, gradExamCut);
  const isPredictedHold = student.grade === 3 && holdIds.has(student.id);
  const canRecommend = student.grade === 3 && student.classRankPct <= 25 && !student.hasDeanRecommendation;

  return (
    <aside className="h-full flex flex-col bg-[#0c1324] border-l border-amber-500/35 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 px-3.5 py-2.5 bg-gradient-to-r from-[#131d36] to-[#0f172a] border-b border-slate-800 flex items-center justify-between">
        <button
          onClick={() => selectStudent(null)}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>경영 패널로 복귀</span>
        </button>
        <button
          onClick={() => selectStudent(null)}
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
          aria-label="프로필 닫기"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {/* Identity Card */}
        <div
          className={`p-3.5 rounded-xl border ${
            student.supernova
              ? 'bg-gradient-to-br from-amber-500/15 via-[#131c33] to-[#0e1526] border-amber-400/50'
              : 'bg-[#10182b] border-slate-700/70'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                {student.supernova && <Crown className="w-4 h-4 text-amber-400" />}
                <h2 className="text-base font-extrabold text-slate-100">{student.name}</h2>
                <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                  {student.cohortNumber}기{' '}
                  {student.grade === 'NSU' ? `N수(${student.barAttempts}회)` : `${student.grade}학년`}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-200 font-semibold">
                  {UNDERGRAD_LABELS[student.undergrad]}
                </span>
                <span className="text-slate-400">학부 {student.undergradGpa.toFixed(2)}</span>
                <span className="text-slate-600">/</span>
                <span className="text-amber-300 font-bold">
                  LEET {student.leetScore.toFixed(1)}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-400">로스쿨 내신</div>
              <div className="text-base font-extrabold text-amber-300 tabular-nums">
                {student.lawGpa.toFixed(2)}
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                상위 {student.classRankPct}%
              </div>
            </div>
          </div>

          {student.supernova && (
            <div className="mt-2.5 p-2 rounded-lg bg-amber-500/15 border border-amber-400/40 text-[11px]">
              <div className="font-bold text-amber-200 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                슈퍼노바: {SUPERNOVA_LABELS[student.supernova].label}
              </div>
              <p className="text-amber-100/80 mt-0.5">
                {SUPERNOVA_LABELS[student.supernova].desc}
              </p>
            </div>
          )}

          {/* Trait */}
          <div className="mt-2.5 pt-2.5 border-t border-slate-700/60">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">특이 정성</span>
              <span className="font-bold text-emerald-300">{TRAIT_LABELS[student.trait]}</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              {TRAIT_DESCRIPTIONS[student.trait]}
            </p>
          </div>
        </div>

        {/* Academic & Mental Bars */}
        <div className="p-3 rounded-xl bg-[#10182b] border border-slate-800 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-sky-400" />
            학업 실력 & 멘탈 지표
          </h3>

          {/* Study Power */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-slate-400">누적 법학 실력 (Study Power)</span>
              <span className="font-bold text-sky-300 tabular-nums">
                {student.studyPower.toFixed(1)} / 100
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-400"
                style={{ width: `${Math.min(100, student.studyPower)}%` }}
              />
            </div>
          </div>

          {/* Stress */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-slate-400">스트레스</span>
              <span
                className={`font-bold tabular-nums ${
                  student.stress >= 80
                    ? 'text-rose-300'
                    : student.stress >= 60
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {student.stress} / 100
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  student.stress >= 80
                    ? 'bg-rose-500'
                    : student.stress >= 60
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`}
                style={{ width: `${student.stress}%` }}
              />
            </div>
          </div>

          {/* Transfer Risk */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-slate-400 flex items-center gap-1">
                <Flame className="w-3 h-3 text-rose-400" />
                반수 이탈 위험도 (7월 LEET)
              </span>
              <span
                className={`font-bold tabular-nums ${
                  student.transferRisk >= 50
                    ? 'text-rose-300'
                    : student.transferRisk >= 25
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {student.transferRisk}%
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  student.transferRisk >= 50
                    ? 'bg-rose-500'
                    : student.transferRisk >= 25
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${student.transferRisk}%` }}
              />
            </div>
          </div>
        </div>

        {/* 6·8·10 Mock Exams (3rd Year / NSU) */}
        {(student.grade === 3 || student.grade === 'NSU') && (
          <div className="p-3 rounded-xl bg-[#10182b] border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-200">법전협 모의고사 (1660 만점)</h3>
              <span className="text-[10px] text-slate-400">합격선 약 915점</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: '6월 모의', val: student.mockScores.june },
                { label: '8월 모의', val: student.mockScores.august },
                { label: '10월 모의', val: student.mockScores.october },
              ].map((m) => (
                <div
                  key={m.label}
                  className="p-2 rounded-lg bg-slate-900/90 border border-slate-800"
                >
                  <div className="text-[10px] text-slate-500">{m.label}</div>
                  <div
                    className={`text-sm font-extrabold tabular-nums mt-0.5 ${
                      m.val === undefined
                        ? 'text-slate-600'
                        : m.val >= 920
                        ? 'text-emerald-300'
                        : m.val >= 870
                        ? 'text-amber-300'
                        : 'text-rose-300'
                    }`}
                  >
                    {m.val ?? '-'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Dean Buffs */}
        {(student.hasSpecialScholarship || student.hasDeanRecommendation) && (
          <div className="flex flex-wrap gap-1.5">
            {student.hasSpecialScholarship && (
              <span className="px-2 py-1 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-semibold">
                🏅 원장 특별 장학금 수혜 중 (성장률 +15%, 반수 봉쇄)
              </span>
            )}
            {student.hasDeanRecommendation && (
              <span className="px-2 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[11px] font-semibold">
                ⚖️ 원장 직인 추천서 발급 완료 (검클빅 +12%)
              </span>
            )}
          </div>
        )}

        {/* Dean Intervention Actions */}
        <div className="p-3 rounded-xl bg-[#10182b] border border-amber-500/30 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-amber-400" />
              원장 직접 개입 액션
            </h3>
            <span className="text-[10px] text-amber-300/90 font-bold tabular-nums">
              보유 AP: {deanAp}
            </span>
          </div>

          {/* 1. 1:1 면담 */}
          <button
            onClick={() => counselStudent(student.id)}
            disabled={deanAp < 1}
            className="w-full p-2.5 rounded-lg bg-slate-900/90 hover:bg-emerald-950/50 border border-slate-700/80 hover:border-emerald-500/50 disabled:opacity-45 disabled:cursor-not-allowed text-left transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                <Coffee className="w-3.5 h-3.5 text-emerald-400" />
                원장실 1:1 면담 & 멘탈 케어
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                AP 1
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              반수 이탈 위험도 -50% 감소, 스트레스 -25 즉시 회복
            </p>
          </button>

          {/* 2. 특별 장학금 */}
          <button
            onClick={() => grantSpecialScholarship(student.id)}
            disabled={student.hasSpecialScholarship || budget < 500}
            className="w-full p-2.5 rounded-lg bg-slate-900/90 hover:bg-amber-950/40 border border-slate-700/80 hover:border-amber-500/50 disabled:opacity-45 disabled:cursor-not-allowed text-left transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                {student.hasSpecialScholarship ? '특별 장학금 지급 완료' : '원장 특별 장학금 지급'}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                500만 원
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              반수 이탈 사실상 제거, 공부 성장률 +15%, 검클빅 집중도 버프
            </p>
          </button>

          {/* 3. 검실/민재실/빅펌 추천서 (3학년 전용) */}
          <button
            onClick={() => writeDeanRecommendation(student.id)}
            disabled={!canRecommend || deanAp < 1}
            className="w-full p-2.5 rounded-lg bg-slate-900/90 hover:bg-sky-950/40 border border-slate-700/80 hover:border-sky-500/50 disabled:opacity-45 disabled:cursor-not-allowed text-left transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-200 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-sky-400" />
                {student.hasDeanRecommendation
                  ? '원장 직인 추천서 발급 완료'
                  : '검실/민재실/빅펌 추천서 작성'}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                AP 1
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              3학년 내신 상위 25% 전용, 대법클/검사/빅펌 최종 합격 확률 상향
            </p>
          </button>

          {/* 4. 10월 졸업시험 개별 구제 / 유급 지정 (3학년 전용) */}
          {student.grade === 3 && (
            <div
              className={`p-2.5 rounded-lg border ${
                month === 10
                  ? 'bg-orange-950/30 border-orange-400/50'
                  : 'bg-slate-900/70 border-slate-700/70'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-orange-200 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-orange-400" />
                  10월 졸업시험(졸시) 개별 지정
                </span>
                <span className="text-[10px] text-slate-400">
                  현재 예상:{' '}
                  <strong className={isPredictedHold ? 'text-rose-300' : 'text-emerald-300'}>
                    {isPredictedHold ? '유급(탈락)' : '변시 응시'}
                  </strong>
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mb-2">
                {month === 10
                  ? '지금은 10월 졸시 최종 결정 시즌입니다! 11월 전환 시 확정됩니다.'
                  : '10모 결과를 참고해 미리 개별 구제(응시 허가) 또는 유급을 예약할 수 있습니다.'}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => setGradExamOverride(student.id, 'PASS')}
                  className={`py-1.5 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                    student.gradExamOverride === 'PASS'
                      ? 'bg-emerald-500/30 text-emerald-100 border-emerald-400'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-emerald-500/50'
                  }`}
                >
                  ✅ 개별 구제
                </button>
                <button
                  onClick={() => setGradExamOverride(student.id, undefined)}
                  className={`py-1.5 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                    student.gradExamOverride === undefined
                      ? 'bg-sky-500/25 text-sky-100 border-sky-400'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-sky-500/50'
                  }`}
                >
                  자동(정책)
                </button>
                <button
                  onClick={() => setGradExamOverride(student.id, 'HOLD')}
                  className={`py-1.5 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                    student.gradExamOverride === 'HOLD'
                      ? 'bg-rose-500/30 text-rose-100 border-rose-400'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-rose-500/50'
                  }`}
                >
                  🚫 개별 유급
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
