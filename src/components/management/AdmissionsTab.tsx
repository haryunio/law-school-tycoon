import { GraduationCap, Sliders, Sparkles } from 'lucide-react';
import {
  computeAdmissionQuality,
  computeExpectedMeanLeet,
} from '../../engine/studentGenerator';
import { useGameStore } from '../../store/useGameStore';
import { clamp, formatManWon } from '../../utils/format';

export function AdmissionsTab() {
  const tuition = useGameStore((s) => s.tuitionPerSemester);
  const weights = useGameStore((s) => s.admissionWeights);
  const quota = useGameStore((s) => s.quota);
  const students = useGameStore((s) => s.students);
  const rank = useGameStore((s) => s.rank);
  const reputation = useGameStore((s) => s.reputation);
  const latestBarPassRate = useGameStore((s) => s.latestBarPassRate);
  const latestOutputScore = useGameStore((s) => s.latestOutputScore);

  const setTuition = useGameStore((s) => s.setTuition);
  const setAdmissionWeights = useGameStore((s) => s.setAdmissionWeights);

  const activeCount = students.filter((s) => s.grade !== 'NSU').length;
  const estSemesterNet = Math.round(activeCount * tuition * 0.6);

  const previewCtx = {
    barPassRate: latestBarPassRate,
    outputScore: latestOutputScore,
    reputation,
    tuitionPerSemester: tuition,
    rank,
    admissionWeights: weights,
  };
  const estQIn = Math.round(computeAdmissionQuality(previewCtx) * 10) / 10;
  const estAvgLeet = computeExpectedMeanLeet(previewCtx).toFixed(1);

  const updateWeight = (field: 'leet' | 'gpa' | 'qualitative', nextVal: number) => {
    const bounds = {
      leet: [20, 60],
      gpa: [15, 50],
      qualitative: [10, 50],
    } as const;

    const clamped = clamp(nextVal, bounds[field][0], bounds[field][1]);
    const others = (['leet', 'gpa', 'qualitative'] as const).filter((k) => k !== field);
    const [o1, o2] = others;
    const remaining = 100 - clamped;
    const currentOtherSum = weights[o1] + weights[o2] || 1;
    let v1 = Math.round((weights[o1] / currentOtherSum) * remaining);
    v1 = clamp(v1, bounds[o1][0], Math.min(bounds[o1][1], remaining - bounds[o2][0]));
    const v2 = remaining - v1;

    setAdmissionWeights({
      ...weights,
      [field]: clamped,
      [o1]: v1,
      [o2]: v2,
    });
  };

  return (
    <div className="space-y-3.5 text-xs">
      <div>
        <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
          <GraduationCap className="w-4 h-4 text-amber-400" />
          입시 전형 & 등록금 설정
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          매년 2월 신입생({quota}명) 선발과 3월, 9월 등록금 수납에 즉시 반영됩니다.
        </p>
      </div>

      {/* Preview Card */}
      <div className="p-3 rounded-xl bg-gradient-to-br from-[#131d36] to-[#0e1526] border border-amber-500/30 grid grid-cols-3 gap-2 text-center">
        <div>
          <div className="text-[10px] text-slate-400">입시 매력도</div>
          <div className="text-sm font-extrabold text-amber-300 tabular-nums mt-0.5">
            {estQIn}점
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">예상 신입 LEET</div>
          <div className="text-sm font-extrabold text-sky-300 tabular-nums mt-0.5">
            {estAvgLeet}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">학기 순등록금</div>
          <div className="text-sm font-extrabold text-emerald-300 tabular-nums mt-0.5">
            {formatManWon(estSemesterNet)}
          </div>
        </div>
      </div>

      {/* Tuition Slider */}
      <div className="p-3 rounded-xl bg-[#10182b] border border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-200">학기당 등록금</span>
          <span className="text-sm font-extrabold text-emerald-300 tabular-nums">
            {tuition.toLocaleString('ko-KR')}만 원
          </span>
        </div>

        <input
          type="range"
          min={480}
          max={1100}
          step={20}
          value={tuition}
          onChange={(e) => setTuition(Number(e.target.value))}
          className="w-full cursor-pointer"
        />

        <div className="flex justify-between text-[10px] text-slate-500">
          <span>480만 (국립대급)</span>
          <span>760만 (중간)</span>
          <span>1,100만 (사립 명문)</span>
        </div>

        <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
          {tuition <= 560 ? (
            <span className="text-emerald-300">
              💚 가성비 국립대 효과: 입결 매력도와 만족도 상승, 1학년 반수율 하락. 단, 현금흐름이 빠듯할 수 있습니다.
            </span>
          ) : tuition >= 880 && rank > 10 ? (
            <span className="text-rose-300">
              ⚠️ 고등록금 역풍 주의: 전국 {rank}위권에서 등록금이 과도하게 높으면 입결 하락과 1학년 반수 열풍이 심해집니다.
            </span>
          ) : (
            <span className="text-slate-300">
              ⚖️ 균형 등록금 구간: 법정 장학금과 본부 전출(40%) 공제 후 재학생 {activeCount}명 기준 학기당{' '}
              <strong className="text-emerald-300">{formatManWon(estSemesterNet)}원</strong> 순수입 확보.
            </span>
          )}
        </div>
      </div>

      {/* Admission Weight Sliders */}
      <div className="p-3 rounded-xl bg-[#10182b] border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-200 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            입시 전형 반영 비중
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 tabular-nums">
            합계 {weights.leet + weights.gpa + weights.qualitative}%
          </span>
        </div>

        {/* LEET */}
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-sky-300 font-semibold">LEET (법학적성시험)</span>
            <span className="font-bold text-slate-100 tabular-nums">{weights.leet}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={60}
            step={5}
            value={weights.leet}
            onChange={(e) => updateWeight('leet', Number(e.target.value))}
            className="w-full cursor-pointer"
          />
          <p className="text-[10px] text-slate-500">
            사례/기록형 성장 잠재력 상승 (랭킹이 낮으면 반수 위험도 함께 상승)
          </p>
        </div>

        {/* GPA */}
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-emerald-300 font-semibold">학부 학점 / 어학</span>
            <span className="font-bold text-slate-100 tabular-nums">{weights.gpa}%</span>
          </div>
          <input
            type="range"
            min={15}
            max={50}
            step={5}
            value={weights.gpa}
            onChange={(e) => updateWeight('gpa', Number(e.target.value))}
            className="w-full cursor-pointer"
          />
          <p className="text-[10px] text-slate-500">
            성실성과 월간 학업 안정성 상승, 안정적인 내신 형성
          </p>
        </div>

        {/* Qualitative */}
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-amber-300 font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> 정성요소 (전문직, 학벌, 경력)
            </span>
            <span className="font-bold text-slate-100 tabular-nums">{weights.qualitative}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={50}
            step={5}
            value={weights.qualitative}
            onChange={(e) => updateWeight('qualitative', Number(e.target.value))}
            className="w-full cursor-pointer"
          />
          <p className="text-[10px] text-slate-500">
            CPA, 변리사, 의약사, 개발자 및 👑슈퍼노바 등장 확률 증가
          </p>
        </div>
      </div>
    </div>
  );
}
