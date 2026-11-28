import { useMemo, useState } from 'react';
import { Crown, HeartHandshake, Scale, Trophy } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import type { OutputCareer } from '../../types/game';
import { CAREER_LABELS, formatManWon, TRAIT_LABELS, UNDERGRAD_LABELS } from '../../utils/format';

export function HallOfFameView() {
  const alumni = useGameStore((s) => s.alumniHallOfFame);
  const totalAlumniCount = useGameStore((s) => s.totalAlumniCount);
  const [careerFilter, setCareerFilter] = useState<'ALL' | OutputCareer>('ALL');

  const stats = useMemo(() => {
    const counts: Record<OutputCareer, number> = {
      DAEBUP_CLERK: 0,
      CLERK: 0,
      PROSECUTOR: 0,
      BIG_LAW: 0,
      PUBLIC_CONST: 0,
      GENERAL_LAW: 0,
    };
    let totalDonated = 0;
    for (const a of alumni) {
      counts[a.career]++;
      totalDonated += a.totalDonated;
    }
    return { counts, totalDonated };
  }, [alumni]);

  const filtered = useMemo(
    () =>
      careerFilter === 'ALL'
        ? alumni
        : alumni.filter((a) => a.career === careerFilter),
    [alumni, careerFilter]
  );

  const networkBonusPct = Math.min(12, Math.round(alumni.length * 0.5 * 10) / 10);

  return (
    <div className="h-full flex flex-col bg-[#080d18] overflow-hidden">
      {/* Top Summary Banner */}
      <div className="shrink-0 p-3.5 bg-gradient-to-r from-[#131c33] via-[#0e1526] to-[#131c33] border-b border-amber-500/30 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-extrabold text-amber-200">
                검클빅 & 변시 수석 명예의 전당
              </h2>
              <p className="text-[11px] text-slate-400">
                누적 변시 합격 동문 {totalAlumniCount}명 중 상위 아웃풋 {alumni.length}명 영구 등재
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200 flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-amber-400" />
              <span>동문 네트워크 검클빅 보너스</span>
              <strong className="tabular-nums">+{networkBonusPct}%</strong>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 flex items-center gap-1.5">
              <HeartHandshake className="w-3.5 h-3.5 text-emerald-400" />
              <span>누적 기부금</span>
              <strong className="tabular-nums">{formatManWon(stats.totalDonated)}원</strong>
            </div>
          </div>
        </div>

        {/* Career Counters + Filter Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(
            [
              { id: 'ALL' as const, label: '전체 등재', count: alumni.length },
              { id: 'DAEBUP_CLERK' as const, label: '🏆 대법클', count: stats.counts.DAEBUP_CLERK },
              { id: 'CLERK' as const, label: '⚖️ 로클럭', count: stats.counts.CLERK },
              { id: 'PROSECUTOR' as const, label: '🗡️ 신규 검사', count: stats.counts.PROSECUTOR },
              { id: 'BIG_LAW' as const, label: '💼 6대 빅펌', count: stats.counts.BIG_LAW },
            ] as const
          ).map((item) => {
            const active = careerFilter === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCareerFilter(item.id)}
                className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-[11px] text-slate-400">{item.label}</div>
                <div className="text-base font-extrabold tabular-nums mt-0.5">{item.count}명</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Alumni Table */}
      <div className="flex-1 overflow-auto p-3">
        {filtered.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
            <Trophy className="w-10 h-10 text-slate-700 mb-3" />
            <p className="text-sm font-semibold text-slate-300">
              아직 등재된 검클빅 동문이 없습니다.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              매년 4월 변호사시험 합격자 발표 시 대법클, 로클럭, 검사, 6대 빅펌 진출자가 이곳에 영구 기록됩니다.
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[640px] text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-[#0f172a] text-slate-400 border-b border-slate-800 text-[11px]">
              <tr>
                <th className="py-2 px-3">졸업/기수</th>
                <th className="py-2 px-2">이름</th>
                <th className="py-2 px-2">진출 구분</th>
                <th className="py-2 px-2">소속 기관</th>
                <th className="py-2 px-2">학부 / 정성</th>
                <th className="py-2 px-2">최종 내신</th>
                <th className="py-2 px-2">변시 점수</th>
                <th className="py-2 px-2 text-right">누적 모교 기부</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((a) => {
                const cInfo = CAREER_LABELS[a.career];
                return (
                  <tr key={a.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 tabular-nums text-slate-400">
                      {a.gradYear}년 ({a.cohortNumber}기)
                    </td>
                    <td className="py-2.5 px-2 font-bold text-slate-100">
                      <span className="inline-flex items-center gap-1">
                        {a.supernova && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                        {a.name}
                      </span>
                    </td>
                    <td className="py-2.5 px-2">
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold ${cInfo.color}`}
                      >
                        {cInfo.short}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 font-semibold text-amber-100">
                      {a.organization}
                    </td>
                    <td className="py-2.5 px-2 text-slate-300">
                      {UNDERGRAD_LABELS[a.undergrad]}
                      {a.trait !== 'NONE' && (
                        <span className="ml-1 text-[10px] text-emerald-300">
                          / {TRAIT_LABELS[a.trait]}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 tabular-nums text-sky-300 font-semibold">
                      {a.finalLawGpa.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2 tabular-nums text-amber-300 font-bold">
                      {a.barExamScore}점
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-emerald-300 font-semibold">
                      {a.totalDonated > 0 ? `${formatManWon(a.totalDonated)}원` : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
