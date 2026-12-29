import React, { useEffect, useState } from 'react';
import type { ElectionState } from '../types/election';
import { computeTallySummary } from '../utils/tally';
import { CandidateAvatar } from './CandidateAvatar';
import { HeroProgressAndDuel } from './HeroProgressAndDuel';
import {
  FreezeIcon,
  MaximizeIcon,
  MinimizeIcon,
  ShieldLogoIcon,
  SparklesIcon,
} from './Icons';
import { TickerAndLowerThird } from './TickerAndLowerThird';
import { WinnerCelebrationOverlay } from './WinnerCelebrationOverlay';
import { HorseraceView } from './views/HorseraceView';
import { RecapTableView } from './views/RecapTableView';
import { ScoreboardView } from './views/ScoreboardView';
import { TallyCardsView } from './views/TallyCardsView';

interface ProjectorViewProps {
  state: ElectionState;
  isEmbeddedSplit?: boolean;
  fullscreenNotice?: boolean;
  onExitMirrorFullscreen?: () => void;
  onDismissWinnerStage?: () => void;
  onShowWinnerStage?: () => void;
  onToggleConfetti?: () => void;
}

export const ProjectorView: React.FC<ProjectorViewProps> = ({
  state,
  isEmbeddedSplit = false,
  fullscreenNotice = false,
  onExitMirrorFullscreen,
  onDismissWinnerStage,
  onShowWinnerStage,
  onToggleConfetti,
}) => {
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
  const [localFsBlocked, setLocalFsBlocked] = useState(false);

  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  );

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsNativeFullscreen(active);
      if (active) setLocalFsBlocked(false);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {
        // Ignore exit error
      });
      return;
    }
    const target = document.documentElement;
    if (typeof target.requestFullscreen === 'function') {
      target
        .requestFullscreen()
        .then(() => setLocalFsBlocked(false))
        .catch(() => {
          setLocalFsBlocked(true);
        });
      return;
    }
    setLocalFsBlocked(true);
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const effectiveTheme = state.projector.themeOverride || state.theme;
  const summary = computeTallySummary(
    state.ballots,
    state.previousRanks,
    state.admin.dptTotal,
    state.admin.dptPresent,
    state.admin.physicalBallotsInBox
  );

  return (
    <div
      data-theme={effectiveTheme}
      data-font-scale={state.projector.fontScale}
      className={`app-shell relative flex flex-col justify-between ${
        isEmbeddedSplit ? 'min-h-[640px] rounded-xl border overflow-hidden' : 'min-h-screen'
      }`}
      style={{ borderColor: 'var(--border-strong)' }}
    >
      {/* Top Broadcast Banner */}
      <div
        className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="p-1.5 rounded-lg"
            style={{
              backgroundColor: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue-bright)',
            }}
          >
            <ShieldLogoIcon className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold tracking-tight proj-scale-title">
                Penghitungan Suara Pemilihan Ketua RT 04 RW 04 Ngabean
              </h2>
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-extrabold"
                style={{
                  backgroundColor: 'var(--accent-red-soft)',
                  color: 'var(--accent-red)',
                }}
              >
                <span
                  className="w-2 h-2 rounded-full live-dot"
                  style={{ backgroundColor: 'var(--accent-red)' }}
                  aria-hidden="true"
                />
                LIVE
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Kelurahan Gunungpati · Kecamatan Gunungpati · Kota Semarang
              {state.currentRound > 1 ? ` · Putaran ${state.currentRound}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 rounded-lg surface-sub text-sm font-bold mono-num">
            {clockText} WIB
          </div>
          {!isEmbeddedSplit && !onExitMirrorFullscreen && (
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg surface-sub hover:opacity-90 cursor-pointer"
            >
              {isNativeFullscreen ? (
                <>
                  <MinimizeIcon className="w-3.5 h-3.5" />
                  <span>Keluar Penuh</span>
                </>
              ) : (
                <>
                  <MaximizeIcon className="w-3.5 h-3.5" />
                  <span>Layar Penuh</span>
                </>
              )}
            </button>
          )}
          {onExitMirrorFullscreen && (
            <button
              type="button"
              onClick={onExitMirrorFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg surface-sub hover:opacity-90 cursor-pointer"
            >
              <MinimizeIcon className="w-3.5 h-3.5" />
              <span>Keluar Layar Penuh</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle notice if browser/iframe blocks native OS fullscreen */}
      {!isEmbeddedSplit && (fullscreenNotice || localFsBlocked) && !isNativeFullscreen && (
        <div
          className="mx-5 mt-3 rounded-lg px-3.5 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 border"
          style={{
            backgroundColor: 'var(--accent-amber-soft)',
            borderColor: 'var(--accent-amber-bright)',
          }}
          role="status"
        >
          <span>
            Mode layar penuh browser dibatasi oleh jendela/preview ini. Tekan <strong>F11</strong> di keyboard atau buka tautan proyektor di tab baru untuk layar penuh 100%.
          </span>
        </div>
      )}

      {/* Main Broadcast Canvas */}
      <main className="flex-1 p-5 space-y-4 overflow-y-auto">
        {state.tieResolution.isLocked && state.tieResolution.winnerName && (
          <div
            className="rounded-xl p-4 border flex flex-wrap items-center justify-between gap-3"
            style={{
              background: 'var(--podium-gold)',
              borderColor: 'var(--accent-gold)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <CandidateAvatar
                name={state.tieResolution.winnerName}
                photos={state.candidatePhotos}
                size="md"
                isGold
              />
              <div className="min-w-0">
                <div
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: 'var(--accent-gold-bright)' }}
                >
                  KETUA RT 04 RW 04 TERPILIH (SAH &amp; DIKUNCI)
                </div>
                <div className="text-2xl font-extrabold mt-0.5 truncate">
                  {state.tieResolution.winnerName}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {state.tieResolution.decidedAtText && (
                <div className="text-xs font-semibold mono-num">
                  Ditetapkan pukul {state.tieResolution.decidedAtText} WIB
                </div>
              )}
              {onShowWinnerStage && (
                <button
                  type="button"
                  onClick={onShowWinnerStage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-gold)', color: '#0f172a' }}
                >
                  <SparklesIcon className="w-3.5 h-3.5" />
                  <span>Panggung Pemenang</span>
                </button>
              )}
            </div>
          </div>
        )}

        <HeroProgressAndDuel
          summary={summary}
          roundNumber={state.currentRound}
          showKpiStrip={state.projector.showKpiStrip}
          isProjector
        />

        {state.projector.viewMode === 'scoreboard' && (
          <ScoreboardView
            candidates={summary.candidates}
            candidatePhotos={state.candidatePhotos}
            isTiedAtTop={summary.isTiedAtTop}
            layoutMode={state.projector.scoreboardLayout}
            showPercentages={state.projector.showPercentages}
            showMiniTallyDots={state.projector.showMiniTallyDots}
            lastPulseCandidate={state.lastPulseCandidate}
            lastPulseAt={state.lastPulseAt}
          />
        )}

        {state.projector.viewMode === 'horserace' && (
          <HorseraceView
            candidates={summary.candidates}
            candidatePhotos={state.candidatePhotos}
            showPercentages={state.projector.showPercentages}
          />
        )}

        {state.projector.viewMode === 'tally-cards' && (
          <TallyCardsView
            candidates={summary.candidates}
            candidatePhotos={state.candidatePhotos}
            showPercentages={state.projector.showPercentages}
          />
        )}

        {state.projector.viewMode === 'recap-table' && (
          <RecapTableView
            candidates={summary.candidates}
            totalValid={summary.reconciliation.totalValid}
          />
        )}
      </main>

      {/* Bottom News Ticker & Lower-Third */}
      <div className={isEmbeddedSplit ? 'px-0 pt-2' : 'w-full pt-2'}>
        <TickerAndLowerThird
          summary={summary}
          roundNumber={state.currentRound}
          tieResolution={state.tieResolution}
          breakingBannerText={state.projector.breakingBannerText}
          breakingBannerActive={state.projector.breakingBannerActive}
          showTicker={state.projector.showTicker}
          fullBleed
        />
      </div>

      {/* Winner Celebration Stage Overlay */}
      {!state.projector.isFrozen &&
        state.tieResolution.isLocked &&
        state.tieResolution.winnerName &&
        state.projector.showWinnerStage && (
          <WinnerCelebrationOverlay
            state={state}
            summary={summary}
            confettiEnabled={state.projector.confettiEnabled}
            onToggleConfetti={onToggleConfetti}
            onClose={onDismissWinnerStage}
            isEmbedded={isEmbeddedSplit}
          />
        )}

      {/* Freeze / Hold Overlay */}
      {state.projector.isFrozen && (
        <div
          className="absolute inset-0 z-40 flex flex-col items-center justify-center p-6 text-center backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(7, 13, 26, 0.92)',
            color: '#f8fafc',
          }}
        >
          <div
            className="p-4 rounded-2xl mb-4"
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.16)',
              color: '#fbbf24',
              border: '1px solid rgba(245, 158, 11, 0.45)',
            }}
          >
            <FreezeIcon className="w-10 h-10" />
          </div>
          <div className="text-xs font-extrabold uppercase tracking-[0.25em] text-amber-400">
            LAYAR PROYEKTOR DITAHAN SEMENTARA
          </div>
          <h3 className="text-3xl md:text-4xl font-extrabold mt-2 tracking-tight">
            STANDBY / VERIFIKASI
          </h3>
          <p className="text-sm md:text-base text-slate-300 mt-2 max-w-lg">
            Panitia sedang melakukan verifikasi surat suara atau musyawarah forum saksi. Tampilan langsung akan dilanjutkan setelah verifikasi selesai.
          </p>
        </div>
      )}
    </div>
  );
};
