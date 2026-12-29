import QRCode from 'qrcode';
import type { User } from 'firebase/auth';
import React, { useEffect, useRef, useState } from 'react';
import type { LivePublishStatus } from '../hooks/useLiveBroadcast';
import {
  BroadcastIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  PhoneIcon,
  RefreshIcon,
} from './Icons';

interface LiveShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  sessionId: string;
  shareUrl: string;
  broadcastEnabled: boolean;
  publishStatus: LivePublishStatus;
  lastSyncedAt: number | null;
  syncError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleBroadcast: (enabled: boolean) => void;
  onRegenerateSession: () => void;
  onForceSync: () => void;
  onOpenPreviewInTab: () => void;
}

const STATUS_META: Record<
  LivePublishStatus,
  { label: string; color: string; bg: string }
> = {
  idle: {
    label: 'Belum Disiarkan',
    color: 'var(--text-secondary)',
    bg: 'var(--bg-surface-2)',
  },
  auth_required: {
    label: 'Perlu Login Google',
    color: 'var(--accent-amber-bright)',
    bg: 'var(--accent-amber-soft)',
  },
  syncing: {
    label: 'Menyinkronkan...',
    color: 'var(--accent-blue-bright)',
    bg: 'var(--accent-blue-soft)',
  },
  live: {
    label: 'Tersiar Live ke HP',
    color: 'var(--accent-green)',
    bg: 'var(--accent-green-soft)',
  },
  paused: {
    label: 'Siaran Dijeda',
    color: 'var(--text-secondary)',
    bg: 'var(--bg-surface-2)',
  },
  error: {
    label: 'Gagal Sinkron',
    color: 'var(--accent-red)',
    bg: 'var(--accent-red-soft)',
  },
};

export const LiveShareModal: React.FC<LiveShareModalProps> = ({
  isOpen,
  onClose,
  user,
  authBusy,
  authError,
  sessionId,
  shareUrl,
  broadcastEnabled,
  publishStatus,
  lastSyncedAt,
  syncError,
  onSignIn,
  onSignOut,
  onToggleBroadcast,
  onRegenerateSession,
  onForceSync,
  onOpenPreviewInTab,
}) => {
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);

  useEffect(() => {
    if (!isOpen || !qrCanvasRef.current) return;
    void QRCode.toCanvas(qrCanvasRef.current, shareUrl, {
      width: 200,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const meta = STATUS_META[publishStatus];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Siaran Live ke Banyak HP"
      onClick={onClose}
    >
      <div
        className="surface-card rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="p-2 rounded-xl shrink-0"
              style={{
                backgroundColor: 'var(--accent-blue-soft)',
                color: 'var(--accent-blue-bright)',
              }}
            >
              <BroadcastIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold leading-tight">
                Siaran Live ke Banyak HP
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Saksi &amp; warga cukup scan QR — tanpa perlu login di HP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel Siaran Live HP"
            className="p-1.5 rounded-lg surface-sub hover:opacity-85 cursor-pointer shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar */}
        <div
          className="rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold"
          style={{ backgroundColor: meta.bg, color: meta.color }}
        >
          <span className="inline-flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${publishStatus === 'live' ? 'live-dot' : ''}`}
              style={{ backgroundColor: meta.color }}
            />
            {meta.label}
          </span>
          {lastSyncedAt && (
            <span className="mono-num text-[11px] opacity-85">
              {new Date(lastSyncedAt).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
              })}{' '}
              WIB
            </span>
          )}
        </div>

        {syncError && (
          <div
            className="rounded-xl px-3.5 py-2.5 text-xs font-semibold border"
            style={{
              backgroundColor: 'var(--accent-red-soft)',
              borderColor: 'var(--accent-red)',
              color: 'var(--accent-red)',
            }}
            role="alert"
          >
            {syncError}
          </div>
        )}

        {/* Step 1: Operator Auth */}
        <div className="surface-sub rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold">1. Akun Operator Siaran</p>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {user
                  ? user.email ?? 'Terhubung dengan Google'
                  : 'Login Google sekali di laptop ini agar hanya panitia yang bisa mengirim suara.'}
              </p>
            </div>
            {user ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                className="px-3 py-1.5 text-xs font-bold rounded-lg surface-card hover:opacity-85 cursor-pointer shrink-0"
              >
                Keluar
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="px-3 py-1.5 text-xs font-extrabold rounded-lg cursor-pointer shrink-0"
                style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
              >
                {authBusy ? 'Memproses...' : 'Masuk Google'}
              </button>
            )}
          </div>
          {authError && (
            <p className="text-[11px] font-semibold" style={{ color: 'var(--accent-red)' }}>
              {authError}
            </p>
          )}
        </div>

        {/* Step 2: Broadcast Toggle */}
        <div className="surface-sub rounded-xl p-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold">2. Aktifkan Siaran Cloud</p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Hanya mengirim skor suara publik (tanpa NIK, alamat, daftar pemilih, atau foto).
            </p>
          </div>
          <button
            type="button"
            disabled={!user || authBusy}
            onClick={() => onToggleBroadcast(!broadcastEnabled)}
            aria-pressed={broadcastEnabled}
            className="px-3.5 py-2 text-xs font-extrabold rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            style={
              broadcastEnabled
                ? { backgroundColor: 'var(--accent-green)', color: '#ffffff' }
                : { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
            }
          >
            {broadcastEnabled ? 'Siaran Aktif' : 'Mulai Siaran'}
          </button>
        </div>

        {/* Step 3: QR Code & Link */}
        <div className="surface-sub rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="bg-white p-2 rounded-xl shadow-sm shrink-0">
              <canvas
                ref={qrCanvasRef}
                width={200}
                height={200}
                aria-label="QR Code Siaran Live HP"
                className="w-[156px] h-[156px] block"
              />
            </div>
            <div className="space-y-2.5 min-w-0 w-full">
              <div>
                <p className="text-xs font-extrabold">3. Bagikan ke HP Saksi &amp; Warga</p>
                <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Kode sesi:{' '}
                  <span className="mono-num font-bold" style={{ color: 'var(--text-primary)' }}>
                    {sessionId}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
                >
                  {copied ? (
                    <>
                      <CheckIcon className="w-3.5 h-3.5" />
                      <span>Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon className="w-3.5 h-3.5" />
                      <span>Salin Tautan</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onOpenPreviewInTab}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg surface-card hover:opacity-85 cursor-pointer"
                >
                  <PhoneIcon className="w-3.5 h-3.5" />
                  <span>Pratinjau HP</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {user && broadcastEnabled && (
                  <button
                    type="button"
                    onClick={onForceSync}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-md surface-card cursor-pointer"
                  >
                    <RefreshIcon className="w-3 h-3" />
                    <span>Kirim Ulang</span>
                  </button>
                )}

                {!confirmRegen ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRegen(true)}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-md surface-card cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Ganti Tautan Baru
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onRegenerateSession();
                        setConfirmRegen(false);
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-md cursor-pointer"
                      style={{ backgroundColor: 'var(--accent-red)', color: '#ffffff' }}
                    >
                      Ya, Buat Baru
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRegen(false)}
                      className="px-2 py-1 text-[11px] font-semibold rounded-md surface-card cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div
            className="rounded-lg px-3 py-2 text-[11px] mono-num break-all select-all"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {shareUrl}
          </div>
        </div>
      </div>
    </div>
  );
};
