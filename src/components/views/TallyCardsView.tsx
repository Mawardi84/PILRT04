import React from 'react';
import type { CandidateStat } from '../../types/election';
import { CandidateAvatar } from '../CandidateAvatar';

interface TallyCardsViewProps {
  candidates: CandidateStat[];
  candidatePhotos?: Record<string, string>;
  showPercentages: boolean;
}

const TallyBundleSvg: React.FC<{ count: number }> = ({ count }) => {
  const clamped = Math.max(0, Math.min(5, count));
  const verticals = Math.min(4, clamped);
  const hasDiagonal = clamped === 5;

  return (
    <svg
      width="34"
      height="28"
      viewBox="0 0 34 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-label={`${clamped} turus`}
    >
      {Array.from({ length: verticals }).map((_, idx) => {
        const x = 5 + idx * 6.5;
        return (
          <line
            key={idx}
            x1={x}
            y1="4"
            x2={x}
            y2="24"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        );
      })}
      {hasDiagonal && (
        <line
          x1="2"
          y1="22"
          x2="29"
          y2="6"
          stroke="var(--accent-gold-bright)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};

export const TallyCardsView: React.FC<TallyCardsViewProps> = ({
  candidates,
  candidatePhotos = {},
  showPercentages,
}) => {
  if (candidates.length === 0) {
    return (
      <div className="surface-card rounded-xl p-10 text-center">
        <p className="text-base font-semibold">Belum Ada Kartu Turus</p>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Kartu ikatan 5 garis turus SVG akan muncul otomatis ketika suara sah dicatat.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {candidates.map((c) => {
        const bundles = Math.floor(c.votes / 5);
        const rem = c.votes % 5;
        const isGold = c.isTiedLeader || c.rank === 1;

        return (
          <div
            key={c.name}
            className={`rounded-xl p-4 flex flex-col justify-between ${
              isGold ? 'podium-gold-card' : 'surface-card'
            }`}
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-current/15">
              <div className="flex items-center gap-2.5 min-w-0">
                <CandidateAvatar
                  name={c.name}
                  photos={candidatePhotos}
                  size="md"
                  isGold={isGold}
                />
                <div className="min-w-0">
                  <div
                    className="text-xs font-bold uppercase tracking-wide"
                    style={{
                      color: isGold ? 'var(--accent-gold-bright)' : 'var(--text-muted)',
                    }}
                  >
                    {c.isTiedLeader ? 'SERI #1' : `Peringkat #${c.rank}`}
                  </div>
                  <h4 className="text-lg font-bold mt-0.5 truncate proj-scale-name">{c.name}</h4>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-extrabold mono-num proj-scale-score">
                  {c.votes}
                </div>
                {showPercentages && (
                  <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {c.percentage}%
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 flex flex-wrap items-center gap-2.5 min-h-[48px]">
              {Array.from({ length: bundles }).map((_, idx) => (
                <TallyBundleSvg key={`b-${idx}`} count={5} />
              ))}
              {rem > 0 && <TallyBundleSvg count={rem} />}
            </div>
          </div>
        );
      })}
    </div>
  );
};
