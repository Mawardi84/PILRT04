import React, { useEffect, useMemo, useState } from 'react';
import { INVALID_CATEGORIES } from '../constants/electionRules';
import { useLiveSessionViewer } from '../hooks/useLiveBroadcast';
import type { ThemeMode } from '../types/election';
import { CandidateAvatar } from './CandidateAvatar';
import {
  FreezeIcon,
  ShieldLogoIcon,
  TrophyIcon,
} from './Icons';

interface MobileLiveViewProps {
  sessionId: string | null;
}

type MobileTab = 'score' | 'chart' | 'invalid';

export const MobileLiveView: React.FC<MobileLiveViewProps> = ({ sessionId }) => {
  const { status, session, lastReceivedAt } = useLiveSessionViewer(sessionId);
  const [tab, setTab] = useState<MobileTab>('score');
  const [localTheme, setLocalTheme] = useState<ThemeMode | null>(null);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  );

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

  const theme: ThemeMode = localTheme ?? session?.theme ?? 'studio-dark';
  const cycleTheme = () => {
    const order: ThemeMode[] = ['studio-dark', 'emerald-light', 'high-contrast'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    setLocalTheme(next);
  };

  const lastUpdateLabel = useMemo(() => {
    if (!lastReceivedAt) return 'Menunggu pembaruan';
    return `Update ${new Date(lastReceivedAt).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })} WIB`;
  }, [lastReceivedAt]);

  const candidates = session?.candidates ?? [];
  const first = candidates[0] ?? null;
  const second = candidates[1] ?? null;
  const topVotes = first?.votes ?? 0;
  const isTiedAtTop =
    first !== null && second !== null && first.votes > 0 && first.votes === second.votes;
  const duelSum = (first?.votes ?? 0) + (second?.votes ?? 0);
  const firstDuelShare = duelSum > 0 && first ? (first.votes / duelSum) * 100 : 50;
  const secondDuelShare = duelSum > 0 && second ? (second.votes / duelSum) * 100 : 50;

  const reconBadge = useMemo(() => {
    if (!session) return { label: '-', bg: 'var(--bg-surface-2)', fg: 'var(--text-secondary)' };
    if (session.reconStatus === 'matched') {
      return {
        label: 'Cocok',
        bg: 'var(--accent-green-soft)',
        fg: 'var(--accent-green)',
      };
    }
    if (session.reconStatus === 'mismatch') {
      return {
        label: 'Selisih',
        bg: 'var(--accent-red-soft)',
        fg: 'var(--accent-red)',
      };
    }
    return {
      label: 'Berjalan',
      bg: 'var(--accent-amber-soft)',
      fg: 'var(--accent-amber-bright)',
    };
  }, [session]);

  const statusBadge = useMemo(() => {
    if (session?.isLocked) {
      return { label: 'FINAL', color: 'var(--accent-gold)', bg: 'rgba(245,158,11,0.18)', pulse: false };
    }
    if (session?.isFrozen) {
      return { label: 'VERIFIKASI', color: 'var(--accent-amber-bright)', bg: 'var(--accent-amber-soft)', pulse: false };
    }
    if (session && !session.sessionActive) {
      return { label: 'JEDA', color: 'var(--text-muted)', bg: 'var(--bg-surface-2)', pulse: false };
    }
    return { label: 'LIVE', color: 'var(--accent-red)', bg: 'var(--accent-red-soft)', pulse: true };
  }, [session]);

  return (
    <div
      data-theme={theme}
      className="app-shell min-h-screen flex flex-col overflow-x-hidden"
    >
      {/* Compact Sticky Mobile Header */}
      <header
        className="sticky top-0 z-20 border-b px-3.5 py-2.5 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="p-1.5 rounded-lg shrink-0"
              style={{
                backgroundColor: 'var(--accent-blue-soft)',
                color: 'var(--accent-blue-bright)',
              }}
            >
              <ShieldLogoIcon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold truncate">
                  {session?.title ?? 'Siaran Live Pil-RT'}
                </h1>
                {session && (
                  <span
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                    style={{ backgroundColor: statusBadge.bg, color: statusBadge.color }}
                  >
                    {statusBadge.pulse && (
                      <span
                        className="w-1.5 h-1.5 rounded-full live-dot"
                        style={{ backgroundColor: statusBadge.color }}
                      />
                    )}
                    {statusBadge.label}
                  </span>
                )}
              </div>
              <p className="text-[11px] truncate mono-num" style={{ color: 'var(--text-muted)' }}>
                {session && session.currentRound > 1
                  ? `Putaran ${session.currentRound} · ${clockText} WIB`
                  : `${clockText} WIB`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={cycleTheme}
            aria-label="Ganti tema layar HP"
            className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg surface-sub shrink-0 cursor-pointer"
          >
            Tema
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-lg w-full mx-auto px-3.5 py-4 space-y-4">
        {/* Loading / Invalid / Empty States */}
        {status === 'loading' && (
          <div className="surface-card rounded-2xl p-8 text-center space-y-3">
            <div
              className="w-10 h-10 rounded-full mx-auto border-2 border-t-transparent animate-spin"
              style={{ borderColor: 'var(--accent-blue-bright)', borderTopColor: 'transparent' }}
            />
            <p className="text-sm font-bold">Menghubungkan ke siaran panitia...</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Mohon tunggu sebentar, perolehan suara akan tampil otomatis.
            </p>
          </div>
        )}

        {status === 'invalid_id' && (
          <div className="surface-card rounded-2xl p-6 text-center space-y-2.5">
            <p className="text-base font-extrabold">Tautan Siaran Tidak Valid</p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Pastikan Anda memindai QR Code atau membuka tautan lengkap yang dibagikan oleh Panitia Pemilihan RT.
            </p>
          </div>
        )}

        {status === 'not_found' && (
          <div className="surface-card rounded-2xl p-6 text-center space-y-2.5">
            <p className="text-base font-extrabold">Sesi Siaran Belum Dimulai</p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Panitia belum mengaktifkan siaran live untuk tautan ini. Halaman akan otomatis terisi begitu penghitungan dimulai.
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="surface-card rounded-2xl p-6 text-center space-y-2.5">
            <p className="text-base font-extrabold" style={{ color: 'var(--accent-red)' }}>
              Koneksi Siaran Terputus
            </p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Tidak dapat memuat data siaran saat ini. Periksa jaringan seluler atau WiFi Anda lalu muat ulang halaman.
            </p>
          </div>
        )}

        {/* Active Live Broadcast View */}
        {status === 'connected' && session && (
          <>
            {/* Breaking Banner */}
            {session.breakingBannerActive && session.breakingBannerText && (
              <div
                className="rounded-xl px-3.5 py-2.5 border text-xs font-bold leading-snug"
                style={{
                  backgroundColor: 'var(--accent-amber-soft)',
                  borderColor: 'var(--accent-amber-bright)',
                  color: 'var(--text-primary)',
                }}
                role="status"
              >
                {session.breakingBannerText}
              </div>
            )}

            {/* Freeze / Standby Banner */}
            {session.isFrozen && (
              <div
                className="rounded-xl px-3.5 py-2.5 border flex items-center gap-2.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--accent-blue-soft)',
                  borderColor: 'var(--accent-blue-bright)',
                }}
                role="status"
              >
                <FreezeIcon className="w-4 h-4 shrink-0" />
                <span>Tampilan sedang ditahan sementara untuk verifikasi panitia.</span>
              </div>
            )}

            {/* Paused Banner */}
            {!session.sessionActive && !session.isLocked && (
              <div
                className="rounded-xl px-3.5 py-2.5 border text-xs font-semibold text-center"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                Siaran live sementara dijeda oleh operator. Menampilkan hasil terakhir.
              </div>
            )}

            {/* Official Winner Celebration Card */}
            {session.isLocked && session.winnerName && (
              <section
                aria-label="Penetapan Pemenang"
                className="winner-stage-card rounded-2xl p-5 text-center border-2 space-y-3"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(245,158,11,0.20), rgba(15,23,42,0.08))',
                  borderColor: 'var(--accent-gold)',
                }}
              >
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest" style={{ backgroundColor: 'var(--accent-gold)', color: '#0f172a' }}>
                  <TrophyIcon className="w-3.5 h-3.5" />
                  <span>Ketua RT Terpilih</span>
                </div>
                <div className="flex justify-center pt-1">
                  <div className="winner-halo rounded-full p-1">
                    <CandidateAvatar
                      name={session.winnerName}
                      photos={{}}
                      size="lg"
                      isGold
                    />
                  </div>
                </div>
                <div>
                  <h2 className="text-xl font-black tracking-tight break-words">
                    {session.winnerName}
                  </h2>
                  <p className="text-sm font-bold mono-num mt-1" style={{ color: 'var(--accent-gold)' }}>
                    {session.winnerVotes} suara · {session.winnerPercent.toFixed(1)}% suara sah
                  </p>
                  {session.decidedAtText && (
                    <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                      Ditetapkan: {session.decidedAtText}
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* 4 Hero Summary Tiles */}
            <section className="grid grid-cols-2 gap-2.5" aria-label="Ringkasan Surat Suara">
              <div className="surface-card rounded-xl p-3">
                <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Suara Sah
                </p>
                <p className="text-2xl font-black mono-num" style={{ color: 'var(--accent-green)' }}>
                  {session.totalValid}
                </p>
              </div>
              <div className="surface-card rounded-xl p-3">
                <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Tidak Sah
                </p>
                <p className="text-2xl font-black mono-num" style={{ color: 'var(--accent-red)' }}>
                  {session.totalInvalid}
                </p>
              </div>
              <div className="surface-card rounded-xl p-3">
                <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Total Masuk{session.dptTotal > 0 ? ` / ${session.dptTotal} DPT` : ''}
                </p>
                <p className="text-2xl font-black mono-num">
                  {session.totalEntered}
                  {session.dptTotal > 0 && (
                    <span className="text-xs font-bold ml-1.5" style={{ color: 'var(--text-muted)' }}>
                      ({((session.totalEntered / session.dptTotal) * 100).toFixed(1)}%)
                    </span>
                  )}
                </p>
              </div>
              <div className="surface-card rounded-xl p-3 flex flex-col justify-between">
                <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Status Hitung
                </p>
                <div className="mt-1">
                  <span
                    className="inline-block px-2 py-0.5 rounded-md text-xs font-extrabold"
                    style={{ backgroundColor: reconBadge.bg, color: reconBadge.fg }}
                  >
                    {reconBadge.label}
                  </span>
                </div>
              </div>
            </section>

            {/* Head-to-head Duel Bar (#1 vs #2) */}
            {first && second && duelSum > 0 && (
              <section className="surface-card rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="truncate">{first.name}</span>
                  <span className="text-[10px] uppercase tracking-wider shrink-0" style={{ color: 'var(--text-muted)' }}>
                    Duel #1 vs #2
                  </span>
                  <span className="truncate text-right">{second.name}</span>
                </div>
                <div className="w-full h-3 rounded-full overflow-hidden flex" style={{ backgroundColor: 'var(--bg-surface-2)' }}>
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${firstDuelShare}%`,
                      backgroundColor: isTiedAtTop ? 'var(--accent-gold)' : 'var(--accent-blue-bright)',
                    }}
                  />
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${secondDuelShare}%`,
                      backgroundColor: isTiedAtTop ? 'var(--accent-amber-bright)' : 'var(--accent-slate)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] mono-num font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  <span>{first.votes} ({firstDuelShare.toFixed(1)}%)</span>
                  <span>
                    {isTiedAtTop
                      ? 'Seri Mutlak!'
                      : `Selisih ${first.votes - second.votes} suara`}
                  </span>
                  <span>{second.votes} ({secondDuelShare.toFixed(1)}%)</span>
                </div>
              </section>
            )}

            {/* Mobile Tab Switcher */}
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-xl surface-sub"
              role="tablist"
              aria-label="Pilih tampilan layar HP"
            >
              {(
                [
                  { id: 'score', label: 'Skor' },
                  { id: 'chart', label: 'Grafik' },
                  { id: 'invalid', label: 'Tidak Sah' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => setTab(item.id)}
                  className="py-2 text-xs font-extrabold rounded-lg transition-colors cursor-pointer"
                  style={
                    tab === item.id
                      ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Tab 1: Live Scoreboard Cards */}
            {tab === 'score' && (
              <section className="space-y-2.5" aria-label="Perolehan Suara Calon">
                {candidates.length === 0 ? (
                  <div className="surface-card rounded-xl p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    Belum ada surat suara sah yang dihitung.
                  </div>
                ) : (
                  candidates.map((c) => {
                    const isLeader = c.rank === 1 && c.votes > 0;
                    const marginText =
                      isLeader && isTiedAtTop
                        ? 'Seri di puncak'
                        : isLeader && second
                          ? `Unggul ${c.votes - second.votes} suara dari #2`
                          : !isLeader && topVotes > 0
                            ? `Tertinggal ${topVotes - c.votes} suara dari #1`
                            : '';

                    return (
                      <article
                        key={c.name}
                        className={`rounded-xl p-3.5 space-y-2.5 ${
                          isLeader ? 'podium-gold-card' : 'surface-card'
                        } ${
                          session.lastPulseCandidate === c.name ? 'vote-pulse' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 mono-num"
                              style={{
                                backgroundColor: isLeader
                                  ? 'var(--accent-gold)'
                                  : 'var(--bg-surface-2)',
                                color: isLeader ? '#0f172a' : 'var(--text-secondary)',
                              }}
                            >
                              {c.rank}
                            </span>
                            <CandidateAvatar
                              name={c.name}
                              photos={{}}
                              size="sm"
                              isGold={isLeader}
                            />
                            <div className="min-w-0">
                              <h3 className="text-sm font-extrabold leading-tight break-words">
                                {c.name}
                              </h3>
                              {marginText && (
                                <p className="text-[11px] font-semibold mt-0.5" style={{ color: isLeader ? 'var(--accent-gold)' : 'var(--text-muted)' }}>
                                  {marginText}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-2xl font-black mono-num leading-none">
                              {c.votes}
                            </p>
                            <p className="text-[11px] font-bold mono-num mt-0.5" style={{ color: 'var(--text-muted)' }}>
                              {c.percentage.toFixed(1)}%
                            </p>
                          </div>
                        </div>

                        <div
                          className="w-full h-2 rounded-full overflow-hidden"
                          style={{ backgroundColor: 'rgba(148,163,184,0.22)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.min(100, c.percentage)}%`,
                              backgroundColor: isLeader
                                ? 'var(--accent-gold)'
                                : 'var(--accent-blue-bright)',
                            }}
                          />
                        </div>
                      </article>
                    );
                  })
                )}
              </section>
            )}

            {/* Tab 2: Horizontal Bar Chart */}
            {tab === 'chart' && (
              <section className="surface-card rounded-xl p-4 space-y-3.5" aria-label="Grafik Perolehan Suara">
                {candidates.length === 0 ? (
                  <p className="text-xs text-center py-4" style={{ color: 'var(--text-muted)' }}>
                    Belum ada data grafik.
                  </p>
                ) : (
                  candidates.map((c) => {
                    const ratio = topVotes > 0 ? (c.votes / topVotes) * 100 : 0;
                    const isLeader = c.rank === 1 && c.votes > 0;
                    return (
                      <div key={c.name} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <span className="break-words">{c.rank}. {c.name}</span>
                          <span className="mono-num shrink-0">
                            {c.votes} ({c.percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full h-5 rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-surface-2)' }}>
                          <div
                            className="h-full rounded-lg transition-all duration-500 flex items-center justify-end pr-2 text-[10px] font-black text-white mono-num"
                            style={{
                              width: `${Math.max(ratio, c.votes > 0 ? 12 : 0)}%`,
                              backgroundColor: isLeader
                                ? 'var(--accent-gold)'
                                : 'var(--accent-blue-bright)',
                              color: isLeader ? '#0f172a' : '#ffffff',
                            }}
                          >
                            {c.votes > 0 ? c.votes : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </section>
            )}

            {/* Tab 3: Invalid Breakdown */}
            {tab === 'invalid' && (
              <section className="surface-card rounded-xl p-4 space-y-2.5" aria-label="Rincian Suara Tidak Sah">
                {INVALID_CATEGORIES.map((cat) => {
                  const count = session.invalidCounts[cat.id] ?? 0;
                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug">{cat.shortLabel}</p>
                        <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {cat.code}
                        </p>
                      </div>
                      <span
                        className="px-2.5 py-1 rounded-lg text-sm font-black mono-num shrink-0"
                        style={{
                          backgroundColor: count > 0 ? 'var(--accent-red-soft)' : 'var(--bg-surface-2)',
                          color: count > 0 ? 'var(--accent-red)' : 'var(--text-muted)',
                        }}
                      >
                        {count}
                      </span>
                    </div>
                  );
                })}
              </section>
            )}
          </>
        )}
      </main>

      <footer
        className="border-t px-3.5 py-2.5 text-center text-[11px]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <p className="font-semibold">
          Mode Layar HP (Hanya Baca) · {lastUpdateLabel}
        </p>
        <p className="text-[10px] mt-0.5">
          Data publik hasil hitung · Tanpa NIK, alamat, maupun daftar pemilih
        </p>
      </footer>
    </div>
  );
};
