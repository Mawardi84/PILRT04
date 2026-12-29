import React, { useEffect, useRef, useState } from 'react';
import type { LivePublishStatus } from '../hooks/useLiveBroadcast';
import type { ProjectorConnectionStatus } from '../hooks/useProjectorSync';
import type { ProjectorConfig, ThemeMode } from '../types/election';
import {
  BroadcastIcon,
  ChevronDownIcon,
  LogOutIcon,
  ProjectorIcon,
  ShieldLogoIcon,
  TrophyIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';
import { ProjectorMenu } from './ProjectorMenu';

interface BroadcastHeaderProps {
  currentRound: number;
  archivedRoundsCount: number;
  viewingRound: number;
  onSelectViewingRound: (round: number) => void;
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  audioMuted: boolean;
  onToggleAudioMuted: () => void;
  projector: ProjectorConfig;
  connectionStatus: ProjectorConnectionStatus;
  livePublishStatus: LivePublishStatus;
  splitScreenActive: boolean;
  onUpdateProjector: (patch: Partial<ProjectorConfig>) => void;
  onOpenExtended: () => void;
  onMirrorFullscreen: () => void;
  onToggleSplitScreen: () => void;
  onCopyProjectorLink: () => Promise<boolean>;
  onOpenLiveModal: () => void;
  onOpenWinnerModal: () => void;
  onSignOutOperator?: () => void;
}

const THEME_LABELS: Array<{ value: ThemeMode; label: string }> = [
  { value: 'studio-dark', label: 'Studio' },
  { value: 'emerald-light', label: 'Terang' },
  { value: 'high-contrast', label: 'Aula' },
];

export const BroadcastHeader: React.FC<BroadcastHeaderProps> = ({
  currentRound,
  archivedRoundsCount,
  viewingRound,
  onSelectViewingRound,
  theme,
  onSetTheme,
  audioMuted,
  onToggleAudioMuted,
  projector,
  connectionStatus,
  livePublishStatus,
  splitScreenActive,
  onUpdateProjector,
  onOpenExtended,
  onMirrorFullscreen,
  onToggleSplitScreen,
  onCopyProjectorLink,
  onOpenLiveModal,
  onOpenWinnerModal,
  onSignOutOperator,
}) => {
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const showRoundSwitcher = currentRound > 1 || archivedRoundsCount > 0;
  const roundsList = Array.from({ length: currentRound }, (_, i) => i + 1);

  const dotColor =
    connectionStatus === 'connected'
      ? '#22c55e'
      : connectionStatus === 'frozen'
        ? '#f59e0b'
        : '#94a3b8';

  const liveDotColor =
    livePublishStatus === 'live'
      ? '#22c55e'
      : livePublishStatus === 'syncing'
        ? '#38bdf8'
        : livePublishStatus === 'error'
          ? '#ef4444'
          : '#94a3b8';

  return (
    <header
      className="no-print border-b px-4 md:px-6 py-3"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* Brand Zone */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="p-1.5 rounded-lg shrink-0"
            style={{
              backgroundColor: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue-bright)',
            }}
          >
            <ShieldLogoIcon className="w-8 h-8" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base md:text-lg font-extrabold tracking-tight truncate">
                Pemilihan Ketua RT 04 RW 04 Ngabean
              </h1>
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wider shrink-0"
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
            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
              Kelurahan Gunungpati · Kecamatan Gunungpati · Kota Semarang
            </p>
          </div>
        </div>

        {/* Studio Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Real-time WIB Clock */}
          <div
            className="px-3 py-1.5 rounded-lg surface-sub text-xs font-bold mono-num whitespace-nowrap shrink-0"
            aria-label="Jam studio WIB"
          >
            {clockText} WIB
          </div>

          {/* Round Switcher (only appears when > 1 round) */}
          {showRoundSwitcher && (
            <div className="flex items-center gap-1 p-1 rounded-lg surface-sub">
              {roundsList.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onSelectViewingRound(r)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  style={
                    viewingRound === r
                      ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  Putaran {r}
                </button>
              ))}
            </div>
          )}

          {/* Projector Dropdown */}
          <div className="relative" ref={menuContainerRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg surface-sub hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: dotColor }}
                aria-hidden="true"
              />
              <ProjectorIcon className="w-4 h-4" />
              <span>Proyektor</span>
              <ChevronDownIcon className="w-3.5 h-3.5" />
            </button>

            {menuOpen && (
              <ProjectorMenu
                projector={projector}
                audioMuted={audioMuted}
                connectionStatus={connectionStatus}
                splitScreenActive={splitScreenActive}
                onUpdateProjector={onUpdateProjector}
                onToggleAudioMuted={onToggleAudioMuted}
                onOpenExtended={onOpenExtended}
                onMirrorFullscreen={onMirrorFullscreen}
                onToggleSplitScreen={onToggleSplitScreen}
                onCopyProjectorLink={onCopyProjectorLink}
                onCloseMenu={() => setMenuOpen(false)}
              />
            )}
          </div>

          {/* Live Multi-Phone Broadcast Button */}
          <button
            type="button"
            onClick={onOpenLiveModal}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg surface-sub hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            style={
              livePublishStatus === 'live'
                ? {
                    borderColor: 'var(--accent-green)',
                    backgroundColor: 'var(--accent-green-soft)',
                  }
                : undefined
            }
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                livePublishStatus === 'live' ? 'live-dot' : ''
              }`}
              style={{ backgroundColor: liveDotColor }}
              aria-hidden="true"
            />
            <BroadcastIcon className="w-4 h-4" />
            <span>Live HP</span>
          </button>

          {/* 3-Theme Selector */}
          <div className="flex items-center gap-1 p-1 rounded-lg surface-sub" role="group" aria-label="Pilih tema tampilan">
            {THEME_LABELS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => onSetTheme(item.value)}
                className="px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                style={
                  theme === item.value
                    ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                    : { color: 'var(--text-secondary)' }
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Audio Mute */}
          <button
            type="button"
            onClick={onToggleAudioMuted}
            aria-label={audioMuted ? 'Aktifkan suara notifikasi' : 'Bisukan suara notifikasi'}
            title={audioMuted ? 'Audio Bisu' : 'Audio Aktif'}
            className="p-2 rounded-lg surface-sub hover:opacity-90 cursor-pointer shrink-0"
          >
            {audioMuted ? (
              <VolumeOffIcon className="w-4 h-4" />
            ) : (
              <VolumeOnIcon className="w-4 h-4" />
            )}
          </button>

          {/* Gold Winner Lock Button */}
          <button
            type="button"
            onClick={onOpenWinnerModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: '#0f172a',
            }}
          >
            <TrophyIcon className="w-4 h-4" />
            <span>Kunci &amp; Pemenang</span>
          </button>

          {onSignOutOperator && (
            <button
              type="button"
              onClick={onSignOutOperator}
              aria-label="Keluar dari akun panitia"
              title="Kunci & Keluar Panitia"
              className="p-2 rounded-lg surface-sub hover:opacity-90 cursor-pointer shrink-0"
            >
              <LogOutIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
