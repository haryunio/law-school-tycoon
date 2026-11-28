import { useMemo } from 'react';
import { Award, Trophy } from 'lucide-react';
import { computeSchoolTotalScore } from '../../data/rivals';
import { useGameStore } from '../../store/useGameStore';

export function RankingTab() {
  const schoolName = useGameStore((s) => s.schoolName);
  const quota = useGameStore((s) => s.quota);
  const latestBarPassRate = useGameStore((s) => s.latestBarPassRate);
  const latestOutputScore = useGameStore((s) => s.latestOutputScore);
  const reputation = useGameStore((s) => s.reputation);
  const rivals = useGameStore((s) => s.rivals);
  const history = useGameStore((s) => s.history);

  const rankedSchools = useMemo(() => {
    const playerScore = computeSchoolTotalScore({
      barPassRate: latestBarPassRate,
      outputScore: latestOutputScore,
      reputation,
      quota,
    });
    const all = [
      ...rivals,
      {
        id: 'player',
        name: schoolName,
        region: '우리학교',
        quota,
        barPassRate: latestBarPassRate,
        outputScore: latestOutputScore,
        reputation,
        totalScore: playerScore,
        isPlayer: true,
      },
    ];
    return all.sort((a, b) => b.totalScore - a.totalScore);
  }, [rivals, schoolName, quota, latestBarPassRate, latestOutputScore, reputation]);

  return (
    <div className="space-y-3.5 text-xs">
      <div>
        <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-amber-400" />
          법전협 평가 & 전국 {rankedSchools.length}개교 랭킹
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          매년 5월 법전협 정기평가(S~D등급)로 정원 증감 및 순위가 갱신됩니다.
        </p>
      </div>

      {/* Annual Evaluation History */}
      {history.length > 0 && (
        <div className="p-2.5 rounded-xl bg-[#10182b] border border-slate-800 space-y-1.5">
          <div className="font-bold text-slate-200 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            연도별 변시 / 법전협 성과
          </div>
          <div className="space-y-1">
            {[...history].reverse().slice(0, 5).map((h) => (
              <div
                key={h.year}
                className="px-2 py-1.5 rounded bg-slate-900/80 flex items-center justify-between text-[11px] tabular-nums"
              >
                <span className="text-slate-300 font-semibold">
                  {h.calendarYear}년 ({h.year}년차)
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-300">합격 {h.barExamPassRate}%</span>
                  {h.evalGrade && (
                    <span
                      className={`px-1.5 py-0.2 rounded font-extrabold text-[10px] ${
                        h.evalGrade === 'S'
                          ? 'bg-amber-500/30 text-amber-200'
                          : h.evalGrade === 'A'
                          ? 'bg-emerald-500/25 text-emerald-200'
                          : h.evalGrade === 'B'
                          ? 'bg-sky-500/20 text-sky-200'
                          : 'bg-rose-500/25 text-rose-200'
                      }`}
                    >
                      {h.evalGrade} ({h.evalScore}점)
                    </span>
                  )}
                  {h.quotaDelta !== undefined && h.quotaDelta !== 0 && (
                    <span
                      className={
                        h.quotaDelta > 0
                          ? 'text-emerald-300 font-bold'
                          : 'text-rose-300 font-bold'
                      }
                    >
                      {h.quotaDelta > 0 ? `+${h.quotaDelta}` : h.quotaDelta}명
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 25 Law Schools Table */}
      <div className="rounded-xl bg-[#10182b] border border-slate-800 overflow-hidden">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className="bg-[#0f172a] text-slate-400 border-b border-slate-800 text-[10px]">
            <tr>
              <th className="py-1.5 px-2">순위</th>
              <th className="py-1.5 px-2">학교명</th>
              <th className="py-1.5 px-1.5 text-right">정원</th>
              <th className="py-1.5 px-1.5 text-right">합격률</th>
              <th className="py-1.5 px-2 text-right">종합</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 tabular-nums">
            {rankedSchools.map((s, idx) => (
              <tr
                key={s.id}
                className={
                  s.isPlayer
                    ? 'bg-amber-500/20 text-amber-100 font-bold'
                    : 'text-slate-300 hover:bg-slate-800/40'
                }
              >
                <td className="py-1.5 px-2">
                  <span
                    className={
                      idx === 0
                        ? 'text-amber-300 font-extrabold'
                        : idx < 3
                        ? 'text-sky-300 font-bold'
                        : 'text-slate-400'
                    }
                  >
                    {idx + 1}위
                  </span>
                </td>
                <td className="py-1.5 px-2 truncate max-w-[130px]">
                  {s.isPlayer ? `⭐ ${s.name}` : s.name}
                </td>
                <td className="py-1.5 px-1.5 text-right">{s.quota}</td>
                <td className="py-1.5 px-1.5 text-right text-emerald-300">
                  {s.barPassRate.toFixed(1)}%
                </td>
                <td className="py-1.5 px-2 text-right font-semibold">{s.totalScore.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
