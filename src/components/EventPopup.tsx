import {
  AlertTriangle,
  Award,
  Crown,
  Flame,
  GraduationCap,
  Lightbulb,
  Scale,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import {
  CAREER_LABELS,
  formatManWon,
  SUPERNOVA_LABELS,
  TRAIT_LABELS,
  UNDERGRAD_LABELS,
} from '../utils/format';

export function EventPopup() {
  const modal = useGameStore((s) => s.activeModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const handleAdvisorAction = useGameStore((s) => s.handleAdvisorAction);
  const resolveRandomEvent = useGameStore((s) => s.resolveRandomEvent);
  const setMainView = useGameStore((s) => s.setMainView);

  if (!modal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-xl max-h-[90dvh] flex flex-col rounded-2xl bg-[#0e1526] border border-amber-400/50 shadow-[0_0_50px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* 2월 신입생 입학 모달 */}
        {modal.kind === 'ADMISSION' && (
          <>
            <div className="px-5 py-4 bg-gradient-to-r from-sky-950/70 via-[#131d36] to-amber-950/40 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-sky-300" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-sky-300">
                    {modal.calendarYear}학년도 2월 입학식 리포트
                  </div>
                  <h2 className="text-base font-extrabold text-slate-100">
                    {modal.isFirstOpening
                      ? `1학년(${modal.cohortNumber}기) 신입생 ${modal.admittedCount}명이 입학했습니다!`
                      : `신입생 ${modal.cohortNumber}기 ${modal.admittedCount}명 입학 완료!`}
                  </h2>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {modal.isFirstOpening && (
                <div className="p-3 rounded-xl bg-sky-950/40 border border-sky-500/40 text-sky-100 leading-relaxed">
                  새 학기가 시작되었습니다! 현재 <strong>1기(3학년) 40명, 2기(2학년) 40명, 3기(1학년 신입) 40명</strong> 총 120명이 재학 중입니다. 올해는 1기 학생들이 6/8/10모와 졸시를 거쳐 <strong>내년 1월 첫 변호사시험</strong>에 응시하게 됩니다.
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[#131c33] border border-slate-800">
                  <div className="text-[11px] text-slate-400">신입 평균 LEET</div>
                  <div className="text-lg font-extrabold text-amber-300 tabular-nums mt-0.5">
                    {modal.avgLeet.toFixed(1)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#131c33] border border-slate-800">
                  <div className="text-[11px] text-slate-400">신입 평균 학점</div>
                  <div className="text-lg font-extrabold text-emerald-300 tabular-nums mt-0.5">
                    {modal.avgGpa.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#131c33] border border-slate-800">
                  <div className="text-[11px] text-slate-400">입결 매력도</div>
                  <div className="text-lg font-extrabold text-sky-300 tabular-nums mt-0.5">
                    {modal.qualityScore}점
                  </div>
                </div>
              </div>

              {!modal.isFirstOpening && (
                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">전년도 3학년 진급/졸업 현황</span>
                  <span className="text-slate-200 tabular-nums">
                    변시 응시 졸업 <strong className="text-emerald-300">{modal.graduatedCount}명</strong>
                    {modal.heldBackCount > 0 && (
                      <>
                        {' '}/ 졸시 유급 <strong className="text-rose-300">{modal.heldBackCount}명</strong>
                      </>
                    )}
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="font-bold text-slate-200">특이정성 입학생 분포</div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(modal.traitCounts).map(([trait, count]) => (
                    <span
                      key={trait}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold tabular-nums ${
                        trait === 'NONE'
                          ? 'bg-slate-900 border-slate-800 text-slate-400'
                          : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                      }`}
                    >
                      {TRAIT_LABELS[trait as keyof typeof TRAIT_LABELS]} {count}명
                    </span>
                  ))}
                </div>
              </div>

              {modal.supernovas.length > 0 && (
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/15 to-yellow-500/10 border border-amber-400/50 space-y-2">
                  <div className="font-extrabold text-amber-200 flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-amber-400" />
                    👑 슈퍼노바(네임드 유망주) 입학!
                  </div>
                  {modal.supernovas.map((s) => (
                    <div
                      key={s.id}
                      className="p-2 rounded-lg bg-[#0d1424]/90 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-amber-100">{s.name}</span>
                        <span className="ml-1.5 text-[10px] text-sky-300">
                          {UNDERGRAD_LABELS[s.undergrad]} / LEET {s.leetScore.toFixed(1)}
                        </span>
                        {s.supernova && (
                          <div className="text-[10px] text-amber-300/90 mt-0.5">
                            {SUPERNOVA_LABELS[s.supernova].label}: {SUPERNOVA_LABELS[s.supernova].desc}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold">
                        반수 주의!
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-[#0a101d] border-t border-slate-800 flex justify-end gap-2">
              <button
                onClick={() => {
                  closeModal();
                  setMainView('ROSTER');
                }}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                재학생 명부 확인
              </button>
              <button
                onClick={closeModal}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                학사 진행하기
              </button>
            </div>
          </>
        )}

        {/* 4월 변호사시험 합격 발표 & 검클빅 명예의 전당 모달 */}
        {modal.kind === 'BAR_EXAM' && (
          <>
            <div className="px-5 py-4 bg-gradient-to-r from-amber-950/70 via-[#151f38] to-emerald-950/50 border-b border-amber-500/35 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center">
                  <Scale className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-amber-300">
                    {modal.calendarYear}년 4월 법무부 공식 발표
                  </div>
                  <h2 className="text-base font-extrabold text-white">
                    변호사시험 합격자 발표 & 검클빅 정산
                  </h2>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/40">
                  <div className="text-[11px] text-emerald-200/80">응시자 합격률</div>
                  <div className="text-xl font-extrabold text-emerald-300 tabular-nums mt-0.5">
                    {modal.passRate.toFixed(1)}%
                  </div>
                  <div className="text-[10px] text-slate-400 tabular-nums">
                    {modal.totalPassed} / {modal.totalExaminees}명 합격
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#131c33] border border-slate-800">
                  <div className="text-[11px] text-slate-400">정원 대비 합격률</div>
                  <div className="text-xl font-extrabold text-sky-300 tabular-nums mt-0.5">
                    {modal.cohortPassRate.toFixed(1)}%
                  </div>
                  <div className="text-[10px] text-slate-400 tabular-nums">
                    초시 {modal.firstAttemptPassed}/{modal.firstAttemptCount}명
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#131c33] border border-slate-800">
                  <div className="text-[11px] text-slate-400">전국 합격 커트라인</div>
                  <div className="text-xl font-extrabold text-amber-300 tabular-nums mt-0.5">
                    {modal.cutoff}점
                  </div>
                  <div className="text-[10px] text-slate-400 tabular-nums">
                    만점 1,660점{modal.fiveFailCount > 0 ? ` (오탈 ${modal.fiveFailCount}명)` : ''}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-amber-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  검클빅(대법클, 로클럭, 검사, 빅펌) 아웃풋 정산
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-center">
                  {(
                    [
                      ['DAEBUP_CLERK', '🏆 대법클'],
                      ['CLERK', '⚖️ 로클럭'],
                      ['PROSECUTOR', '🗡️ 검사'],
                      ['BIG_LAW', '💼 빅펌'],
                      ['PUBLIC_CONST', '🏛️ 공직'],
                      ['GENERAL_LAW', '📜 일반변'],
                    ] as const
                  ).map(([key, label]) => (
                    <div
                      key={key}
                      className="p-2 rounded-lg bg-[#131c33] border border-slate-800"
                    >
                      <div className="text-[10px] text-slate-400">{label}</div>
                      <div className="text-base font-extrabold text-slate-100 tabular-nums mt-0.5">
                        {modal.outputs[key]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200 flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    명예의 전당 신규 등재 ({modal.newHallOfFame.length}명)
                  </span>
                  {modal.topScorer && (
                    <span className="text-[10px] text-amber-300">
                      교내 수석: <strong>{modal.topScorer.name}</strong> ({modal.topScorer.score}점)
                    </span>
                  )}
                </div>

                {modal.newHallOfFame.length === 0 ? (
                  <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-400 text-center">
                    올해는 검클빅 명예의 전당 등재자가 없었습니다. 실무가(민재실/검실) 교수 영입과 모의법정 확충을 노려보세요!
                  </div>
                ) : (
                  <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                    {modal.newHallOfFame.map((alum) => {
                      const c = CAREER_LABELS[alum.career];
                      return (
                        <div
                          key={alum.id}
                          className="px-3 py-2 rounded-lg bg-slate-900/85 border border-slate-800 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${c.color}`}
                            >
                              {c.short}
                            </span>
                            <span className="font-bold text-slate-100">{alum.name}</span>
                            <span className="text-amber-200/90 text-[11px]">
                              {alum.organization}
                            </span>
                          </div>
                          <span className="text-[11px] tabular-nums text-emerald-300 font-semibold">
                            {alum.barExamScore}점 / 내신 {alum.finalLawGpa.toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3 bg-[#0a101d] border-t border-slate-800 flex justify-end gap-2">
              <button
                onClick={() => {
                  closeModal();
                  setMainView('HALL_OF_FAME');
                }}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-200 cursor-pointer"
              >
                🏆 명예의 전당 열기
              </button>
              <button
                onClick={closeModal}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                확인
              </button>
            </div>
          </>
        )}

        {/* 5월 법전협 정기평가 모달 */}
        {modal.kind === 'EVALUATION' && (
          <>
            <div className="px-5 py-4 bg-gradient-to-r from-[#16213d] via-[#131d36] to-purple-950/50 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-400/50 flex items-center justify-center">
                  <Award className="w-5 h-5 text-purple-300" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-purple-300">
                    {modal.calendarYear}년 5월 법학전문대학원협의회 정기평가
                  </div>
                  <h2 className="text-base font-extrabold text-white">
                    정기평가 등급 & 인가 정원 조정 결과
                  </h2>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-[#131c33] border border-slate-800">
                <div
                  className={`w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0 ${
                    modal.grade === 'S'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.3)]'
                      : modal.grade === 'A'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : modal.grade === 'B'
                      ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                      : modal.grade === 'C'
                      ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                      : 'bg-rose-500/25 border-rose-500 text-rose-300'
                  }`}
                >
                  <span className="text-3xl font-black leading-none">{modal.grade}</span>
                  <span className="text-[11px] font-bold mt-1 tabular-nums">
                    {modal.totalScore} / 100
                  </span>
                </div>

                <div className="flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-white tabular-nums">
                      인가 정원: {modal.previousQuota}명 → {modal.newQuota}명
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                        modal.quotaDelta > 0
                          ? 'bg-emerald-500/25 text-emerald-200'
                          : modal.quotaDelta < 0
                          ? 'bg-rose-500/25 text-rose-200'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {modal.quotaDelta > 0
                        ? `+${modal.quotaDelta}명 증원`
                        : modal.quotaDelta < 0
                        ? `${modal.quotaDelta}명 감축`
                        : '정원 유지'}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-300 flex items-center gap-3 tabular-nums">
                    <span>
                      전국 랭킹: <strong className="text-amber-300">{modal.newRank}위</strong>
                      {modal.newRank < modal.previousRank && (
                        <span className="text-emerald-400 ml-1">
                          (▲{modal.previousRank - modal.newRank})
                        </span>
                      )}
                      {modal.newRank > modal.previousRank && (
                        <span className="text-rose-400 ml-1">
                          (▼{modal.newRank - modal.previousRank})
                        </span>
                      )}
                    </span>
                    {modal.govGrant > 0 && (
                      <span>
                        국고 지원금:{' '}
                        <strong className="text-emerald-300">
                          +{formatManWon(modal.govGrant)}원
                        </strong>
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">{modal.comment}</p>
                </div>
              </div>

              <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="font-bold text-slate-200">세부 평가 배점 (100점 만점)</div>
                {[
                  { label: '변호사시험 성과 (응시 및 정원대비 합격률)', score: modal.breakdown.barPerformance, max: 35, bar: 'bg-emerald-400' },
                  { label: '아웃풋 명성 (검클빅, 대법클)', score: modal.breakdown.outputPrestige, max: 25, bar: 'bg-amber-400' },
                  { label: '교육 인프라 & 교수진 확보', score: modal.breakdown.infraFaculty, max: 20, bar: 'bg-sky-400' },
                  { label: '연구 실적 & 장학/학생 복지', score: modal.breakdown.researchWelfare, max: 20, bar: 'bg-purple-400' },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">{row.label}</span>
                      <span className="font-bold text-slate-100 tabular-nums">
                        {row.score.toFixed(1)} / {row.max}점
                      </span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${row.bar}`}
                        style={{ width: `${Math.min(100, (row.score / row.max) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-5 py-3 bg-[#0a101d] border-t border-slate-800 flex justify-end">
              <button
                onClick={closeModal}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                평가 결과 확인
              </button>
            </div>
          </>
        )}

        {/* 7월 반수 이탈 리포트 모달 */}
        {modal.kind === 'TRANSFER' && (
          <>
            <div className="px-5 py-4 bg-gradient-to-r from-rose-950/70 via-[#151c33] to-[#10182b] border-b border-rose-500/35 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-rose-300">
                    {modal.calendarYear}년 7월 LEET 시험 시즌
                  </div>
                  <h2 className="text-base font-extrabold text-white">
                    1학년 반수 이탈 확정 ({modal.departedStudents.length}명 자퇴)
                  </h2>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 text-xs">
              <p className="text-slate-300 leading-relaxed">
                여름방학 LEET 재응시 결과, 상위권 로스쿨 진학을 노리던 1학년{' '}
                <strong className="text-rose-300">{modal.departedStudents.length}명</strong>이
                자퇴서를 제출했습니다. (고위험군 중{' '}
                <strong className="text-emerald-300">{modal.defendedCount}명</strong> 잔류 방어)
              </p>

              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {modal.departedStudents.map((d, idx) => (
                  <div
                    key={`${d.name}-${idx}`}
                    className="px-3 py-2 rounded-lg bg-slate-900/80 border border-rose-500/25 flex items-center justify-between"
                  >
                    <span className="font-bold text-slate-100">
                      {d.isSupernova && '👑 '}
                      {d.name}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({UNDERGRAD_LABELS[d.undergrad]})
                      </span>
                    </span>
                    <span className="text-amber-300 font-bold tabular-nums">
                      LEET {d.leetScore.toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">
                💡 팁: 7월 전에 [재학생 명부]에서 반수각 학생에게 1:1 면담이나 원장 특별 장학금을 지급하면 이탈을 막을 수 있습니다.
              </p>
            </div>

            <div className="px-5 py-3 bg-[#0a101d] border-t border-slate-800 flex justify-end">
              <button
                onClick={closeModal}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                확인
              </button>
            </div>
          </>
        )}

        {/* 로생 공감 랜덤 이벤트 EV01~EV12 모달 */}
        {modal.kind === 'RANDOM_EVENT' && (
          <>
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${
                modal.eventId === 'EV11'
                  ? 'bg-gradient-to-r from-rose-950/80 via-[#1b1428] to-[#10182b] border-rose-500/50'
                  : 'bg-gradient-to-r from-amber-950/60 via-[#151e34] to-sky-950/40 border-amber-500/35'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                    modal.eventId === 'EV11'
                      ? 'bg-rose-500/20 border-rose-400/60'
                      : 'bg-amber-500/20 border-amber-400/50'
                  }`}
                >
                  <AlertTriangle
                    className={`w-5 h-5 ${
                      modal.eventId === 'EV11' ? 'text-rose-400' : 'text-amber-300'
                    }`}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      {modal.eventId}
                    </span>
                    <span className="text-[11px] font-bold text-slate-300">{modal.badge}</span>
                  </div>
                  <h2 className="text-base font-extrabold text-white mt-0.5">{modal.title}</h2>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-[13px] text-slate-200 leading-relaxed">{modal.description}</p>

              <div className="space-y-2.5">
                <button
                  onClick={() => resolveRandomEvent('A')}
                  className="w-full p-3.5 rounded-xl bg-slate-900/90 hover:bg-amber-950/40 border border-slate-700 hover:border-amber-400/70 text-left transition-all cursor-pointer"
                >
                  <div className="font-extrabold text-amber-200 text-[13px]">
                    A. {modal.choiceA.label}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{modal.choiceA.detail}</div>
                </button>

                <button
                  onClick={() => resolveRandomEvent('B')}
                  className="w-full p-3.5 rounded-xl bg-slate-900/90 hover:bg-sky-950/40 border border-slate-700 hover:border-sky-400/70 text-left transition-all cursor-pointer"
                >
                  <div className="font-extrabold text-sky-200 text-[13px]">
                    B. {modal.choiceB.label}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{modal.choiceB.detail}</div>
                </button>
              </div>
            </div>
          </>
        )}

        {/* 원장 어드바이저 경영 안내 모달 (시간 자동 일시정지) */}
        {modal.kind === 'ADVISOR' && (
          <>
            <div className="px-5 py-4 bg-gradient-to-r from-emerald-950/60 via-[#141f35] to-amber-950/40 border-b border-emerald-500/35 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center">
                  <Lightbulb className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-emerald-300">{modal.subtitle}</div>
                  <h2 className="text-base font-extrabold text-white">{modal.title}</h2>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <p className="text-[13px] text-slate-200 leading-relaxed">{modal.message}</p>
              <div className="text-[11px] text-slate-400">
                (이 안내가 떠 있는 동안 게임 시간은 자동으로 일시정지됩니다.)
              </div>
            </div>

            <div className="px-5 py-3 bg-[#0a101d] border-t border-slate-800 flex justify-end gap-2">
              <button
                onClick={closeModal}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
              >
                나중에 하기
              </button>
              <button
                onClick={handleAdvisorAction}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                {modal.primaryLabel}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
