import type { User } from 'firebase/auth';
import React, { useState } from 'react';
import { extractLiveSessionCode } from '../utils/security';
import {
  BroadcastIcon,
  LockIcon,
  LogOutIcon,
  ShieldLogoIcon,
  WarningIcon,
} from './Icons';

interface OperatorAuthGateProps {
  status: 'checking' | 'signed_out' | 'denied';
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const OperatorAuthGate: React.FC<OperatorAuthGateProps> = ({
  status,
  user,
  authBusy,
  authError,
  onSignIn,
  onSignOut,
}) => {
  const [sessionInput, setSessionInput] = useState('');
  const [sessionError, setSessionError] = useState<string | null>(null);

  const handleOpenLiveViewer = (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractLiveSessionCode(sessionInput);
    if (!code) {
      setSessionError(
        'Masukkan kode sesi atau tautan Live HP yang valid (8–64 karakter).'
      );
      return;
    }
    setSessionError(null);
    const nextUrl = new URL('/', window.location.origin);
    nextUrl.searchParams.set('view', 'live');
    nextUrl.searchParams.set('session', code);
    window.location.assign(nextUrl.toString());
  };

  return (
    <div
      data-theme="studio-dark"
      className="app-shell min-h-screen flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md surface-card rounded-2xl p-6 md:p-7 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center border"
            style={{
              backgroundColor: 'var(--accent-blue-soft)',
              borderColor: 'var(--accent-blue-bright)',
              color: 'var(--accent-blue-bright)',
            }}
          >
            <ShieldLogoIcon className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight">
              Pemilihan Ketua RT 04 RW 04 Ngabean
            </h1>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Kelurahan Gunungpati · Kecamatan Gunungpati · Kota Semarang
            </p>
          </div>
        </div>

        <div className="surface-sub rounded-xl p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <LockIcon className="w-4 h-4 shrink-0" />
            <span>Portal Panitia Terlindungi</span>
          </div>

          {status === 'checking' && (
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Memeriksa izin akses panitia...
            </p>
          )}

          {status === 'signed_out' && (
            <>
              <p
                className="text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                Meja hitung dan pengaturan hanya dapat diakses oleh akun Google
                panitia yang terdaftar.
              </p>

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-lg text-xs leading-relaxed border"
                  style={{
                    backgroundColor: 'var(--accent-red-soft)',
                    borderColor: 'var(--accent-red)',
                    color: 'var(--accent-red)',
                  }}
                >
                  <WarningIcon className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="button"
                onClick={onSignIn}
                disabled={authBusy}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-bold text-white cursor-pointer disabled:opacity-60 transition-opacity hover:opacity-95"
                style={{ backgroundColor: 'var(--accent-blue)' }}
              >
                {authBusy ? 'Membuka Login Google...' : 'Masuk sebagai Panitia (Google)'}
              </button>
            </>
          )}

          {status === 'denied' && (
            <div className="space-y-3">
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-lg text-xs leading-relaxed border"
                style={{
                  backgroundColor: 'var(--accent-amber-soft)',
                  borderColor: 'var(--accent-amber)',
                  color: 'var(--accent-amber-bright)',
                }}
              >
                <WarningIcon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Akun <strong>{user?.email ?? 'tidak dikenal'}</strong> belum
                  memiliki izin sebagai panitia hitung. Gunakan akun Google
                  panitia yang terdaftar.
                </span>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold surface-card hover:opacity-90 cursor-pointer disabled:opacity-60"
              >
                <LogOutIcon className="w-4 h-4" />
                <span>Ganti / Keluar Akun</span>
              </button>
            </div>
          )}
        </div>

        <div className="border-t pt-5 space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2 text-xs font-bold">
            <BroadcastIcon className="w-4 h-4 shrink-0" />
            <span>Warga / Saksi Ingin Memantau Live?</span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Tidak perlu login. Pindai QR code dari panitia atau masukkan kode
            sesi siaran di bawah ini.
          </p>
          <form onSubmit={handleOpenLiveViewer} className="space-y-2.5">
            <div>
              <label
                htmlFor="gate-live-session"
                className="block text-[11px] font-semibold mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Kode Sesi atau Tautan Live HP
              </label>
              <input
                id="gate-live-session"
                type="text"
                value={sessionInput}
                onChange={(e) => {
                  setSessionInput(e.target.value);
                  if (sessionError) setSessionError(null);
                }}
                placeholder=""
                autoComplete="off"
                className="form-field w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            {sessionError && (
              <p
                role="alert"
                className="text-[11px]"
                style={{ color: 'var(--accent-red)' }}
              >
                {sessionError}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-lg text-xs font-bold surface-sub hover:opacity-90 cursor-pointer"
            >
              Buka Layar Live HP
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
