import { Building2, ClipboardList, Trophy } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import type { MainViewMode } from '../types/game';

export function ViewSwitcher() {
  const mainView = useGameStore((s) => s.mainView);
  const setMainView = useGameStore((s) => s.setMainView);
  const students = useGameStore((s) => s.students);
  const alumniCount = useGameStore((s) => s.alumniHallOfFame.length);
  const month = useGameStore((s) => s.month);

  const activeStudents = students.filter((s) => s.grade !== 'NSU').length;
  const highRiskTransfer = students.filter((s) => s.grade === 1 && s.transferRisk >= 50).length;

  const tabs: { id: MainViewMode; label: string; count?: number; icon: typeof Building2 }[] = [
    { id: 'CAMPUS', label: '캠퍼스 뷰', icon: Building2 },
    { id: 'ROSTER', label: '재학생 명부', count: activeStudents, icon: ClipboardList },
    { id: 'HALL_OF_FAME', label: '명예의 전당', count: alumniCount, icon: Trophy },
  ];

  return (
    <div className="shrink-0 px-3 py-2 bg-[#0c1324] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = mainView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setMainView(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/15 text-amber-200 border border-amber-400/60 shadow-[0_0_12px_rgba(217,167,62,0.15)]'
                  : 'bg-slate-900/70 text-slate-400 border border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-amber-300' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                    active ? 'bg-amber-400/25 text-amber-100' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Contextual alerts */}
      <div className="flex items-center gap-2 text-[11px]">
        {highRiskTransfer > 0 && (
          <button
            onClick={() => setMainView('ROSTER')}
            className="px-2 py-1 rounded-md bg-rose-500/15 border border-rose-500/35 text-rose-300 hover:bg-rose-500/25 transition-colors cursor-pointer"
          >
            🔥 반수 고위험 {highRiskTransfer}명
          </button>
        )}
        {month === 10 && (
          <button
            onClick={() => setMainView('ROSTER')}
            className="px-2 py-1 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-200 animate-pulse cursor-pointer"
          >
            ⚠️ 10월 졸시 구제/유급 지정 가능!
          </button>
        )}
      </div>
    </div>
  );
}
