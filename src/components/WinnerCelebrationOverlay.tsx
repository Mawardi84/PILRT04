import React, { useCallback, useEffect, useRef } from 'react';
import type { ElectionState } from '../types/election';
import type { TallySummary } from '../utils/tally';
import { CandidateAvatar } from './CandidateAvatar';
import { CloseIcon, SparklesIcon, TrophyIcon } from './Icons';

interface WinnerCelebrationOverlayProps {
  state: ElectionState;
  summary: TallySummary;
  confettiEnabled: boolean;
  onToggleConfetti?: () => void;
  onClose?: () => void;
  isEmbedded?: boolean;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'rect' | 'circle';
  alpha: number;
}

const CONFETTI_COLORS = [
  '#fbbf24',
  '#f59e0b',
  '#fde68a',
  '#38bdf8',
  '#34d399',
  '#f8fafc',
  '#fb7185',
];

export const WinnerCelebrationOverlay: React.FC<WinnerCelebrationOverlayProps> = ({
  state,
  summary,
  confettiEnabled,
  onToggleConfetti,
  onClose,
  isEmbedded = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<ConfettiParticle[]>([]);
  const animRef = useRef<number | null>(null);

  const winnerName = state.tieResolution.winnerName;
  const winnerStat = summary.candidates.find(
    (c) => c.name.trim().toLowerCase() === winnerName.trim().toLowerCase()
  );

  const launchConfetti = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.width;
    const height = canvas.height;
    if (width <= 0 || height <= 0) return;

    const fresh: ConfettiParticle[] = [];
    for (let i = 0; i < 120; i += 1) {
      const fromLeft = i % 2 === 0;
      fresh.push({
        x: fromLeft ? width * 0.12 : width * 0.88,
        y: height * 0.32 + (Math.random() - 0.5) * 80,
        vx: (fromLeft ? 1 : -1) * (3.5 + Math.random() * 8.5),
        vy: -5.5 - Math.random() * 8.5,
        size: 5 + Math.random() * 7,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        shape: Math.random() > 0.35 ? 'rect' : 'circle',
        alpha: 1,
      });
    }
    particlesRef.current = [...particlesRef.current.slice(-60), ...fresh];

    if (animRef.current !== null) return;

    const tick = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        animRef.current = null;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const next: ConfettiParticle[] = [];
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22; // gravity
        p.vx *= 0.99;
        p.rotation += p.vRot;
        if (p.y > canvas.height * 0.85) {
          p.alpha -= 0.025;
        }
        if (p.alpha > 0.02 && p.y < canvas.height + 40) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          if (p.shape === 'rect') {
            ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          next.push(p);
        }
      }

      particlesRef.current = next;
      if (next.length > 0) {
        animRef.current = window.requestAnimationFrame(tick);
      } else {
        animRef.current = null;
      }
    };

    animRef.current = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth || window.innerWidth;
      canvas.height = parent.clientHeight || window.innerHeight;
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => {
      window.removeEventListener('resize', syncSize);
      if (animRef.current !== null) {
        window.cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (confettiEnabled) {
      const timer = window.setTimeout(() => {
        launchConfetti();
      }, 180);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [confettiEnabled, winnerName, launchConfetti]);

  const modeSubtitle =
    state.tieResolution.mode === 'transferred_to_second'
      ? 'Ditetapkan melalui pengalihan ke peringkat kedua (Pasal 7)'
      : state.tieResolution.mode === 'musyawarah_mufakat'
        ? 'Ditetapkan melalui Musyawarah Mufakat Forum Saksi (Pasal 7)'
        : `Peraih suara terbanyak sah · Putaran ${state.currentRound}`;

  return (
    <div
      className={`${
        isEmbedded ? 'absolute inset-0' : 'fixed inset-0'
      } z-50 flex items-center justify-center p-4 md:p-8 overflow-y-auto`}
      style={{
        background:
          'radial-gradient(circle at 50% 25%, rgba(217, 119, 6, 0.28) 0%, rgba(7, 13, 26, 0.96) 55%, rgba(3, 7, 18, 0.99) 100%)',
        color: '#f8fafc',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Penetapan Pemenang Pemilihan Ketua RT 04 RW 04 Ngabean"
    >
      {/* Pure Canvas Confetti Layer */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Top Controls */}
      <div className="absolute top-4 right-4 z-20 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (!confettiEnabled && onToggleConfetti) {
              onToggleConfetti();
            }
            launchConfetti();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold cursor-pointer border transition-colors"
          style={{
            backgroundColor: 'rgba(251, 191, 36, 0.18)',
            borderColor: 'rgba(251, 191, 36, 0.55)',
            color: '#fde68a',
          }}
        >
          <SparklesIcon className="w-3.5 h-3.5" />
          <span>Konfetti / Selebrasi</span>
        </button>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup layar pemenang"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer border border-white/20 bg-white/10 hover:bg-white/20 text-white"
          >
            <CloseIcon className="w-3.5 h-3.5" />
            <span>Tutup</span>
          </button>
        )}
      </div>

      {/* Main Winner Card */}
      <div
        className="winner-stage-card relative z-10 max-w-2xl w-full rounded-3xl p-6 md:p-10 text-center border"
        style={{
          background:
            'linear-gradient(160deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.96) 100%)',
          borderColor: 'rgba(251, 191, 36, 0.65)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(251, 191, 36, 0.25) inset',
        }}
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300"
          style={{
            backgroundColor: 'rgba(251, 191, 36, 0.14)',
            borderColor: 'rgba(251, 191, 36, 0.4)',
          }}
        >
          <TrophyIcon className="w-4 h-4" />
          <span>Ketua RT 04 RW 04 Ngabean Terpilih</span>
        </div>

        <div className="mt-6 flex justify-center">
          <div className="rounded-full p-1 winner-halo">
            <CandidateAvatar
              name={winnerName}
              photos={state.candidatePhotos}
              size="xl"
              isGold
            />
          </div>
        </div>

        <h2
          className="mt-6 text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight"
          style={{ color: '#fef3c7' }}
        >
          {winnerName}
        </h2>

        <p className="mt-2 text-sm text-slate-300">{modeSubtitle}</p>

        {state.admin.termPeriod.trim() && (
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-amber-300/90">
            Masa Bakti {state.admin.termPeriod.trim()}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl p-3.5 bg-white/5 border border-white/10">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Perolehan Suara
            </div>
            <div className="mt-1 text-2xl md:text-3xl font-extrabold mono-num text-amber-300">
              {winnerStat ? winnerStat.votes : '—'}
            </div>
          </div>
          <div className="rounded-2xl p-3.5 bg-white/5 border border-white/10">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Persentase Sah
            </div>
            <div className="mt-1 text-2xl md:text-3xl font-extrabold mono-num text-emerald-300">
              {winnerStat ? `${winnerStat.percentage}%` : '—'}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-2xl p-3.5 bg-white/5 border border-white/10">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Total Suara Sah
            </div>
            <div className="mt-1 text-2xl md:text-3xl font-extrabold mono-num text-sky-300">
              {summary.reconciliation.totalValid}
            </div>
          </div>
        </div>

        <div className="mt-5 text-xs text-slate-400 space-y-1">
          {state.tieResolution.decidedAtText && (
            <div className="mono-num">
              Ditetapkan &amp; dikunci pukul {state.tieResolution.decidedAtText} WIB
            </div>
          )}
          <div>Kelurahan Gunungpati · Kecamatan Gunungpati · Kota Semarang</div>
        </div>
      </div>
    </div>
  );
};
