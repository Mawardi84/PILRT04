import React from 'react';
import type {
  CandidateStat,
  ScoreboardLayoutMode,
} from '../../types/election';
import { CandidateAvatar } from '../CandidateAvatar';
import { MergeIcon } from '../Icons';

interface ScoreboardViewProps {
  candidates: CandidateStat[];
  candidatePhotos: Record<string, string>;
  isTiedAtTop: boolean;
  layoutMode: ScoreboardLayoutMode;
  showPercentages: boolean;
  showMiniTallyDots: boolean;
  lastPulseCandidate: string | null;
  lastPulseAt: number | null;
  isOperator?: boolean;
  onChangeLayout?: (mode: ScoreboardLayoutMode) => void;
  onTogglePercentages?: () => void;
  onToggleMiniTallyDots?: () => void;
  onOpenMerge?: (candidateName: string) => void;
  onUploadPhoto?: (candidateName: string, dataUrl: string) => void;
  onRemovePhoto?: (candidateName: string) => void;
  onIncrementCandidate?: (candidateName: string) => void;
  onDecrementCandidate?: (candidateName: string) => void;
}

const MiniTallyDots: React.FC<{ votes: number }> = ({ votes }) => {
  const fullBundles = Math.min(8, Math.floor(votes / 5));
  const remainder = votes % 5;
  const overflow = votes > 40 ? votes - 40 : 0;

  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-1.5" aria-label={`${votes} turus mini`}>
      {Array.from({ length: fullBundles }).map((_, idx) => (
        <span
          key={idx}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-current/25 text-[10px] font-mono opacity-80"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
        </span>
      ))}
      {remainder > 0 && (
        <span className="inline-flex items-center gap-0.5 px-1 py-0.5">
          {Array.from({ length: remainder }).map((_, idx) => (
            <span key={idx} className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
          ))}
        </span>
      )}
      {overflow > 0 && (
        <span className="text-[11px] font-mono opacity-75">+{overflow}</span>
      )}
    </div>
  );
};

const RankDeltaLabel: React.FC<{ delta: CandidateStat['rankDelta'] }> = ({ delta }) => {
  if (delta === 'up') {
    return (
      <span className="text-xs font-semibold" style={{ color: 'var(--accent-green-bright)' }}>
        ▲ Naik
      </span>
    );
  }
  if (delta === 'down') {
    return (
      <span className="text-xs font-semibold" style={{ color: 'var(--accent-red)' }}>
        ▼ Turun
      </span>
    );
  }
  if (delta === 'new') {
    return (
      <span className="text-xs font-semibold" style={{ color: 'var(--accent-blue-bright)' }}>
        ★ Baru
      </span>
    );
  }
  return (
    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
      • Tetap
    </span>
  );
};

