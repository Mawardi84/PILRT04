import React, { useState } from 'react';
import type { ProjectorConnectionStatus } from '../hooks/useProjectorSync';
import type {
  BroadcastViewMode,
  ProjectorConfig,
  ThemeMode,
} from '../types/election';
import { FreezeIcon, ProjectorIcon } from './Icons';

interface ProjectorMenuProps {
  projector: ProjectorConfig;
  audioMuted: boolean;
  connectionStatus: ProjectorConnectionStatus;
  splitScreenActive: boolean;
  onUpdateProjector: (patch: Partial<ProjectorConfig>) => void;
  onToggleAudioMuted: () => void;
  onOpenExtended: () => void;
  onMirrorFullscreen: () => void;
  onToggleSplitScreen: () => void;
  onCopyProjectorLink: () => Promise<boolean>;
  onCloseMenu: () => void;
}

const VIEW_OPTIONS: Array<{ value: BroadcastViewMode; label: string }> = [
  { value: 'scoreboard', label: 'Papan Skor [1]' },
  { value: 'horserace', label: 'Horserace [2]' },
  { value: 'tally-cards', label: 'Kartu Turus [3]' },
  { value: 'recap-table', label: 'Tabel Rekap [4]' },
];

const FONT_SCALE_OPTIONS: Array<{
  value: ProjectorConfig['fontScale'];
  label: string;
}> = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Besar' },
  { value: 'xlarge', label: 'Aula XL' },
];

const THEME_OVERRIDE_OPTIONS: Array<{
  value: '' | ThemeMode;
  label: string;
}> = [
  { value: '', label: 'Ikuti Operator' },
  { value: 'studio-dark', label: 'Studio Dark' },
  { value: 'emerald-light', label: 'Emerald Light' },
  { value: 'high-contrast', label: 'Kontras Tinggi' },
];

