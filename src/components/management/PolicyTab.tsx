import { ScrollText, ShieldAlert } from 'lucide-react';
import { getGradExamHoldIds } from '../../engine/simulation';
import { useGameStore } from '../../store/useGameStore';

export function PolicyTab() {
  const policies = useGameStore((s) => s.policies);
  const students = useGameStore((s) => s.students);
  const updatePolicy = useGameStore((s) => s.updatePolicy);

  const predictedHoldCount = getGradExamHoldIds(students, policies.gradExamCut).size;
  const grade3Count = students.filter((s) => s.grade === 3).length;

  return (
    <div className="space-y-3.5 text-xs">
      <div>
        <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
          <ScrollText className="w-4 h-4 text-amber-400" />
          학사 & 변호사시험 정책
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          모든 정책은 개별 학생의 성장률, 스트레스, 반수율 및 졸시에 실시간 반영됩니다.
        </p>
      </div>

      {/* 1. 반수 규제 정책 */}
      <div className="p-3 rounded-xl bg-[#10182b] border border-slate-800 space-y-2">
        <div className="font-bold text-slate-100">1. 1학년 반수(LEET 재응시) 규제</div>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { val: 0 as const, label: '자유방임', sub: '만족도 유지' },
              { val: 1 as const, label: '휴학금지', sub: '반수 -40%, 만족 -8' },
              { val: 2 as const, label: '철벽감시', sub: '반수 -75%, 만족 -18' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.val}
              onClick={() => updatePolicy('antiTransferLevel', opt.val)}
              className={`p-2 rounded-lg border text-center transition-all cursor-pointer ${
                policies.antiTransferLevel === opt.val
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-bold text-[11px]">{opt.label}</div>
              <div className="text-[9px] mt-0.5 opacity-80">{opt.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. 졸업시험 커트라인 (핵심 딜레마) */}
      <div className="p-3 rounded-xl bg-[#10182b] border border-orange-500/35 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-bold text-orange-200 flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5 text-orange-400" />
            2. 졸업시험(졸시) 커트라인
          </span>
          <span className="text-[10px] text-orange-300 tabular-nums">
            유급 예상: {predictedHoldCount}/{grade3Count}명
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { val: 'LENIENT' as const, label: '관대함 (95%)', sub: '만족도↑, 합격률↓' },
              { val: 'STANDARD' as const, label: '표준 (85%)', sub: '균형 잡힌 컷' },
              { val: 'STRICT' as const, label: '극강 컷 (70%)', sub: '합격률↑, 반발↑' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.val}
              onClick={() => updatePolicy('gradExamCut', opt.val)}
              className={`p-2 rounded-lg border text-center transition-all cursor-pointer ${
                policies.gradExamCut === opt.val
                  ? 'bg-orange-500/25 border-orange-400/70 text-orange-100'
                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-bold text-[11px]">{opt.label}</div>
              <div className="text-[9px] mt-0.5 opacity-80">{opt.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 3~6 Toggle Policies */}
      <div className="space-y-2">
        {[
          {
            key: 'deanPatrol' as const,
            title: '3. 원장의 열람실 순찰',
            cost: '무료',
            desc: '캠퍼스에서 원장이 직접 순찰! 전체 공부 성장률 +10%, 눈치 스트레스 소폭 증가.',
          },
          {
            key: 'professorMentoring' as const,
            title: '4. 교수 밀착 멘토링 & 1:1 상담',
            cost: '월 200만',
            desc: '전 학년 & N수생 스트레스 대폭 감소, 만족도 +7 상승.',
          },
          {
            key: 'privateLectureSupport' as const,
            title: '5. 사설 인강(메가/베리타스) 특강 지원',
            cost: '월 450만',
            desc: '변시 부적합 학자 교수의 디버프를 상쇄하고 기본기 성장률 강화.',
          },
          {
            key: 'eliteTrackActive' as const,
            title: '6. 공직/실무 특화반 (검실, 민재실, 빅펌반)',
            cost: '월 350만',
            desc: '내신 상위 15% 대상 검클빅 아웃풋 확률 및 성장률 강화 (일반 학생 소외감 -5).',
          },
        ].map((item) => {
          const on = policies[item.key];
          return (
            <button
              key={item.key}
              onClick={() => updatePolicy(item.key, !on)}
              className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                on
                  ? 'bg-emerald-950/35 border-emerald-500/50'
                  : 'bg-[#10182b] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-100">{item.title}</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400">{item.cost}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      on
                        ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/60'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {on ? 'ON' : 'OFF'}
                  </span>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
