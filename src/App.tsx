import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdminAndSettingsTab } from './components/AdminAndSettingsTab';
import { BroadcastHeader } from './components/BroadcastHeader';
import { LiveShareModal } from './components/LiveShareModal';
import { LogAndWitnessTab } from './components/LogAndWitnessTab';
import { MergeNameModal } from './components/MergeNameModal';
import { MobileLiveView } from './components/MobileLiveView';
import { OperatorAuthGate } from './components/OperatorAuthGate';
import { PrintBeritaAcaraTab } from './components/PrintBeritaAcaraTab';
import { ProjectorView } from './components/ProjectorView';
import { SplashScreen } from './components/SplashScreen';
import { TallyWorkbench } from './components/TallyWorkbench';
import { TickerAndLowerThird } from './components/TickerAndLowerThird';
import { WinnerAndTieModal } from './components/WinnerAndTieModal';
import { WinnerCelebrationOverlay } from './components/WinnerCelebrationOverlay';
import { useElectionStore } from './hooks/useElectionStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import {
  useLiveBroadcastPublisher,
  useLiveSessionViewer,
} from './hooks/useLiveBroadcast';
import {
  buildProjectorUrl,
  isProjectorQueryActive,
  useProjectorSync,
} from './hooks/useProjectorSync';
import type { OperatorTab } from './types/election';
import {
  getLiveViewerRouteFromLocation,
  getProjectorSessionIdFromLocation,
  mergeLiveSessionIntoElectionState,
} from './utils/liveSnapshot';
import { isOperatorGateRequired } from './utils/security';

const OPERATOR_TABS: Array<{ id: OperatorTab; label: string }> = [
  { id: 'tally', label: 'Meja Hitung (Plano Live)' },
  { id: 'log-witness', label: 'Log & Saksi' },
  { id: 'admin-settings', label: 'Referensi & Pengaturan' },
  { id: 'print-ba', label: 'Cetak Berita Acara (F4)' },
];

