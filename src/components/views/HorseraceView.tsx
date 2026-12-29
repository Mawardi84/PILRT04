import React from 'react';
import type { CandidateStat } from '../../types/election';
import { CandidateAvatar } from '../CandidateAvatar';

interface HorseraceViewProps {
  candidates: CandidateStat[];
  candidatePhotos?: Record<string, string>;
  showPercentages: boolean;
}

export const HorseraceView: React.FC<HorseraceViewProps> = ({
  candidates,
  candidatePhotos = {},
  showPercentages,
}) => {
  if (candidates.length === 0) {
    return (
      <div className="surface-card rounded-xl p-10 text-center">
        <p className="text-base font-semibold">Belum Ada Data Grafik Horserace</p>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Grafik batang horizontal akan muncul secara otomatis setelah suara sah masuk.
        </p>
      </div>
    );
  }

  const maxVotes = Math.max(...candidates.map((c) => c.votes), 1);

  return (
    <div className="surface-card rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <h3 className="text-base font-bold proj-scale-title">
          Grafik Balapan Suara (Horserace Live)
        </h3>
        <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {candidates.length} calon terjaring
        </span>
      </div>

      <div className="space-y-3.5">
        {candidates.map((c) => {
          const widthPct = Math.max(4, Math.round((c.votes / maxVotes) * 100));
          const isGold = c.isTiedLeader || c.rank === 1;
          return (
            <div key={c.name} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="mono-num font-bold w-14 shrink-0"
                    style={{
                      color: isGold ? 'var(--accent-gold-bright)' : 'var(--text-muted)',
                    }}
                  >
                    {c.isTiedLeader ? 'SERI #1' : `#${c.rank}`}
                  </span>
                  <CandidateAvatar
                    name={c.name}
                    photos={candidatePhotos}
                    size="xs"
                    isGold={isGold}
                  />
                  <span
                    className="font-semibold truncate proj-scale-name"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {c.name}
                  </span>
                </div>
                <div className="mono-num font-bold shrink-0" style={{ color: 'var(--text-primary)' }}>
                  {c.votes} suara
                  {showPercentages ? (
                    <span className="ml-2 text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                      ({c.percentage}%)
                    </span>
                  ) : null}
                </div>
              </div>

              <div
                className="w-full h-6 rounded-lg overflow-hidden p-0.5"
                style={{ backgroundColor: 'var(--bg-surface-2)' }}
              >
                <div
                  className="h-full rounded-md transition-all duration-500 ease-out flex items-center justify-end pr-2"
                  style={{
                    width: `${widthPct}%`,
                    background: isGold
                      ? 'linear-gradient(90deg, var(--accent-gold), var(--accent-gold-bright))'
                      : 'linear-gradient(90deg, var(--accent-blue), var(--accent-blue-bright))',
                    color: isGold ? '#0f172a' : '#ffffff',
                  }}
                >
                  <span className="text-[11px] font-bold mono-num">{c.votes}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
