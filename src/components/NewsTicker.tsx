import { Newspaper } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function NewsTicker() {
  const newsFeed = useGameStore((s) => s.newsFeed);
  const tickerText = newsFeed.slice(0, 6).join('     ///     ');

  return (
    <footer className="shrink-0 h-7 lg:h-8 bg-[#070c17] border-t border-slate-800/90 flex items-center overflow-hidden px-2 sm:px-3 gap-2 text-xs">
      <div className="shrink-0 flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold text-[10px] sm:text-[11px]">
        <Newspaper className="w-3 h-3" />
        <span className="hidden sm:inline">법률신문 / 로갤 속보</span>
        <span className="sm:hidden">속보</span>
      </div>
      <div className="flex-1 overflow-hidden relative">
        <div className="animate-ticker text-slate-300 text-[11px]">
          <span className="pr-16">{tickerText}</span>
          <span className="pr-16">{tickerText}</span>
        </div>
      </div>
    </footer>
  );
}
