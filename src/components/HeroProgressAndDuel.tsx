import React from 'react';
import type { TallySummary } from '../utils/tally';

interface HeroProgressAndDuelProps {
  summary: TallySummary;
  roundNumber: number;
  showKpiStrip?: boolean;
  isProjector?: boolean;
}

export const HeroProgressAndDuel: React.FC<HeroProgressAndDuelProps> = ({
  summary,
  roundNumber,
  showKpiStrip = true,
  isProjector = false,
}) => {
  const { reconciliation, duel, isTiedAtTop, tiedLeaders } = summary;
  const turnoutPct = reconciliation.turnoutPercent;
  const hasDpt = reconciliation.dptTotal !== null && reconciliation.dptTotal > 0;

  return (
    <div className="space-y-3">
      {showKpiStrip && (
        <div className="surface-card rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Suara Masuk{roundNumber > 1 ? ` · Putaran ${roundNumber}` : ''}
              </div>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-3xl font-extrabold mono-num proj-scale-score">
                  {reconciliation.totalEntered}
                </span>
                <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  dari DPT:{' '}
                  <strong className="mono-num">
                    {reconciliation.dptTotal !== null ? reconciliation.dptTotal : '—'}
                  </strong>
                  {turnoutPct !== null ? ` (${turnoutPct}%)` : ''}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-right">
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Suara Sah</div>
                <div className="text-lg font-bold mono-num" style={{ color: 'var(--accent-green-bright)' }}>
                  {reconciliation.totalValid}
                </div>
              </div>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Tidak Sah</div>
                <div className="text-lg font-bold mono-num" style={{ color: 'var(--accent-red)' }}>
                  {reconciliation.totalInvalid}
                </div>
              </div>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Sisa DPT</div>
                <div className="text-lg font-bold mono-num" style={{ color: 'var(--text-primary)' }}>
                  {reconciliation.remainingDpt !== null ? reconciliation.remainingDpt : '—'}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <div
              className="w-full h-2.5 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bg-surface-2)' }}
            >
              <div
                className="h-full rounded-full transition-[width] duration-200"
                style={{
                  width: hasDpt && turnoutPct !== null ? `${Math.min(100, turnoutPct)}%` : '0%',
                  backgroundColor: 'var(--accent-blue-bright)',
                }}
              />
            </div>
            {!hasDpt && !isProjector && (
              <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                Angka DPT belum diisi di Pengaturan — persentase partisipasi menampilkan tanda —.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Head-to-Head Duel Bar (#1 vs #2) */}
      {duel.first && (
        <div className="surface-card rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
              <span style={{ color: 'var(--text-muted)' }}>Duel Puncak #1 vs #2</span>
              {duel.firstReachedFiftyPercent && !isTiedAtTop && (
                <span
                  className="px-2 py-0.5 rounded text-[11px]"
                  style={{
                    backgroundColor: 'var(--accent-green-soft)',
                    color: 'var(--accent-green-bright)',
                  }}
                >
                  &gt;50% ({duel.majorityThresholdVotes}+ suara)
                </span>
              )}
            </div>

            {isTiedAtTop ? (
              <span
                className="px-2.5 py-0.5 rounded text-xs font-extrabold tracking-wide"
                style={{
                  backgroundColor: 'var(--accent-gold-soft)',
                  color: 'var(--accent-gold-bright)',
                }}
              >
                SERI MUTLAK ({tiedLeaders.length} CALON · {duel.first.votes} SUARA)
              </span>
            ) : (
              <span
                className="px-2.5 py-0.5 rounded text-xs font-extrabold tracking-wide"
                style={{
                  backgroundColor: 'var(--accent-blue-soft)',
                  color: 'var(--accent-blue-bright)',
                }}
              >
                UNGGUL +{duel.margin} SUARA
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 text-sm mb-2">
            <div className="min-w-0">
              <span
                className="font-bold truncate block"
                style={{
                  color: isTiedAtTop ? 'var(--accent-gold-bright)' : 'var(--text-primary)',
                }}
              >
                {isTiedAtTop ? 'SERI: ' : '#1 '}
                {duel.first.name}
              </span>
              <span className="text-xs mono-num" style={{ color: 'var(--text-muted)' }}>
                {duel.first.votes} suara ({duel.first.percentage}%)
              </span>
            </div>

            {duel.second ? (
              <div className="text-right min-w-0">
                <span
                  className="font-bold truncate block"
                  style={{
                    color: duel.isTie ? 'var(--accent-gold-bright)' : 'var(--text-primary)',
                  }}
                >
                  {duel.isTie ? 'SERI: ' : '#2 '}
                  {duel.second.name}
                </span>
                <span className="text-xs mono-num" style={{ color: 'var(--text-muted)' }}>
                  {duel.second.votes} suara ({duel.second.percentage}%)
                </span>
              </div>
            ) : (
              <div className="text-right text-xs" style={{ color: 'var(--text-muted)' }}>
                Menunggu calon kedua
              </div>
            )}
          </div>

          <div
            className="relative w-full h-5 rounded-lg overflow-hidden flex"
            style={{ backgroundColor: 'var(--bg-surface-2)' }}
          >
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${duel.second ? duel.firstShareOfTopTwo : 100}%`,
                backgroundColor: isTiedAtTop ? 'var(--accent-gold)' : 'var(--duel-left)',
              }}
            />
            {duel.second && (
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${duel.secondShareOfTopTwo}%`,
                  backgroundColor: duel.isTie ? 'var(--accent-gold-bright)' : 'var(--duel-right)',
                }}
              />
            )}
            {/* 50% threshold vertical line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white/90"
              style={{ left: '50%' }}
              title="Batas 50%"
            />
          </div>
          <div className="flex justify-center mt-1">
            <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              ▲ Garis Tengah 50% Duel
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