export const ProjectorMenu: React.FC<ProjectorMenuProps> = ({
  projector,
  audioMuted,
  connectionStatus,
  splitScreenActive,
  onUpdateProjector,
  onToggleAudioMuted,
  onOpenExtended,
  onMirrorFullscreen,
  onToggleSplitScreen,
  onCopyProjectorLink,
  onCloseMenu,
}) => {
  const [bannerDraft, setBannerDraft] = useState(projector.breakingBannerText);
  const [linkCopied, setLinkCopied] = useState(false);

  const statusMeta =
    connectionStatus === 'connected'
      ? { color: '#22c55e', label: 'Terhubung' }
      : connectionStatus === 'frozen'
        ? { color: '#f59e0b', label: 'Beku (Freeze)' }
        : { color: '#94a3b8', label: 'Terputus' };

  const handleSendBanner = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = bannerDraft.trim();
    if (!clean) return;
    onUpdateProjector({
      breakingBannerText: clean,
      breakingBannerActive: true,
    });
  };

  const handleClearBanner = () => {
    setBannerDraft('');
    onUpdateProjector({
      breakingBannerText: '',
      breakingBannerActive: false,
    });
  };

  return (
    <div
      className="absolute right-0 top-full mt-2 w-[360px] max-w-[92vw] rounded-xl shadow-2xl p-4 z-50 border space-y-4"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-strong)',
        color: 'var(--text-primary)',
      }}
      role="dialog"
      aria-label="Kontrol Proyektor Layar 2"
    >
      <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <ProjectorIcon className="w-4 h-4" />
          <span className="text-sm font-bold">Kontrol Proyektor (Layar 2)</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium">
          <span
            className="w-2.5 h-2.5 rounded-full inline-block"
            style={{ backgroundColor: statusMeta.color }}
            aria-hidden="true"
          />
          <span>{statusMeta.label}</span>
        </div>
      </div>

      {/* Multi-Mode Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            onOpenExtended();
            onCloseMenu();
          }}
          className="px-3 py-2 text-xs font-semibold rounded-lg text-left transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-blue)',
            color: '#ffffff',
          }}
        >
          Extended (E)
        </button>
        <button
          type="button"
          onClick={() => {
            onMirrorFullscreen();
            onCloseMenu();
          }}
          className="px-3 py-2 text-xs font-semibold rounded-lg surface-sub text-left hover:opacity-85 cursor-pointer"
        >
          Mirror Fullscreen (F)
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleSplitScreen();
            onCloseMenu();
          }}
          className="px-3 py-2 text-xs font-semibold rounded-lg text-left transition-colors cursor-pointer"
          style={
            splitScreenActive
              ? { backgroundColor: 'var(--accent-blue-soft)', color: 'var(--accent-blue-bright)', border: '1px solid var(--accent-blue-bright)' }
              : { backgroundColor: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }
          }
        >
          {splitScreenActive ? '✓ Split Dual-Screen (S)' : 'Split Dual-Screen (S)'}
        </button>
        <button
          type="button"
          onClick={() => onUpdateProjector({ isFrozen: !projector.isFrozen })}
          className="px-3 py-2 text-xs font-semibold rounded-lg text-left inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          style={
            projector.isFrozen
              ? { backgroundColor: 'var(--accent-amber)', color: '#0f172a' }
              : { backgroundColor: 'var(--bg-surface-2)', border: '1px solid var(--border-subtle)' }
          }
        >
          <FreezeIcon className="w-3.5 h-3.5" />
          {projector.isFrozen ? 'Aktifkan Layar (B)' : 'Freeze / Hold (B)'}
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          void onCopyProjectorLink().then((ok) => {
            if (ok) {
              setLinkCopied(true);
              window.setTimeout(() => setLinkCopied(false), 1800);
            }
          });
        }}
        className="w-full px-3 py-1.5 text-xs font-semibold rounded-lg surface-sub hover:opacity-90 cursor-pointer text-center"
      >
        {linkCopied ? '✓ Tautan Proyektor Tersalin' : 'Salin Tautan Proyektor (Layar 2)'}
      </button>

      {/* Remote Control: View Independen */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          Tampilan Layar 2 (Independen)
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onUpdateProjector({ viewMode: opt.value })}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md text-left cursor-pointer"
              style={
                projector.viewMode === opt.value
                  ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                  : { backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Font Scale & Theme Override */}
      <div className="grid grid-cols-1 gap-3">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            Skala Font Aula
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {FONT_SCALE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateProjector({ fontScale: opt.value })}
                className="px-2 py-1.5 text-xs font-medium rounded-md cursor-pointer"
                style={
                  projector.fontScale === opt.value
                    ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                    : { backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            Tema Layar 2 (Override)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_OVERRIDE_OPTIONS.map((opt) => (
              <button
                key={opt.value || 'follow'}
                type="button"
                onClick={() => onUpdateProjector({ themeOverride: opt.value })}
                className="px-2 py-1.5 text-xs font-medium rounded-md cursor-pointer"
                style={
                  projector.themeOverride === opt.value
                    ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                    : { backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Toggles KPI / Ticker / Chime */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onUpdateProjector({ showKpiStrip: !projector.showKpiStrip })}
          className="px-2.5 py-1.5 text-xs font-medium rounded-md surface-sub cursor-pointer"
          style={{
            color: projector.showKpiStrip ? 'var(--accent-green-bright)' : 'var(--text-muted)',
          }}
        >
          {projector.showKpiStrip ? '✓ KPI Layar 2' : 'KPI Layar 2'}
        </button>
        <button
          type="button"
          onClick={() => onUpdateProjector({ showTicker: !projector.showTicker })}
          className="px-2.5 py-1.5 text-xs font-medium rounded-md surface-sub cursor-pointer"
          style={{
            color: projector.showTicker ? 'var(--accent-green-bright)' : 'var(--text-muted)',
          }}
        >
          {projector.showTicker ? '✓ Ticker' : 'Ticker'}
        </button>
        <button
          type="button"
          onClick={onToggleAudioMuted}
          className="px-2.5 py-1.5 text-xs font-medium rounded-md surface-sub cursor-pointer"
          style={{
            color: !audioMuted ? 'var(--accent-green-bright)' : 'var(--text-muted)',
          }}
        >
          {!audioMuted ? '✓ Chime Audio' : 'Audio Bisu'}
        </button>
      </div>

      {/* Breaking Announcement Banner */}
      <form onSubmit={handleSendBanner} className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <label htmlFor="projector-banner-input" className="block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          Banner Pengumuman Kilat
        </label>
        <input
          id="projector-banner-input"
          type="text"
          value={bannerDraft}
          placeholder=""
          onChange={(e) => setBannerDraft(e.target.value)}
          className="w-full px-3 py-1.5 text-xs rounded-lg form-field"
        />
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="flex-1 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
            style={{ backgroundColor: 'var(--accent-red)', color: '#ffffff' }}
          >
            Kirim Banner
          </button>
          <button
            type="button"
            onClick={handleClearBanner}
            className="px-3 py-1.5 text-xs font-medium rounded-lg surface-sub cursor-pointer"
          >
            Hapus
          </button>
        </div>
      </form>
    </div>
  );
};
