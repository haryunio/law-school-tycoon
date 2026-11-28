import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Dices,
  Lock,
  PlusCircle,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { getUnlockedProfessorSlots } from '../../data/facilities';
import { RECRUIT_TIERS } from '../../data/professors';
import { calculateFacultySummary } from '../../engine/simulation';
import { useGameStore } from '../../store/useGameStore';
import {
  SUBJECT_GROUP_LABELS,
  SUBJECT_SLOT_CAPS,
  SUBJECT_SLOT_OFFSETS,
  type Professor,
  type SubjectGroup,
} from '../../types/game';
import { formatManWon, GRADE_BADGE_STYLES } from '../../utils/format';

const SUBJECT_GROUPS: SubjectGroup[] = ['CIVIL', 'CRIMINAL', 'PUBLIC', 'ELECTIVE'];

const SUBJECT_SUBNOTES: Record<SubjectGroup, string> = {
  CIVIL: '민법, 민소, 상법, 민재실',
  CRIMINAL: '형법, 형소, 검실/형재실',
  PUBLIC: '헌법, 행정법',
  ELECTIVE: '국제, 노동, 조세, 지재 등',
};

export function FacultyTab() {
  const professors = useGameStore((s) => s.professors);
  const facilities = useGameStore((s) => s.facilities);
  const recruitCandidates = useGameStore((s) => s.recruitCandidates);
  const budget = useGameStore((s) => s.budget);
  const rank = useGameStore((s) => s.rank);
  const reputation = useGameStore((s) => s.reputation);

  const runRecruitment = useGameStore((s) => s.runRecruitment);
  const hireCandidate = useGameStore((s) => s.hireCandidate);
  const dismissProfessor = useGameStore((s) => s.dismissProfessor);
  const clearCandidates = useGameStore((s) => s.clearCandidates);
  const buildFacility = useGameStore((s) => s.buildFacility);

  const [activeGroupFilter, setActiveGroupFilter] = useState<'ALL' | SubjectGroup>('ALL');
  const [replacingCandidateId, setReplacingCandidateId] = useState<string | null>(null);

  const unlockedSlots = useMemo(() => getUnlockedProfessorSlots(facilities), [facilities]);
  const summary = useMemo(() => calculateFacultySummary(professors), [professors]);

  const hiredEntries = useMemo(() => {
    const list: { slotIndex: number; prof: Professor }[] = [];
    professors.forEach((p, idx) => {
      if (p) list.push({ slotIndex: idx, prof: p });
    });
    return activeGroupFilter === 'ALL'
      ? list
      : list.filter((item) => item.prof.subject === activeGroupFilter);
  }, [professors, activeGroupFilter]);

  const getSameGroupOccupied = (subject: SubjectGroup) => {
    const { start, count } = SUBJECT_SLOT_OFFSETS[subject];
    const items: { slotIndex: number; prof: Professor }[] = [];
    for (let i = start; i < start + count; i++) {
      const p = professors[i];
      if (p) items.push({ slotIndex: i, prof: p });
    }
    return items;
  };

  return (
    <div className="space-y-3.5 text-xs">
      {/* Header & Slot Capacity */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-amber-400" />
            교수진 20슬롯 & 채용 가챠
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            현재 임용{' '}
            <strong className="text-amber-300 tabular-nums">
              {summary.totalHired} / {unlockedSlots}
            </strong>
            명 (최대 20슬롯, 월 급여 {formatManWon(summary.monthlyPayroll)}원)
          </p>
        </div>

        {unlockedSlots < 20 && (
          <button
            onClick={() => buildFacility('PROF_OFFICE')}
            className="shrink-0 px-2 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
            title="교수 연구실 신축 (2,500만 원, 슬롯 +2)"
          >
            <PlusCircle className="w-3 h-3" />
            연구실+2
          </button>
        )}
      </div>

      {/* 20-Slot Breakdown: 민9 / 형5 / 공4 / 선2 */}
      <div className="grid grid-cols-2 gap-1.5">
        {SUBJECT_GROUPS.map((g) => {
          const cur = summary.countsByGroup[g];
          const cap = SUBJECT_SLOT_CAPS[g];
          const isMissingCore = g !== 'ELECTIVE' && cur === 0;
          const active = activeGroupFilter === g;
          return (
            <button
              key={g}
              onClick={() => setActiveGroupFilter(active ? 'ALL' : g)}
              className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                isMissingCore
                  ? 'bg-rose-950/40 border-rose-500/60'
                  : active
                  ? 'bg-amber-500/15 border-amber-400/60'
                  : 'bg-[#10182b] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-100">{SUBJECT_GROUP_LABELS[g]}</span>
                <span
                  className={`text-[11px] font-extrabold tabular-nums ${
                    isMissingCore ? 'text-rose-300' : 'text-amber-300'
                  }`}
                >
                  {cur}/{cap}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                {SUBJECT_SUBNOTES[g]}
              </div>
            </button>
          );
        })}
      </div>

      {/* Warnings & Synergies */}
      {(summary.missingCoreSubjects.length > 0 || summary.hasMinJaeSil || summary.hasGeomSil) && (
        <div className="flex flex-wrap gap-1.5 text-[10px]">
          {summary.missingCoreSubjects.length > 0 && (
            <span className="px-2 py-1 rounded bg-rose-500/20 border border-rose-500/45 text-rose-200 flex items-center gap-1 font-semibold">
              <AlertTriangle className="w-3 h-3" />
              필수 과목 공석 ({summary.missingCoreSubjects.map((g) => SUBJECT_GROUP_LABELS[g]).join(', ')}): 변시 -30% 페널티
            </span>
          )}
          {summary.hasMinJaeSil && (
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-semibold">
              ⚖️ 민재실 실무가 시너지 활성 (대법클/로클럭↑)
            </span>
          )}
          {summary.hasGeomSil && (
            <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/40 text-sky-300 font-semibold">
              🗡️ 검실/형재실 시너지 활성 (검사 임용↑)
            </span>
          )}
        </div>
      )}

      {/* 3-Tier Recruitment Gacha */}
      <div className="p-2.5 rounded-xl bg-[#10182b] border border-amber-500/30 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-bold text-amber-200 flex items-center gap-1.5">
            <Dices className="w-3.5 h-3.5 text-amber-400" />
            교수 채용 공고 (후보 4인 랜덤 등장)
          </span>
        </div>

        <div className="space-y-1.5">
          {RECRUIT_TIERS.map((tier) => {
            const locked =
              tier.tier === 'HEADHUNT' &&
              rank > (tier.unlockRank ?? 15) &&
              reputation < (tier.unlockReputation ?? 50);
            const cantAfford = budget < tier.cost;
            return (
              <button
                key={tier.tier}
                onClick={() => runRecruitment(tier.tier)}
                disabled={locked || cantAfford}
                className={`w-full p-2 rounded-lg border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  tier.tier === 'HEADHUNT'
                    ? 'bg-gradient-to-r from-amber-950/50 to-purple-950/40 border-amber-500/45 hover:border-amber-400'
                    : tier.tier === 'SPECIAL'
                    ? 'bg-sky-950/35 border-sky-500/40 hover:border-sky-400'
                    : 'bg-slate-900/80 border-slate-700/80 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-100 flex items-center gap-1">
                    {locked && <Lock className="w-3 h-3 text-slate-400" />}
                    {tier.name}
                  </span>
                  <span className="font-extrabold text-amber-300 tabular-nums">
                    {formatManWon(tier.cost)}원
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {locked
                    ? `해금 조건: 전국 랭킹 ${tier.unlockRank}위 이내 또는 명성 ${tier.unlockReputation} 이상`
                    : tier.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Gacha Results: 4 Candidates */}
      {recruitCandidates.length > 0 && (
        <div className="p-2.5 rounded-xl bg-gradient-to-b from-[#16203a] to-[#0e1526] border border-amber-400/50 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-amber-200">
              📋 지원자 명단 ({recruitCandidates.length}명)
            </span>
            <button
              onClick={() => {
                clearCandidates();
                setReplacingCandidateId(null);
              }}
              className="text-[10px] text-slate-400 hover:text-slate-200 underline cursor-pointer"
            >
              공고 마감
            </button>
          </div>

          <div className="space-y-2">
            {recruitCandidates.map((cand) => {
              const groupUsed = summary.countsByGroup[cand.subject];
              const groupCap = SUBJECT_SLOT_CAPS[cand.subject];
              const canHireDirect =
                summary.totalHired < unlockedSlots && groupUsed < groupCap;
              const replaceable = getSameGroupOccupied(cand.subject);
              const isReplacing = replacingCandidateId === cand.id;
              const isBadScholar = cand.tags.includes('변시 부적합');

              return (
                <div
                  key={cand.id}
                  className={`p-2.5 rounded-lg border space-y-2 ${
                    isBadScholar
                      ? 'bg-rose-950/20 border-rose-500/40'
                      : cand.grade === 'SSR'
                      ? 'bg-amber-950/25 border-amber-400/60'
                      : 'bg-slate-900/90 border-slate-700/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-1.5 py-0.2 rounded border text-[10px] font-extrabold ${
                            GRADE_BADGE_STYLES[cand.grade]
                          }`}
                        >
                          {cand.grade}
                        </span>
                        <span className="font-bold text-slate-100">{cand.name}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                            cand.origin === 'PRACTITIONER'
                              ? 'bg-amber-500/20 text-amber-200'
                              : isBadScholar
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-sky-500/20 text-sky-200'
                          }`}
                        >
                          {cand.origin === 'PRACTITIONER' ? '실무가 전관' : '학자파'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">
                        [{SUBJECT_GROUP_LABELS[cand.subject]}] <strong>{cand.subSubject}</strong> /{' '}
                        <span className="text-slate-400">{cand.title}</span>
                      </div>
                    </div>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1">
                    {cand.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                          tag.includes('부적합') || tag.includes('소수설') || tag.includes('폭격')
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/35'
                            : 'bg-slate-800 text-amber-200/90 border border-slate-700'
                        }`}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  {/* 4 Stats */}
                  <div className="grid grid-cols-4 gap-1 text-center text-[10px] bg-slate-950/60 rounded p-1.5">
                    <div>
                      <div className="text-slate-500">변시적합</div>
                      <div
                        className={`font-bold tabular-nums ${
                          cand.stats.barSuitability >= 80
                            ? 'text-emerald-300'
                            : cand.stats.barSuitability < 55
                            ? 'text-rose-300'
                            : 'text-slate-200'
                        }`}
                      >
                        {cand.stats.barSuitability}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">검클빅력</div>
                      <div className="font-bold text-amber-300 tabular-nums">
                        {cand.stats.outputPower}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">연구실적</div>
                      <div className="font-bold text-sky-300 tabular-nums">
                        {cand.stats.researchScore}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">선호도</div>
                      <div
                        className={`font-bold tabular-nums ${
                          cand.stats.studentLikability < 0 ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {cand.stats.studentLikability > 0
                          ? `+${cand.stats.studentLikability}`
                          : cand.stats.studentLikability}
                      </div>
                    </div>
                  </div>

                  {/* Cost & Hire/Replace Actions */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      계약금 <strong className="text-amber-300">{formatManWon(cand.signingBonus)}</strong> / 연봉{' '}
                      <strong className="text-slate-200">{formatManWon(cand.annualSalary)}</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => hireCandidate(cand.id)}
                        disabled={!canHireDirect || budget < cand.signingBonus}
                        className="px-2 py-1 rounded bg-emerald-600/80 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3 h-3" />
                        채용
                      </button>
                      {replaceable.length > 0 && (
                        <button
                          onClick={() =>
                            setReplacingCandidateId(isReplacing ? null : cand.id)
                          }
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-amber-600/30 border border-slate-700 hover:border-amber-400/50 text-amber-200 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          교체
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Replace Picker */}
                  {isReplacing && replaceable.length > 0 && (
                    <div className="pt-2 border-t border-slate-700/70 space-y-1">
                      <div className="text-[10px] text-amber-300 font-semibold">
                        교체할 기존 {SUBJECT_GROUP_LABELS[cand.subject]} 교수 선택 (위약금 연봉 25%):
                      </div>
                      {replaceable.map(({ slotIndex, prof }) => {
                        const sev = Math.round(prof.annualSalary * 0.25);
                        return (
                          <button
                            key={prof.id}
                            onClick={() => {
                              hireCandidate(cand.id, slotIndex);
                              setReplacingCandidateId(null);
                            }}
                            className="w-full px-2 py-1 rounded bg-slate-950 hover:bg-rose-950/40 border border-slate-700 hover:border-rose-400/50 flex items-center justify-between text-[10px] cursor-pointer"
                          >
                            <span>
                              [{prof.grade}] {prof.name} ({prof.subSubject})
                            </span>
                            <span className="text-rose-300 tabular-nums">
                              총 {formatManWon(cand.signingBonus + sev)}원
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Current Faculty Roster */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-200">
            재직 교수진 ({hiredEntries.length}명)
          </span>
          {activeGroupFilter !== 'ALL' && (
            <button
              onClick={() => setActiveGroupFilter('ALL')}
              className="text-[10px] text-amber-300 hover:underline cursor-pointer"
            >
              전체 과목군 보기
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          {hiredEntries.map(({ slotIndex, prof }) => {
            const isBad = prof.tags.includes('변시 부적합');
            return (
              <div
                key={prof.id}
                className={`p-2 rounded-lg border flex items-start justify-between gap-2 ${
                  isBad
                    ? 'bg-rose-950/20 border-rose-500/35'
                    : 'bg-[#10182b] border-slate-800'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`px-1.5 py-0.2 rounded border text-[10px] font-extrabold ${
                        GRADE_BADGE_STYLES[prof.grade]
                      }`}
                    >
                      {prof.grade}
                    </span>
                    <span className="font-bold text-slate-100">{prof.name}</span>
                    <span className="text-[10px] text-amber-300/90 font-semibold">
                      {prof.subSubject}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      ({prof.origin === 'PRACTITIONER' ? '실무가' : '학자'})
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                    {prof.title} / 연봉 {formatManWon(prof.annualSalary)}
                  </div>
                  <div className="flex items-center gap-2.5 mt-1 text-[10px] tabular-nums">
                    <span className={prof.stats.barSuitability < 55 ? 'text-rose-300 font-bold' : 'text-emerald-300'}>
                      변시 {prof.stats.barSuitability}
                    </span>
                    <span className="text-amber-300">아웃풋 {prof.stats.outputPower}</span>
                    <span className="text-sky-300">연구 {prof.stats.researchScore}</span>
                    <span className="text-slate-400">
                      {prof.tags.slice(0, 2).map((t) => `#${t}`).join(' ')}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => dismissProfessor(slotIndex)}
                  title={`해임 (위약금 ${formatManWon(Math.round(prof.annualSalary * 0.25))}원)`}
                  className="p-1.5 rounded bg-slate-900 hover:bg-rose-950/60 border border-slate-800 hover:border-rose-500/50 text-slate-500 hover:text-rose-300 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
