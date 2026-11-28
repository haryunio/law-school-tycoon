import { AlertTriangle, Crown, Infinity as InfinityIcon, RotateCcw, Trophy } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function EndingModal() {
  const ending = useGameStore((s) => s.ending);
  const schoolName = useGameStore((s) => s.schoolName);
  const continueEndlessMode = useGameStore((s) => s.continueEndlessMode);
  const resetGame = useGameStore((s) => s.resetGame);

  if (!ending) return null;

  if (ending.type === 'VICTORY') {
    return (
      <div className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-2xl bg-gradient-to-b from-[#1a243d] to-[#0b1120] border-2 border-amber-400 shadow-[0_0_70px_rgba(245,158,11,0.35)] p-6 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center mx-auto">
            <Crown className="w-9 h-9 text-amber-300" />
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
              GRAND VICTORY
            </div>
            <h2 className="text-2xl font-black text-white">
              대한민국 최정상 로스쿨 등극!
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-amber-200">{schoolName}</strong>이 부임 {ending.year}년 차(
              {ending.calendarYear}년)에 인가 정원 <strong className="text-emerald-300">150명</strong>과
              전국 로스쿨 종합 랭킹 <strong className="text-amber-300">1위</strong>를 동시에 석권했습니다!
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">달성 시점</div>
              <div className="text-base font-black text-sky-300 tabular-nums mt-0.5">
                {ending.year}년차
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">인가 정원</div>
              <div className="text-base font-black text-emerald-300 tabular-nums mt-0.5">
                {ending.quota}명
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">명예의 전당</div>
              <div className="text-base font-black text-amber-300 tabular-nums mt-0.5">
                {ending.alumniCount}명
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-xs text-amber-200 flex items-center justify-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <span>도전과제 [법조 카르텔 완성] 및 무한 모드가 해금되었습니다!</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              onClick={continueEndlessMode}
              className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <InfinityIcon className="w-4 h-4" />
              <span>무한 모드 이어하기</span>
            </button>
            <button
              onClick={() => resetGame()}
              className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>새 게임 시작</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[75] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-gradient-to-b from-rose-950/50 to-[#0b1120] border-2 border-rose-500/70 shadow-[0_0_60px_rgba(244,63,94,0.3)] p-6 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-9 h-9 text-rose-400" />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-extrabold tracking-widest text-rose-400 uppercase">
            GAME OVER ({ending.year}년차 {ending.calendarYear}년)
          </div>
          <h2 className="text-xl font-black text-white">{ending.title}</h2>
          <p className="text-xs text-slate-300 leading-relaxed">{ending.description}</p>
        </div>

        <button
          onClick={() => resetGame()}
          className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>타이틀로 돌아가 다시 도전하기</span>
        </button>
      </div>
    </div>
  );
}
