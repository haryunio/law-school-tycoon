import {
  Award,
  FastForward,
  GraduationCap,
  Home,
  Pause,
  Play,
  Scale,
  Smile,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wallet,
  Zap,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { formatManWon, MONTH_SCHEDULE_HINTS } from '../utils/format';

export function TopHud() {
  const schoolName = useGameStore((s) => s.schoolName);
  const year = useGameStore((s) => s.year);
  const calendarYear = useGameStore((s) => s.calendarYear);
  const month = useGameStore((s) => s.month);
  const tickProgress = useGameStore((s) => s.tickProgress);
  const speed = useGameStore((s) => s.speed);
  const budget = useGameStore((s) => s.budget);
  const deanAp = useGameStore((s) => s.deanAp);
  const maxDeanAp = useGameStore((s) => s.maxDeanAp);
  const quota = useGameStore((s) => s.quota);
  const students = useGameStore((s) => s.students);
  const rank = useGameStore((s) => s.rank);
  const totalSchools = useGameStore((s) => s.rivals.length + 1);
  const reputation = useGameStore((s) => s.reputation);
  const satisfaction = useGameStore((s) => s.satisfaction);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const endlessMode = useGameStore((s) => s.endlessMode);

  const setSpeed = useGameStore((s) => s.setSpeed);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const openTitleScreen = useGameStore((s) => s.openTitleScreen);

  const activeStudents = students.filter((s) => s.grade !== 'NSU').length;
  const nsuCount = students.filter((s) => s.grade === 'NSU').length;

  const speedOptions: { value: 0 | 1 | 2 | 4; label: string }[] = [
    { value: 0, label: '0x' },
    { value: 1, label: '1x' },
    { value: 2, label: '2x' },
    { value: 4, label: '4x' },
  ];

  return (
    <header className="shrink-0 bg-[#0a101d] border-b border-slate-800/90 shadow-lg z-30">
      {/* ===== MOBILE COMPACT HUD (< lg) ===== */}
      <div className="lg:hidden">
        {/* Mobile Row 1: Brand + Date/Speed + Sound/Home */}
        <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-slate-800/60">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-6 h-6 rounded-md bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Scale className="w-3.5 h-3.5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-amber-100 truncate">{schoolName}</div>
              <div className="text-[10px] text-slate-400 tabular-nums leading-none mt-0.5">
                {year}년차 {month}월 ({calendarYear})
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {speedOptions.map((opt) => {
              const active = speed === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setSpeed(opt.value)}
                  className={`px-1.5 py-1 rounded text-[10px] font-bold transition-all cursor-pointer ${
                    active
                      ? opt.value === 0
                        ? 'bg-rose-500/25 text-rose-200 border border-rose-400/60'
                        : 'bg-amber-500/25 text-amber-200 border border-amber-400/70'
                      : 'bg-slate-800/80 text-slate-400 border border-slate-700/50'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <button
              onClick={toggleSound}
              aria-label="효과음 토글"
              className={`p-1.5 rounded border cursor-pointer ${
                soundEnabled
                  ? 'bg-slate-800/70 border-amber-500/40 text-amber-300'
                  : 'bg-slate-900/70 border-slate-800 text-slate-500'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            </button>
            <button
              onClick={openTitleScreen}
              aria-label="타이틀 화면"
              className="p-1.5 rounded bg-slate-800/70 border border-slate-700/60 text-slate-400 cursor-pointer"
            >
              <Home className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Thin month progress bar */}
        <div className="h-0.5 w-full bg-slate-900">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-[width] duration-75"
            style={{ width: `${Math.min(100, tickProgress)}%` }}
          />
        </div>

        {/* Mobile Row 2: Single-line horizontally scrollable KPI strip */}
        <div className="px-2.5 py-1.5 bg-[#080d18] flex items-center gap-3 overflow-x-auto no-scrollbar whitespace-nowrap text-[11px] tabular-nums">
          <span className={`font-bold flex items-center gap-1 ${budget < 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
            <Wallet className="w-3 h-3 shrink-0" />
            {formatManWon(budget)}
          </span>
          <span className="text-amber-300 font-bold flex items-center gap-0.5">
            <Zap className="w-3 h-3 shrink-0" />
            {deanAp}/{maxDeanAp}
          </span>
          <span className="text-amber-200 font-bold flex items-center gap-1">
            <Trophy className="w-3 h-3 text-amber-400 shrink-0" />
            {rank}위/{totalSchools}
          </span>
          <span className="text-sky-200 font-semibold flex items-center gap-1">
            <GraduationCap className="w-3 h-3 text-sky-400 shrink-0" />
            {quota}명(재학 {activeStudents})
          </span>
          <span className="text-purple-200 flex items-center gap-0.5">
            <Sparkles className="w-3 h-3 text-purple-400 shrink-0" />
            {reputation}
          </span>
          <span
            className={`font-semibold flex items-center gap-0.5 ${
              satisfaction >= 70
                ? 'text-emerald-300'
                : satisfaction >= 45
                ? 'text-amber-300'
                : 'text-rose-300'
            }`}
          >
            <Smile className="w-3 h-3 shrink-0" />
            {satisfaction}%
          </span>
        </div>
      </div>

      {/* ===== DESKTOP FULL HUD (lg+) ===== */}
      <div className="hidden lg:block">
        <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60">
          {/* School Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400/25 to-amber-600/15 border border-amber-400/40 flex items-center justify-center shadow-inner">
              <Scale className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-amber-100">{schoolName}</h1>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {endlessMode ? '무한 모드' : '목표: 1위 / 150명'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-tight">
                {MONTH_SCHEDULE_HINTS[month]}
              </p>
            </div>
          </div>

          {/* Date + Progress + Speed Controls */}
          <div className="flex items-center gap-3 bg-[#10182b] border border-slate-700/70 rounded-lg px-3 py-1.5">
            <div className="min-w-[118px]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold text-slate-100 tabular-nums">
                  {year}년차 {month}월
                </span>
                <span className="text-[10px] text-slate-400 tabular-nums">({calendarYear})</span>
              </div>
              <div className="mt-1 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-[width] duration-75"
                  style={{ width: `${Math.min(100, tickProgress)}%` }}
                />
              </div>
            </div>

            <div className="h-6 w-px bg-slate-700/70" />

            <div className="flex items-center gap-1" role="group" aria-label="배속 조절">
              {speedOptions.map((opt) => {
                const active = speed === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setSpeed(opt.value)}
                    className={`px-2 py-1 rounded text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                      active
                        ? opt.value === 0
                          ? 'bg-rose-500/25 text-rose-200 border border-rose-400/60'
                          : 'bg-amber-500/25 text-amber-200 border border-amber-400/70 shadow-[0_0_8px_rgba(245,158,11,0.25)]'
                        : 'bg-slate-800/70 text-slate-400 border border-slate-700/50 hover:text-slate-200 hover:bg-slate-700/70'
                    }`}
                  >
                    {opt.value === 0 ? (
                      <Pause className="w-3 h-3" />
                    ) : opt.value === 1 ? (
                      <Play className="w-3 h-3" />
                    ) : (
                      <FastForward className="w-3 h-3" />
                    )}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resources + Sound Toggle + Title Screen */}
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${
                budget < 0
                  ? 'bg-rose-950/50 border-rose-500/50 text-rose-200'
                  : 'bg-[#10182b] border-emerald-500/30 text-emerald-200'
              }`}
            >
              <Wallet className={`w-4 h-4 ${budget < 0 ? 'text-rose-400' : 'text-emerald-400'}`} />
              <div className="leading-tight">
                <div className="text-[10px] text-slate-400">학교 예산</div>
                <div className="text-xs font-bold tabular-nums">{formatManWon(budget)}원</div>
              </div>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#10182b] border border-amber-500/35">
              <Zap className="w-4 h-4 text-amber-400" />
              <div className="leading-tight">
                <div className="text-[10px] text-slate-400">원장 AP</div>
                <div className="text-xs font-bold text-amber-200 tabular-nums">
                  {deanAp} / {maxDeanAp}
                </div>
              </div>
            </div>

            <button
              onClick={toggleSound}
              title={soundEnabled ? '8-bit 효과음 끄기' : '8-bit 효과음 켜기'}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-slate-800/70 border-amber-500/40 text-amber-300 hover:bg-slate-700/70'
                  : 'bg-slate-900/70 border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={openTitleScreen}
              title="타이틀 화면 / 새 게임"
              className="p-2 rounded-lg bg-slate-800/70 border border-slate-700/60 text-slate-400 hover:text-amber-300 hover:border-amber-500/40 transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Desktop Row 2: Secondary KPI Strip */}
        <div className="px-3.5 py-1.5 bg-[#080d18] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-slate-400">인가 정원</span>
              <span className="font-bold text-sky-200 tabular-nums">{quota}/150명</span>
              <span className="text-slate-600">/</span>
              <span className="text-slate-300 tabular-nums">재학 {activeStudents}명</span>
              {nsuCount > 0 && (
                <span className="text-[11px] text-amber-300/90 tabular-nums">(N수 {nsuCount}명)</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-slate-400">전국 랭킹</span>
              <span className="font-bold text-amber-300 tabular-nums">{rank}위</span>
              <span className="text-slate-500">/ {totalSchools}개교</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-slate-400">명성</span>
              <span className="font-bold text-purple-200 tabular-nums">{reputation}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Smile
                className={`w-3.5 h-3.5 ${
                  satisfaction >= 70
                    ? 'text-emerald-400'
                    : satisfaction >= 45
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              />
              <span className="text-slate-400">만족도</span>
              <span
                className={`font-bold tabular-nums ${
                  satisfaction >= 70
                    ? 'text-emerald-300'
                    : satisfaction >= 45
                    ? 'text-amber-300'
                    : 'text-rose-300'
                }`}
              >
                {satisfaction}%
              </span>
            </div>
          </div>

          <LatestPassRateBadge />
        </div>
      </div>
    </header>
  );
}

function LatestPassRateBadge() {
  const latestBarPassRate = useGameStore((s) => s.latestBarPassRate);
  const alumniCount = useGameStore((s) => s.alumniHallOfFame.length);

  return (
    <div className="flex items-center gap-3 text-[11px]">
      <div className="flex items-center gap-1 text-slate-300">
        <Award className="w-3.5 h-3.5 text-emerald-400" />
        <span className="text-slate-400">최근 변시 합격률</span>
        <span className="font-bold text-emerald-300 tabular-nums">
          {latestBarPassRate.toFixed(1)}%
        </span>
      </div>
      <div className="hidden sm:flex items-center gap-1 text-slate-300">
        <span className="text-slate-500">|</span>
        <span className="text-slate-400">검클빅 명예의 전당</span>
        <span className="font-bold text-amber-300 tabular-nums">{alumniCount}명</span>
      </div>
    </div>
  );
}
