import {
  Building,
  Coins,
  GraduationCap,
  ScrollText,
  Trophy,
  Users,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import type { ManagementTab } from '../../types/game';
import { AdmissionsTab } from './AdmissionsTab';
import { BuildTab } from './BuildTab';
import { FacultyTab } from './FacultyTab';
import { FinanceTab } from './FinanceTab';
import { PolicyTab } from './PolicyTab';
import { RankingTab } from './RankingTab';

const TABS: { id: Exclude<ManagementTab, null>; label: string; icon: typeof Users }[] = [
  { id: 'ADMISSIONS', label: '입시', icon: GraduationCap },
  { id: 'FACULTY', label: '교수', icon: Users },
  { id: 'BUILD', label: '건축', icon: Building },
  { id: 'POLICY', label: '정책', icon: ScrollText },
  { id: 'FINANCE', label: '재정', icon: Coins },
  { id: 'RANKING', label: '평가', icon: Trophy },
];

export function ManagementPanel() {
  const activeTab = useGameStore((s) => s.activeManagementTab) ?? 'FACULTY';
  const setManagementTab = useGameStore((s) => s.setManagementTab);

  return (
    <aside className="h-full flex flex-col bg-[#0b1120] lg:border-l border-slate-800/90 overflow-hidden">
      {/* 6 Management Tabs Grid */}
      <div className="shrink-0 p-2 bg-[#0e1526] border-b border-slate-800/90">
        <div className="grid grid-cols-6 gap-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setManagementTab(t.id)}
                className={`py-1.5 px-1 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all cursor-pointer border ${
                  active
                    ? 'bg-gradient-to-b from-amber-500/25 to-amber-600/15 text-amber-200 border-amber-400/60 shadow-[0_0_10px_rgba(217,167,62,0.16)]'
                    : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-amber-300' : 'text-slate-500'}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeTab === 'ADMISSIONS' && <AdmissionsTab />}
        {activeTab === 'FACULTY' && <FacultyTab />}
        {activeTab === 'BUILD' && <BuildTab />}
        {activeTab === 'POLICY' && <PolicyTab />}
        {activeTab === 'FINANCE' && <FinanceTab />}
        {activeTab === 'RANKING' && <RankingTab />}
      </div>
    </aside>
  );
}
