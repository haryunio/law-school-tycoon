// Web Audio API 기반 8-bit 레트로 효과음 신디사이저 (외부 오디오 파일 불필요)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'square',
  volume = 0.06,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export type SfxKind =
  | 'click'
  | 'coin'
  | 'build'
  | 'hire'
  | 'ssr'
  | 'fanfare'
  | 'alert'
  | 'counsel';

export function playSfx(kind: SfxKind, enabled: boolean) {
  if (!enabled) return;
  try {
    switch (kind) {
      case 'click':
        playTone(660, 0.05, 'square', 0.035);
        break;
      case 'coin':
        playTone(988, 0.07, 'square', 0.045, 0);
        playTone(1319, 0.14, 'square', 0.045, 0.07);
        break;
      case 'build':
        playTone(220, 0.06, 'triangle', 0.08, 0);
        playTone(330, 0.08, 'square', 0.05, 0.06);
        playTone(440, 0.11, 'square', 0.05, 0.12);
        break;
      case 'counsel':
        playTone(523, 0.08, 'triangle', 0.06, 0);
        playTone(659, 0.12, 'triangle', 0.06, 0.08);
        break;
      case 'hire':
        playTone(523, 0.08, 'square', 0.05, 0);
        playTone(659, 0.08, 'square', 0.05, 0.08);
        playTone(784, 0.14, 'square', 0.05, 0.16);
        break;
      case 'ssr':
        [523, 659, 784, 1047, 1319, 1568].forEach((f, idx) => {
          playTone(f, idx === 5 ? 0.28 : 0.08, 'square', 0.055, idx * 0.07);
        });
        break;
      case 'fanfare':
        [523, 523, 523, 659, 784, 1047].forEach((f, idx) => {
          const delays = [0, 0.1, 0.2, 0.3, 0.42, 0.56];
          const durs = [0.08, 0.08, 0.08, 0.1, 0.12, 0.32];
          playTone(f, durs[idx], 'square', 0.055, delays[idx]);
        });
        break;
      case 'alert':
        playTone(340, 0.12, 'sawtooth', 0.05, 0);
        playTone(260, 0.18, 'sawtooth', 0.05, 0.13);
        break;
    }
  } catch {
    // 브라우저 오디오 정책 차단 시 무시
  }
}
