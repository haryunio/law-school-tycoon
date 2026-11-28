import { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rot: number;
  vRot: number;
}

const PALETTES = {
  gold: ['#fbbf24', '#fde68a', '#f59e0b', '#ffffff', '#34d399'],
  emerald: ['#34d399', '#10b981', '#a7f3d0', '#fbbf24', '#ffffff'],
  purple: ['#c084fc', '#a855f7', '#fbbf24', '#e9d5ff', '#38bdf8'],
};

export function CelebrationOverlay() {
  const celebration = useGameStore((s) => s.celebration);
  const dismissCelebration = useGameStore((s) => s.dismissCelebration);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!celebration) return;

    const timer = window.setTimeout(() => {
      dismissCelebration();
    }, 3400);

    const canvas = canvasRef.current;
    if (!canvas) return () => window.clearTimeout(timer);

    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => window.clearTimeout(timer);

    const colors = PALETTES[celebration.tone];
    const particles: Particle[] = [];
    for (let i = 0; i < 90; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      const speed = 5 + Math.random() * 11;
      particles.push({
        x: w * (0.25 + Math.random() * 0.5),
        y: h * 0.45,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
      });
    }

    let rafId = 0;
    const animate = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.vx *= 0.99;
        p.rot += p.vRot;
        p.alpha -= 0.0085;
        if (p.alpha > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      }
      if (alive) {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(rafId);
    };
  }, [celebration, dismissCelebration]);

  if (!celebration) return null;

  const toneStyle =
    celebration.tone === 'gold'
      ? 'from-amber-500/30 via-[#151e34]/95 to-amber-600/25 border-amber-400/80 text-amber-100'
      : celebration.tone === 'purple'
      ? 'from-purple-500/30 via-[#151e34]/95 to-amber-500/25 border-purple-400/80 text-purple-100'
      : 'from-emerald-500/30 via-[#151e34]/95 to-sky-500/25 border-emerald-400/80 text-emerald-100';

  return (
    <div className="fixed inset-0 z-[60] pointer-events-none flex items-start justify-center pt-16">
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none" />
      <div
        className={`relative px-6 py-3.5 rounded-2xl border-2 bg-gradient-to-r shadow-[0_0_45px_rgba(245,158,11,0.35)] backdrop-blur-md flex items-center gap-3 animate-bounce ${toneStyle}`}
      >
        <Sparkles className="w-6 h-6 text-amber-300 shrink-0" />
        <div>
          <div className="text-sm font-black tracking-tight">{celebration.title}</div>
          <div className="text-xs opacity-90 mt-0.5">{celebration.subtitle}</div>
        </div>
      </div>
    </div>
  );
}