export const ScoreboardView: React.FC<ScoreboardViewProps> = ({
  candidates,
  candidatePhotos,
  isTiedAtTop,
  layoutMode,
  showPercentages,
  showMiniTallyDots,
  lastPulseCandidate,
  lastPulseAt,
  isOperator = false,
  onChangeLayout,
  onTogglePercentages,
  onToggleMiniTallyDots,
  onOpenMerge,
  onUploadPhoto,
  onRemovePhoto,
  onIncrementCandidate,
  onDecrementCandidate,
}) => {
  const isFreshPulse = (name: string) =>
    lastPulseCandidate !== null &&
    lastPulseAt !== null &&
    lastPulseCandidate.toLowerCase() === name.toLowerCase() &&
    Date.now() - lastPulseAt < 3500;

  if (candidates.length === 0) {
    return (
      <div className="surface-card rounded-xl p-10 text-center">
        <p className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
          Belum Ada Suara Sah Masuk
        </p>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Masukkan nama calon pada panel Meja Hitung untuk memulai perolehan suara secara langsung.
        </p>
      </div>
    );
  }

  // Determine podium card visual tier:
  // ALL top-tied leaders MUST be gold and labeled SERI (never #1 Gold and #2 Silver!)
  const getTierClass = (c: CandidateStat): string => {
    if (c.isTiedLeader) return 'podium-gold-card';
    if (c.rank === 1) return 'podium-gold-card';
    if (c.rank === 2) return 'podium-silver-card';
    if (c.rank === 3) return 'podium-bronze-card';
    return 'surface-sub';
  };

  const getRankBadgeLabel = (c: CandidateStat): string => {
    if (c.isTiedLeader) return 'SERI #1';
    return `#${c.rank}`;
  };

  const podiumCandidates =
    layoutMode === 'podium-list'
      ? isTiedAtTop
        ? candidates.filter((c) => c.isTiedLeader || c.rank <= 3)
        : candidates.slice(0, 3)
      : [];

  const remainingCandidates =
    layoutMode === 'podium-list'
      ? candidates.filter((c) => !podiumCandidates.some((p) => p.name === c.name))
      : candidates;

  const leaderVotes = candidates[0]?.votes ?? 0;
  const runnerUp = candidates.find((c) => c.votes < leaderVotes);

  const getLiveMarginLabel = (c: CandidateStat): string => {
    if (c.isTiedLeader) return 'Seri mutlak di puncak';
    if (c.rank === 1) {
      if (!runnerUp) return 'Memimpin tunggal sementara';
      const diff = c.votes - runnerUp.votes;
      return `Unggul ${diff} suara dari #${runnerUp.rank}`;
    }
    const gap = leaderVotes - c.votes;
    if (gap === 0) return 'Sama dengan puncak';
    return `Tertinggal ${gap} suara dari #1`;
  };

  return (
    <div className="space-y-4">
      {isOperator && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <div className="flex items-center gap-1 p-1 rounded-lg surface-sub">
            <button
              type="button"
              onClick={() => onChangeLayout?.('podium-list')}
              className="px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={
                layoutMode === 'podium-list'
                  ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              Podium + Daftar
            </button>
            <button
              type="button"
              onClick={() => onChangeLayout?.('full-list')}
              className="px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={
                layoutMode === 'full-list'
                  ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              Daftar Penuh
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePercentages}
              className="px-3 py-1.5 text-xs font-medium rounded-lg surface-sub transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                color: showPercentages ? 'var(--accent-blue-bright)' : 'var(--text-muted)',
              }}
            >
              {showPercentages ? '✓ Persentase' : 'Persentase'}
            </button>
            <button
              type="button"
              onClick={onToggleMiniTallyDots}
              className="px-3 py-1.5 text-xs font-medium rounded-lg surface-sub transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                color: showMiniTallyDots ? 'var(--accent-blue-bright)' : 'var(--text-muted)',
              }}
            >
              {showMiniTallyDots ? '✓ Titik Turus Mini' : 'Titik Turus Mini'}
            </button>
          </div>
        </div>
      )}

      {podiumCandidates.length > 0 && (
        <div
          className={`grid gap-3 ${
            podiumCandidates.length === 1
              ? 'grid-cols-1'
              : podiumCandidates.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-3'
          }`}
        >
          {podiumCandidates.map((c) => {
            const pulsed = isFreshPulse(c.name);
            return (
              <div
                key={`${c.name}-${pulsed ? lastPulseAt : 'static'}`}
                className={`rounded-xl p-4 flex flex-col justify-between transition-transform ${getTierClass(
                  c
                )} ${pulsed ? 'vote-pulse' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-bold tracking-wide uppercase tabular-nums"
                      style={{
                        color:
                          c.isTiedLeader || c.rank === 1
                            ? 'var(--accent-gold-bright)'
                            : 'var(--text-secondary)',
                      }}
                    >
                      {getRankBadgeLabel(c)}
                      {c.isTiedLeader ? ' · SERI' : c.rank === 1 ? ' · MEMIMPIN' : ''}
                    </span>

                    <div className="flex items-center gap-2">
                      {pulsed && (
                        <span
                          className="text-xs font-bold px-2 py-0.5 rounded"
                          style={{
                            backgroundColor: 'var(--accent-green-soft)',
                            color: 'var(--accent-green-bright)',
                          }}
                        >
                          +1
                        </span>
                      )}
                      <RankDeltaLabel delta={c.rankDelta} />
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CandidateAvatar
                        name={c.name}
                        photos={candidatePhotos}
                        size="sm"
                        isGold={c.isTiedLeader || c.rank === 1}
                        editable={isOperator}
                        onUploadPhoto={onUploadPhoto}
                        onRemovePhoto={onRemovePhoto}
                      />
                      <h3
                        className="text-base font-bold leading-tight proj-scale-name break-words"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {c.name}
                      </h3>
                    </div>
                    {isOperator && onOpenMerge && (
                      <button
                        type="button"
                        onClick={() => onOpenMerge(c.name)}
                        title={`Gabung ejaan nama ${c.name}`}
                        aria-label={`Gabung nama ${c.name}`}
                        className="p-1.5 rounded-md surface-sub hover:opacity-80 cursor-pointer shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <MergeIcon className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-current/15">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span
                        className="text-3xl font-extrabold mono-num proj-scale-score"
                        style={{
                          color:
                            c.isTiedLeader || c.rank === 1
                              ? 'var(--accent-gold-bright)'
                              : 'var(--text-primary)',
                        }}
                      >
                        {c.votes}
                      </span>
                      <span className="text-xs font-medium truncate" style={{ color: 'var(--text-muted)' }}>
                        suara sah{showPercentages ? ` · ${c.percentage}%` : ''}
                      </span>
                    </div>

                    {isOperator && onIncrementCandidate && onDecrementCandidate && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDecrementCandidate(c.name)}
                          disabled={c.votes <= 0}
                          aria-label={`Kurangi 1 suara ${c.name}`}
                          title={`Kurangi 1 suara ${c.name}`}
                          className="w-8 h-8 rounded-lg font-black text-base leading-none flex items-center justify-center border transition-transform active:scale-95 hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          style={{
                            backgroundColor: 'var(--accent-red-soft)',
                            borderColor: 'rgba(239, 68, 68, 0.35)',
                            color: 'var(--accent-red)',
                          }}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => onIncrementCandidate(c.name)}
                          aria-label={`Tambah 1 suara ${c.name}`}
                          title={`Tambah 1 suara ${c.name}`}
                          className="w-8 h-8 rounded-lg font-black text-base leading-none flex items-center justify-center border transition-transform active:scale-95 hover:opacity-90 cursor-pointer"
                          style={{
                            backgroundColor: 'var(--accent-green-soft)',
                            borderColor: 'rgba(16, 185, 129, 0.35)',
                            color: 'var(--accent-green-bright)',
                          }}
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Thin live share & margin bar */}
                  <div className="mt-2 space-y-1">
                    <div
                      className="w-full h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'rgba(148, 163, 184, 0.22)' }}
                    >
                      <div
                        className="h-full rounded-full transition-[width] duration-500 ease-out"
                        style={{
                          width: `${Math.max(4, Math.min(100, c.percentage))}%`,
                          background:
                            c.isTiedLeader || c.rank === 1
                              ? 'linear-gradient(90deg, var(--accent-gold), var(--accent-gold-bright))'
                              : 'linear-gradient(90deg, var(--accent-blue), var(--accent-blue-bright))',
                        }}
                      />
                    </div>
                    <div
                      className="text-[11px] font-semibold tabular-nums"
                      style={{
                        color:
                          c.isTiedLeader || c.rank === 1
                            ? 'var(--accent-gold-bright)'
                            : 'var(--text-muted)',
                      }}
                    >
                      {getLiveMarginLabel(c)}
                    </div>
                  </div>

                  {showMiniTallyDots && <MiniTallyDots votes={c.votes} />}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {remainingCandidates.length > 0 && (
        <div className="space-y-2">
          {remainingCandidates.map((c) => {
            const pulsed = isFreshPulse(c.name);
            return (
              <div
                key={`${c.name}-${pulsed ? lastPulseAt : 'list'}`}
                className={`rounded-xl px-4 py-3 flex items-center justify-between gap-3 ${
                  layoutMode === 'full-list' ? getTierClass(c) : 'surface-sub'
                } ${pulsed ? 'vote-pulse' : ''}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="mono-num font-bold text-sm w-16 shrink-0"
                    style={{
                      color:
                        c.isTiedLeader || c.rank === 1
                          ? 'var(--accent-gold-bright)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    {c.isTiedLeader ? 'SERI #1' : `#${c.rank}`}
                  </span>
                  <CandidateAvatar
                    name={c.name}
                    photos={candidatePhotos}
                    size="sm"
                    isGold={c.isTiedLeader || c.rank === 1}
                    editable={isOperator}
                    onUploadPhoto={onUploadPhoto}
                    onRemovePhoto={onRemovePhoto}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="font-semibold text-base truncate proj-scale-name"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {c.name}
                      </span>
                      {c.isTiedLeader && (
                        <span
                          className="text-[11px] font-bold px-1.5 py-0.5 rounded"
                          style={{
                            backgroundColor: 'var(--accent-gold-soft)',
                            color: 'var(--accent-gold-bright)',
                          }}
                        >
                          SERI
                        </span>
                      )}
                      <RankDeltaLabel delta={c.rankDelta} />
                    </div>
                    {showMiniTallyDots && <MiniTallyDots votes={c.votes} />}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {pulsed && (
                    <span
                      className="text-xs font-bold px-2 py-0.5 rounded"
                      style={{
                        backgroundColor: 'var(--accent-green-soft)',
                        color: 'var(--accent-green-bright)',
                      }}
                    >
                      +1
                    </span>
                  )}
                  <div className="text-right">
                    <div className="text-xl font-bold mono-num" style={{ color: 'var(--text-primary)' }}>
                      {c.votes}
                    </div>
                    {showPercentages && (
                      <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {c.percentage}%
                      </div>
                    )}
                  </div>
                  {isOperator && onIncrementCandidate && onDecrementCandidate && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDecrementCandidate(c.name)}
                        disabled={c.votes <= 0}
                        aria-label={`Kurangi 1 suara ${c.name}`}
                        title={`Kurangi 1 suara ${c.name}`}
                        className="w-8 h-8 rounded-lg font-black text-base leading-none flex items-center justify-center border transition-transform active:scale-95 hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent-red-soft)',
                          borderColor: 'rgba(239, 68, 68, 0.35)',
                          color: 'var(--accent-red)',
                        }}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => onIncrementCandidate(c.name)}
                        aria-label={`Tambah 1 suara ${c.name}`}
                        title={`Tambah 1 suara ${c.name}`}
                        className="w-8 h-8 rounded-lg font-black text-base leading-none flex items-center justify-center border transition-transform active:scale-95 hover:opacity-90 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent-green-soft)',
                          borderColor: 'rgba(16, 185, 129, 0.35)',
                          color: 'var(--accent-green-bright)',
                        }}
                      >
                        +
                      </button>
                    </div>
                  )}
                  {isOperator && onOpenMerge && (
                    <button
                      type="button"
                      onClick={() => onOpenMerge(c.name)}
                      title={`Gabung nama ${c.name}`}
                      aria-label={`Gabung nama ${c.name}`}
                      className="p-1.5 rounded-md surface-card hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <MergeIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
