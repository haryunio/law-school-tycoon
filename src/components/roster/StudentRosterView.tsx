import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Crown, Search } from 'lucide-react';
import { getGradExamHoldIds } from '../../engine/simulation';
import { useGameStore } from '../../store/useGameStore';
import type { Student } from '../../types/game';
import { TRAIT_LABELS, UNDERGRAD_LABELS } from '../../utils/format';

type GradeTab = 'ALL' | 1 | 2 | 3 | 'NSU';
type QuickFilter = 'TRANSFER' | 'SPECIAL' | 'GRAD_RISK' | 'BURNOUT' | 'ELITE';
type SortKey = 'name' | 'leet' | 'undergradGpa' | 'lawGpa' | 'mock' | 'stress' | 'transferRisk';

export function StudentRosterView() {
  const students = useGameStore((s) => s.students);
  const selectedStudentId = useGameStore((s) => s.selectedStudentId);
  const selectStudent = useGameStore((s) => s.selectStudent);
  const gradExamCut = useGameStore((s) => s.policies.gradExamCut);

  const [gradeTab, setGradeTab] = useState<GradeTab>('ALL');
  const [activeFilters, setActiveFilters] = useState<Set<QuickFilter>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('lawGpa');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const gradHoldIds = useMemo(
    () => getGradExamHoldIds(students, gradExamCut),
    [students, gradExamCut]
  );

  const counts = useMemo(() => {
    const c = { ALL: 0, 1: 0, 2: 0, 3: 0, NSU: 0 };
    for (const s of students) {
      if (s.grade !== 'NSU') c.ALL++;
      c[s.grade]++;
    }
    return c;
  }, [students]);

  const toggleFilter = (f: QuickFilter) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(f)) next.delete(f);
      else next.add(f);
      return next;
    });
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const getLatestMock = (s: Student): number =>
    s.mockScores.october ?? s.mockScores.august ?? s.mockScores.june ?? -1;

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return students
      .filter((s) => {
        if (gradeTab === 'ALL') {
          if (s.grade === 'NSU') return false;
        } else if (s.grade !== gradeTab) {
          return false;
        }

        if (q) {
          const hit =
            s.name.toLowerCase().includes(q) ||
            UNDERGRAD_LABELS[s.undergrad].includes(q) ||
            TRAIT_LABELS[s.trait].toLowerCase().includes(q);
          if (!hit) return false;
        }

        if (activeFilters.has('TRANSFER') && s.transferRisk < 45) return false;
        if (activeFilters.has('SPECIAL') && s.trait === 'NONE' && !s.supernova) return false;
        if (activeFilters.has('GRAD_RISK')) {
          const isRisk =
            s.grade === 3 &&
            (gradHoldIds.has(s.id) ||
              s.heldBackForGradExam ||
              (s.mockScores.october !== undefined && s.mockScores.october < 870));
          if (!isRisk) return false;
        }
        if (activeFilters.has('BURNOUT') && s.stress < 75) return false;
        if (activeFilters.has('ELITE')) {
          const isElite =
            s.classRankPct <= 20 ||
            Boolean(s.supernova) ||
            s.trait === 'CPA' ||
            s.trait === 'PATENT_ATTY' ||
            s.trait === 'MED_PHARM';
          if (!isElite) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const mult = sortDir === 'desc' ? -1 : 1;
        switch (sortKey) {
          case 'name':
            return a.name.localeCompare(b.name, 'ko') * mult;
          case 'leet':
            return (a.leetScore - b.leetScore) * mult;
          case 'undergradGpa':
            return (a.undergradGpa - b.undergradGpa) * mult;
          case 'lawGpa':
            return (a.lawGpa - b.lawGpa) * mult;
          case 'mock':
            return (getLatestMock(a) - getLatestMock(b)) * mult;
          case 'stress':
            return (a.stress - b.stress) * mult;
          case 'transferRisk':
            return (a.transferRisk - b.transferRisk) * mult;
          default:
            return 0;
        }
      });
  }, [students, gradeTab, searchQuery, activeFilters, sortKey, sortDir, gradHoldIds]);

  const gradeTabs: { id: GradeTab; label: string; count: number }[] = [
    { id: 'ALL', label: '전체 재학생', count: counts.ALL },
    { id: 1, label: '1학년', count: counts[1] },
    { id: 2, label: '2학년', count: counts[2] },
    { id: 3, label: '3학년 (수험반)', count: counts[3] },
    { id: 'NSU', label: '졸업 N수생', count: counts.NSU },
  ];

  const filterChips: { id: QuickFilter; label: string; activeCls: string }[] = [
    {
      id: 'TRANSFER',
      label: '🔥 반수각',
      activeCls: 'bg-rose-500/25 text-rose-200 border-rose-400/60',
    },
    {
      id: 'SPECIAL',
      label: '🌟 특이정성/슈퍼노바',
      activeCls: 'bg-amber-500/25 text-amber-200 border-amber-400/60',
    },
    {
      id: 'GRAD_RISK',
      label: '⚠️ 유급위기',
      activeCls: 'bg-orange-500/25 text-orange-200 border-orange-400/60',
    },
    {
      id: 'ELITE',
      label: '⚖️ 검클빅 유력',
      activeCls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60',
    },
    {
      id: 'BURNOUT',
      label: '💊 번아웃',
      activeCls: 'bg-purple-500/25 text-purple-200 border-purple-400/60',
    },
  ];

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'desc' ? (
      <ArrowDown className="w-3 h-3 inline ml-0.5 text-amber-300" />
    ) : (
      <ArrowUp className="w-3 h-3 inline ml-0.5 text-amber-300" />
    );
  };

  return (
    <div className="h-full flex flex-col bg-[#080d18] overflow-hidden">
      {/* Toolbar: Grade tabs + Filter chips + Search */}
      <div className="shrink-0 p-3 space-y-2 border-b border-slate-800/80 bg-[#0b1222]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Grade Tabs */}
          <div className="flex flex-wrap items-center gap-1">
            {gradeTabs.map((t) => {
              const active = gradeTab === t.id;
              return (
                <button
                  key={String(t.id)}
                  onClick={() => setGradeTab(t.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                      : 'bg-slate-900/70 text-slate-400 border border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {t.label}{' '}
                  <span className="text-[10px] opacity-80 tabular-nums">({t.count})</span>
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-48">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="이름, 학부, 특이정성 검색"
              className="pl-8 pr-3 py-1.5 sm:py-1 rounded-md bg-slate-900/90 border border-slate-700/70 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60 w-full"
            />
          </div>
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-500 mr-1">빠른 필터:</span>
            {filterChips.map((chip) => {
              const active = activeFilters.has(chip.id);
              return (
                <button
                  key={chip.id}
                  onClick={() => toggleFilter(chip.id)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                    active
                      ? chip.activeCls
                      : 'bg-slate-900/60 text-slate-400 border-slate-700/60 hover:text-slate-200'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
            {activeFilters.size > 0 && (
              <button
                onClick={() => setActiveFilters(new Set())}
                className="text-[11px] text-slate-400 hover:text-amber-300 underline ml-1 cursor-pointer"
              >
                초기화
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-400 tabular-nums">
            표시 중: <strong className="text-slate-200">{filteredStudents.length}명</strong>
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full min-w-[680px] text-left border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-[#0f172a] text-slate-400 border-b border-slate-800 text-[11px]">
            <tr>
              <th
                onClick={() => handleSort('name')}
                className="py-2 px-3 font-semibold cursor-pointer hover:text-amber-200 select-none"
              >
                이름 / 기수 {renderSortIcon('name')}
              </th>
              <th className="py-2 px-2 font-semibold">학부</th>
              <th
                onClick={() => handleSort('undergradGpa')}
                className="py-2 px-2 font-semibold cursor-pointer hover:text-amber-200 select-none"
              >
                학점 {renderSortIcon('undergradGpa')}
              </th>
              <th
                onClick={() => handleSort('leet')}
                className="py-2 px-2 font-semibold cursor-pointer hover:text-amber-200 select-none"
              >
                LEET {renderSortIcon('leet')}
              </th>
              <th className="py-2 px-2 font-semibold">특이정성</th>
              <th
                onClick={() => handleSort('lawGpa')}
                className="py-2 px-2 font-semibold cursor-pointer hover:text-amber-200 select-none"
              >
                로스쿨 내신 {renderSortIcon('lawGpa')}
              </th>
              <th
                onClick={() => handleSort('mock')}
                className="py-2 px-2 font-semibold cursor-pointer hover:text-amber-200 select-none"
              >
                6/8/10모 {renderSortIcon('mock')}
              </th>
              <th
                onClick={() => handleSort('stress')}
                className="py-2 px-2 font-semibold cursor-pointer hover:text-amber-200 select-none"
              >
                스트레스 {renderSortIcon('stress')}
              </th>
              <th
                onClick={() => handleSort('transferRisk')}
                className="py-2 px-2 font-semibold cursor-pointer hover:text-amber-200 select-none"
              >
                반수/상태 {renderSortIcon('transferRisk')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-500">
                  조건에 해당하는 학생이 없습니다.
                </td>
              </tr>
            ) : (
              filteredStudents.map((s) => {
                const selected = s.id === selectedStudentId;
                const isGradRisk =
                  s.grade === 3 && (gradHoldIds.has(s.id) || s.heldBackForGradExam);
                const isElite = s.classRankPct <= 15 || Boolean(s.supernova);

                return (
                  <tr
                    key={s.id}
                    onClick={() => selectStudent(s.id)}
                    className={`cursor-pointer transition-colors ${
                      selected
                        ? 'bg-amber-500/15 hover:bg-amber-500/20'
                        : 'hover:bg-slate-800/50'
                    }`}
                  >
                    {/* Name & Cohort */}
                    <td className="py-2 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {s.supernova && (
                          <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                        <span
                          className={`font-bold ${
                            s.supernova ? 'text-amber-200' : 'text-slate-100'
                          }`}
                        >
                          {s.name}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {s.cohortNumber}기{' '}
                          {s.grade === 'NSU' ? `N수(${s.barAttempts}회)` : `${s.grade}학년`}
                        </span>
                      </div>
                    </td>

                    {/* Undergrad */}
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          s.undergrad === 'SKY_KAIST'
                            ? 'bg-sky-500/20 text-sky-200'
                            : s.undergrad === 'YK'
                            ? 'bg-indigo-500/20 text-indigo-200'
                            : s.undergrad === 'OVERSEAS'
                            ? 'bg-violet-500/20 text-violet-200'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {UNDERGRAD_LABELS[s.undergrad]}
                      </span>
                    </td>

                    {/* Undergrad GPA */}
                    <td className="py-2 px-2 tabular-nums text-slate-300">
                      {s.undergradGpa.toFixed(2)}
                    </td>

                    {/* LEET */}
                    <td className="py-2 px-2 tabular-nums">
                      <span
                        className={
                          s.leetScore >= 135
                            ? 'text-amber-300 font-bold'
                            : s.leetScore >= 125
                            ? 'text-emerald-300 font-semibold'
                            : 'text-slate-300'
                        }
                      >
                        {s.leetScore.toFixed(1)}
                      </span>
                    </td>

                    {/* Special Trait */}
                    <td className="py-2 px-2 whitespace-nowrap">
                      {s.trait === 'NONE' ? (
                        <span className="text-slate-500 text-[11px]">쌩신입</span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-semibold">
                          {TRAIT_LABELS[s.trait]}
                        </span>
                      )}
                    </td>

                    {/* Law GPA */}
                    <td className="py-2 px-2 whitespace-nowrap tabular-nums">
                      <span
                        className={`font-bold ${
                          s.classRankPct <= 15
                            ? 'text-amber-300'
                            : s.classRankPct <= 40
                            ? 'text-sky-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {s.lawGpa.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-slate-500 ml-1">
                        ({s.classRankPct}%)
                      </span>
                    </td>

                    {/* Mock Scores */}
                    <td className="py-2 px-2 whitespace-nowrap tabular-nums text-[11px]">
                      {s.grade === 3 || s.grade === 'NSU' ? (
                        s.mockScores.june || s.mockScores.august || s.mockScores.october ? (
                          <div className="flex items-center gap-1">
                            <span className="text-slate-400">
                              {s.mockScores.june ?? '-'}
                            </span>
                            <span className="text-slate-600">→</span>
                            <span className="text-slate-300">
                              {s.mockScores.august ?? '-'}
                            </span>
                            <span className="text-slate-600">→</span>
                            <span
                              className={`font-bold ${
                                (s.mockScores.october ?? 0) >= 920
                                  ? 'text-emerald-300'
                                  : (s.mockScores.october ?? 0) >= 870
                                  ? 'text-amber-300'
                                  : s.mockScores.october
                                  ? 'text-rose-300'
                                  : 'text-slate-500'
                              }`}
                            >
                              {s.mockScores.october ?? '-'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-600">6모 대기</span>
                        )
                      ) : (
                        <span className="text-slate-600">- ({s.grade}학년)</span>
                      )}
                    </td>

                    {/* Stress */}
                    <td className="py-2 px-2 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              s.stress >= 80
                                ? 'bg-rose-500'
                                : s.stress >= 60
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                            }`}
                            style={{ width: `${s.stress}%` }}
                          />
                        </div>
                        <span className="text-[10px] tabular-nums text-slate-400">
                          {s.stress}
                        </span>
                      </div>
                    </td>

                    {/* Status Badges */}
                    <td className="py-2 px-2 whitespace-nowrap">
                      <div className="flex items-center gap-1 flex-wrap">
                        {s.hasSpecialScholarship && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 text-[10px] font-semibold">
                            🏅장학
                          </span>
                        )}
                        {s.hasDeanRecommendation && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 text-[10px] font-semibold">
                            📜추천
                          </span>
                        )}
                        {s.grade === 1 && s.transferRisk >= 45 && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-semibold tabular-nums">
                            🔥반수 {s.transferRisk}%
                          </span>
                        )}
                        {isGradRisk && (
                          <span className="px-1.5 py-0.5 rounded bg-orange-500/20 border border-orange-400/40 text-orange-300 text-[10px] font-semibold">
                            {s.gradExamOverride === 'HOLD' ? '🚫유급지정' : '⚠️졸시위기'}
                          </span>
                        )}
                        {s.gradExamOverride === 'PASS' && s.grade === 3 && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                            ✅구제
                          </span>
                        )}
                        {isElite && !isGradRisk && s.transferRisk < 45 && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                            ⚖️검클빅권
                          </span>
                        )}
                        {s.stress >= 82 && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px]">
                            💊번아웃
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