export default function App() {
  const liveRoute = useMemo(() => getLiveViewerRouteFromLocation(), []);
  const isProjectorRoute = useMemo(
    () => !liveRoute.isLiveViewer && isProjectorQueryActive(),
    [liveRoute.isLiveViewer]
  );
  const projectorSessionId = useMemo(
    () => (isProjectorRoute ? getProjectorSessionIdFromLocation() : null),
    [isProjectorRoute]
  );
  const gateRequired = useMemo(
    () =>
      isOperatorGateRequired(
        window.location.hostname,
        window.location.search
      ),
    []
  );
  const [activeTab, setActiveTab] = useState<OperatorTab>('tally');
  const [winnerModalOpen, setWinnerModalOpen] = useState(false);
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [operatorWinnerStageOpen, setOperatorWinnerStageOpen] = useState(false);
  const [mergeModalState, setMergeModalState] = useState<{
    open: boolean;
    sourceName: string;
  }>({ open: false, sourceName: '' });
  const [isMirrorFullscreen, setIsMirrorFullscreen] = useState(false);
  const [mirrorFsBlocked, setMirrorFsBlocked] = useState(false);
  const wasNativeFullscreenRef = useRef(false);
  const mirrorRef = useRef<HTMLDivElement>(null);

  const isSecondaryView = isProjectorRoute || liveRoute.isLiveViewer;
  const [showSplash, setShowSplash] = useState(!isSecondaryView);
  const store = useElectionStore(isSecondaryView);
  const {
    state,
    canUndo,
    viewingRound,
    setViewingRound,
    activeRoundData,
    summary,
    simRunning,
  } = store;

  const projectorSync = useProjectorSync(
    state,
    store.syncFromExternal,
    isSecondaryView
  );

  const liveBroadcast = useLiveBroadcastPublisher(
    state,
    summary,
    isSecondaryView
  );

  const cloudProjectorViewer = useLiveSessionViewer(projectorSessionId);

  const activeCloudSessionId = liveBroadcast.broadcastEnabled
    ? liveBroadcast.sessionId
    : null;

  const resolvedProjectorState = useMemo(() => {
    if (
      isProjectorRoute &&
      !projectorSync.receivedLocalSync &&
      cloudProjectorViewer.status === 'connected' &&
      cloudProjectorViewer.session
    ) {
      return mergeLiveSessionIntoElectionState(
        projectorSync.effectiveProjectorState,
        cloudProjectorViewer.session
      );
    }
    return projectorSync.effectiveProjectorState;
  }, [
    isProjectorRoute,
    projectorSync.receivedLocalSync,
    projectorSync.effectiveProjectorState,
    cloudProjectorViewer.status,
    cloudProjectorViewer.session,
  ]);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      if (active) {
        wasNativeFullscreenRef.current = true;
        setMirrorFsBlocked(false);
      } else if (wasNativeFullscreenRef.current) {
        wasNativeFullscreenRef.current = false;
        setIsMirrorFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!isMirrorFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {
            // Ignore exit rejection
          });
        }
        wasNativeFullscreenRef.current = false;
        setMirrorFsBlocked(false);
        setIsMirrorFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMirrorFullscreen]);

  const handleExitMirrorFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {
        // Ignore exit rejection
      });
    }
    wasNativeFullscreenRef.current = false;
    setMirrorFsBlocked(false);
    setIsMirrorFullscreen(false);
  };

  const handleMirrorFullscreen = () => {
    if (isMirrorFullscreen || document.fullscreenElement) {
      handleExitMirrorFullscreen();
      return;
    }
    setIsMirrorFullscreen(true);
    setMirrorFsBlocked(false);
    // CRITICAL: Must run synchronously inside user gesture handler (never in setTimeout)
    void projectorSync.enterMirrorFullscreen(document.documentElement).then((entered) => {
      if (!entered) {
        setMirrorFsBlocked(true);
      }
    });
  };

  const isOperatorBlocked =
    !isSecondaryView &&
    gateRequired &&
    (!liveBroadcast.authReady ||
      !liveBroadcast.user ||
      liveBroadcast.adminStatus !== 'authorized');

  useKeyboardShortcuts({
    enabled: !isSecondaryView && !isOperatorBlocked && !showSplash,
    onSelectView: (view) => store.updateProjector({ viewMode: view }),
    onExtendedProjector: () =>
      void projectorSync.openExtendedProjector(activeCloudSessionId),
    onMirrorFullscreen: handleMirrorFullscreen,
    onSplitScreen: projectorSync.toggleSplitScreen,
    onFreezeToggle: () =>
      store.updateProjector({ isFrozen: !state.projector.isFrozen }),
    onUndo: store.undoLastBallot,
    onQuickFinalistVote: (index) => {
      if (
        !activeRoundData.isArchiveReadOnly &&
        state.currentRound >= 2 &&
        state.runoffFinalists[index]
      ) {
        store.recordValidBallot(state.runoffFinalists[index]);
      }
    },
  });

  // Route 0: Dedicated Multi-Phone Live Viewer (?view=live&session=<id>)
  if (liveRoute.isLiveViewer) {
    return <MobileLiveView sessionId={liveRoute.sessionId} />;
  }

  // Route 1: Dedicated Layer 2 Projector (?view=projector[&session=<id>])
  if (isProjectorRoute) {
    return (
      <ProjectorView
        state={resolvedProjectorState}
        onToggleConfetti={() =>
          store.updateProjector({
            confettiEnabled: !state.projector.confettiEnabled,
          })
        }
      />
    );
  }

  // Route 1.2: Kampung Ngabean 3D Chibi Splash Screen (main entry only, skipped on Live HP / Projector)
  if (!isSecondaryView && showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  // Route 1.5: Operator Access Gate on public deployments (Vercel / custom domains / ?gate=1)
  if (isOperatorBlocked) {
    const gateStatus =
      !liveBroadcast.authReady ||
      (liveBroadcast.user && liveBroadcast.adminStatus === 'checking')
        ? 'checking'
        : !liveBroadcast.user
          ? 'signed_out'
          : 'denied';
    return (
      <OperatorAuthGate
        status={gateStatus}
        user={liveBroadcast.user}
        authBusy={liveBroadcast.authBusy}
        authError={liveBroadcast.authError}
        onSignIn={() => void liveBroadcast.signInWithGoogle()}
        onSignOut={() => void liveBroadcast.signOutUser()}
      />
    );
  }

  // Route 2: Mirror Fullscreen Overlay (F)
  if (isMirrorFullscreen) {
    return (
      <div ref={mirrorRef} className="fixed inset-0 z-50 overflow-y-auto">
        <ProjectorView
          state={projectorSync.effectiveProjectorState}
          fullscreenNotice={mirrorFsBlocked}
          onExitMirrorFullscreen={handleExitMirrorFullscreen}
          onDismissWinnerStage={() =>
            store.updateProjector({ showWinnerStage: false })
          }
          onShowWinnerStage={() =>
            store.updateProjector({ showWinnerStage: true })
          }
          onToggleConfetti={() =>
            store.updateProjector({
              confettiEnabled: !state.projector.confettiEnabled,
            })
          }
        />
      </div>
    );
  }

  // Route 3: Operator Console (with optional Dual-Screen Split right pane)
  return (
    <div
      data-theme={state.theme}
      className="app-shell flex flex-col justify-between"
    >
      <div>
        <BroadcastHeader
          currentRound={state.currentRound}
          archivedRoundsCount={state.archivedRounds.length}
          viewingRound={viewingRound}
          onSelectViewingRound={setViewingRound}
          theme={state.theme}
          onSetTheme={store.setTheme}
          audioMuted={state.audioMuted}
          onToggleAudioMuted={store.toggleAudioMuted}
          projector={state.projector}
          connectionStatus={projectorSync.connectionStatus}
          livePublishStatus={liveBroadcast.publishStatus}
          splitScreenActive={projectorSync.splitScreenActive}
          onUpdateProjector={store.updateProjector}
          onOpenExtended={() =>
            void projectorSync.openExtendedProjector(activeCloudSessionId)
          }
          onMirrorFullscreen={handleMirrorFullscreen}
          onToggleSplitScreen={projectorSync.toggleSplitScreen}
          onCopyProjectorLink={async () => {
            try {
              const target = buildProjectorUrl(activeCloudSessionId);
              await navigator.clipboard.writeText(target);
              return true;
            } catch {
              return false;
            }
          }}
          onOpenLiveModal={() => setLiveModalOpen(true)}
          onOpenWinnerModal={() => setWinnerModalOpen(true)}
          onSignOutOperator={
            liveBroadcast.user
              ? () => void liveBroadcast.signOutUser()
              : undefined
          }
        />

        {/* Popup blocker polite notice with direct Split-Screen shortcut */}
        {projectorSync.popupBlocked && (
          <div className="no-print max-w-[1440px] mx-auto px-4 md:px-6 pt-3">
            <div
              className="rounded-xl p-3.5 border flex flex-wrap items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--accent-amber-soft)',
                borderColor: 'var(--accent-amber-bright)',
              }}
              role="status"
            >
              <p className="text-xs md:text-sm font-medium">
                Jendela Proyektor Eksternal diblokir oleh popup blocker browser. Anda dapat mengizinkan popup atau langsung memakai Mode Split Dual-Screen di tab ini.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={projectorSync.toggleSplitScreen}
                  className="px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
                >
                  Simulasi Dual-Screen Split (S)
                </button>
                <button
                  type="button"
                  onClick={projectorSync.dismissPopupBlocked}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <nav
          aria-label="Navigasi Modul Panitia"
          className="no-print border-b px-4 md:px-6 py-2.5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {OPERATOR_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="px-3.5 py-2 text-xs md:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={
                    activeTab === tab.id
                      ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {projectorSync.splitScreenActive && (
              <button
                type="button"
                onClick={projectorSync.toggleSplitScreen}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
              >
                Tutup Split Layar 2
              </button>
            )}
          </div>
        </nav>

        {/* Main Workspace (or Split Dual-Screen Layout) */}
        <div
          className={`max-w-[1440px] mx-auto px-4 md:px-6 py-5 ${
            projectorSync.splitScreenActive
              ? 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start'
              : ''
          }`}
        >
          <main
            className={
              projectorSync.splitScreenActive ? 'xl:col-span-7 min-w-0' : 'w-full'
            }
          >
            {activeTab === 'tally' && (
              <TallyWorkbench
                state={state}
                summary={summary}
                viewingRound={viewingRound}
                isArchiveReadOnly={activeRoundData.isArchiveReadOnly}
                isSplitMode={projectorSync.splitScreenActive}
                archiveNote={activeRoundData.archiveNote}
                canUndo={canUndo}
                onReturnToActiveRound={() => setViewingRound(state.currentRound)}
                onRecordValid={(name) => store.recordValidBallot(name)}
                onDecrementCandidate={(name) => store.removeLastValidBallot(name)}
                onRecordInvalid={(catId) => store.recordInvalidBallot(catId)}
                onUndo={store.undoLastBallot}
                onOpenMerge={(sourceName = '') =>
                  setMergeModalState({ open: true, sourceName })
                }
                onSelectView={(view) => store.updateProjector({ viewMode: view })}
                onChangeScoreboardLayout={(layout) =>
                  store.updateProjector({ scoreboardLayout: layout })
                }
                onTogglePercentages={() =>
                  store.updateProjector({
                    showPercentages: !state.projector.showPercentages,
                  })
                }
                onToggleMiniTallyDots={() =>
                  store.updateProjector({
                    showMiniTallyDots: !state.projector.showMiniTallyDots,
                  })
                }
                onUpdateAdmin={store.updateAdmin}
                onUploadPhoto={store.setCandidatePhoto}
                onRemovePhoto={store.removeCandidatePhoto}
                onOpenWinnerStage={() => {
                  store.updateProjector({ showWinnerStage: true });
                  setOperatorWinnerStageOpen(true);
                }}
              />
            )}

            {activeTab === 'log-witness' && (
              <LogAndWitnessTab
                state={state}
                summary={summary}
                ballots={activeRoundData.ballots}
                isArchiveReadOnly={activeRoundData.isArchiveReadOnly}
                onDeleteBallot={store.deleteBallot}
                onUpdateWitnessNotes={store.updateWitnessNotes}
                onAddAttendance={store.addAttendance}
                onDeleteAttendance={store.deleteAttendance}
              />
            )}

            {activeTab === 'admin-settings' && (
              <AdminAndSettingsTab
                state={state}
                simRunning={simRunning}
                onUpdateAdmin={store.updateAdmin}
                onUpdateEnvelope={store.updateEnvelope}
                onSetPeriodRuleMode={store.setPeriodRuleMode}
                onAddVoterRef={store.addVoterRef}
                onDeleteVoterRef={store.deleteVoterRef}
                onImportVotersCsv={store.importVotersCsv}
                onImportFullState={store.importFullState}
                onStartSimulation={store.startSimulation}
                onStopSimulation={store.stopSimulation}
                onClearAdminOnly={store.clearAdminOnly}
                onResetAllData={store.resetAllData}
              />
            )}

            {activeTab === 'print-ba' && (
              <PrintBeritaAcaraTab state={state} summary={summary} />
            )}
          </main>

          {projectorSync.splitScreenActive && (
            <aside
              aria-label="Pratinjau Proyektor Layar 2 (Split Dual-Screen)"
              className="no-print xl:col-span-5 sticky top-4"
            >
              <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                <span>Layar 2 (Proyektor Aula)</span>
                <span>{state.projector.isFrozen ? 'STATUS: BEKU' : 'STATUS: LIVE'}</span>
              </div>
              <ProjectorView
                state={projectorSync.effectiveProjectorState}
                isEmbeddedSplit
                onDismissWinnerStage={() =>
                  store.updateProjector({ showWinnerStage: false })
                }
                onShowWinnerStage={() =>
                  store.updateProjector({ showWinnerStage: true })
                }
                onToggleConfetti={() =>
                  store.updateProjector({
                    confettiEnabled: !state.projector.confettiEnabled,
                  })
                }
              />
            </aside>
          )}
        </div>
      </div>

      <footer className="no-print max-w-[1440px] w-full mx-auto px-4 md:px-6 pb-4">
        <TickerAndLowerThird
          summary={summary}
          roundNumber={viewingRound}
          tieResolution={state.tieResolution}
          breakingBannerText={state.projector.breakingBannerText}
          breakingBannerActive={state.projector.breakingBannerActive}
          showTicker={state.projector.showTicker}
        />
      </footer>

      <WinnerAndTieModal
        isOpen={winnerModalOpen}
        state={state}
        summary={summary}
        onClose={() => setWinnerModalOpen(false)}
        onLockSingleWinner={(winnerName, runnerUpName, transferred, reason) => {
          store.lockSingleWinner(winnerName, runnerUpName, transferred, reason);
          setOperatorWinnerStageOpen(true);
        }}
        onResolveTieConsensus={(winnerName, note, decidedAt) => {
          store.resolveTieConsensus(winnerName, note, decidedAt);
          setOperatorWinnerStageOpen(true);
        }}
        onStartRunoff={store.startNextRunoffRound}
        onUnlockWinner={() => {
          store.unlockWinner();
          setOperatorWinnerStageOpen(false);
        }}
      />

      {operatorWinnerStageOpen &&
        state.tieResolution.isLocked &&
        state.tieResolution.winnerName && (
          <WinnerCelebrationOverlay
            state={state}
            summary={summary}
            confettiEnabled={state.projector.confettiEnabled}
            onToggleConfetti={() =>
              store.updateProjector({
                confettiEnabled: !state.projector.confettiEnabled,
              })
            }
            onClose={() => setOperatorWinnerStageOpen(false)}
          />
        )}

      <MergeNameModal
        isOpen={mergeModalState.open}
        candidates={summary.candidates}
        initialSourceName={mergeModalState.sourceName}
        onClose={() => setMergeModalState({ open: false, sourceName: '' })}
        onMerge={store.mergeNames}
      />

      <LiveShareModal
        isOpen={liveModalOpen}
        onClose={() => setLiveModalOpen(false)}
        user={liveBroadcast.user}
        authBusy={liveBroadcast.authBusy}
        authError={liveBroadcast.authError}
        sessionId={liveBroadcast.sessionId}
        shareUrl={liveBroadcast.shareUrl}
        broadcastEnabled={liveBroadcast.broadcastEnabled}
        publishStatus={liveBroadcast.publishStatus}
        lastSyncedAt={liveBroadcast.lastSyncedAt}
        syncError={liveBroadcast.syncError}
        onSignIn={() => void liveBroadcast.signInWithGoogle()}
        onSignOut={() => void liveBroadcast.signOutUser()}
        onToggleBroadcast={liveBroadcast.setBroadcastEnabled}
        onRegenerateSession={liveBroadcast.regenerateSessionId}
        onForceSync={liveBroadcast.forceSyncNow}
        onOpenPreviewInTab={() => {
          window.location.assign(liveBroadcast.shareUrl);
        }}
      />
    </div>
  );
}
