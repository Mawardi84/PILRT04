import React, { useState } from 'react';
import type { ElectionState } from '../types/election';
import type { TallySummary } from '../utils/tally';
import { TrophyIcon, WarningIcon } from './Icons';

interface WinnerAndTieModalProps {
  isOpen: boolean;
  state: ElectionState;
  summary: TallySummary;
  onClose: () => void;
  onLockSingleWinner: (
    winnerName: string,
    runnerUpName: string,
    transferredToSecond: boolean,
    transferredReason: string
  ) => void;
  onResolveTieConsensus: (
    winnerName: string,
    consensusNote: string,
    decidedAtText: string
  ) => void;
  onStartRunoff: (finalists: string[]) => void;
  onUnlockWinner: () => void;
}

export const WinnerAndTieModal: React.FC<WinnerAndTieModalProps> = ({
  isOpen,
  state,
  summary,
  onClose,
  onLockSingleWinner,
  onResolveTieConsensus,
  onStartRunoff,
  onUnlockWinner,
}) => {
  const [transferToSecond, setTransferToSecond] = useState(false);
  const [transferReason, setTransferReason] = useState('');
  const [consensusWinner, setConsensusWinner] = useState('');
  const [consensusNote, setConsensusNote] = useState('');
  const [consensusTime, setConsensusTime] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const first = summary.candidates[0] ?? null;
  const second = summary.candidates[1] ?? null;

  const handleConfirmSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!first) return;
    if (transferToSecond && !second) {
      setErrorMsg('Tidak ada peringkat #2 untuk pengalihan penetapan.');
      return;
    }
    const chosenWinner = transferToSecond && second ? second.name : first.name;
    onLockSingleWinner(
      chosenWinner,
      second?.name ?? '',
      transferToSecond,
      transferReason.trim()
    );
    setErrorMsg('');
    onClose();
  };

  const handleConfirmConsensus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consensusWinner) {
      setErrorMsg('Pilih salah satu calon dari daftar calon seri.');
      return;
    }
    if (!consensusNote.trim()) {
      setErrorMsg('Isi catatan kesepakatan musyawarah mufakat.');
      return;
    }
    onResolveTieConsensus(
      consensusWinner,
      consensusNote.trim(),
      consensusTime.trim()
    );
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Kunci dan Penetapan Pemenang"
    >
      <div
        className="w-full max-w-xl rounded-2xl border p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2">
            <TrophyIcon className="w-5 h-5" />
            <h3 className="text-lg font-extrabold">
              Kunci &amp; Penetapan Ketua RT 04 Terpilih (Pasal 7)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
          >
            Tutup
          </button>
        </div>

        {state.tieResolution.isLocked ? (
          <div className="space-y-4">
            <div
              className="p-4 rounded-xl border"
              style={{
                background: 'var(--podium-gold)',
                borderColor: 'var(--accent-gold)',
              }}
            >
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-gold-bright)' }}>
                Penetapan Terkunci
              </div>
              <div className="text-2xl font-extrabold mt-1">
                {state.tieResolution.winnerName}
              </div>
              <p className="text-xs mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                Metode:{' '}
                {state.tieResolution.mode === 'musyawarah_mufakat'
                  ? 'Musyawarah Mufakat Calon Seri'
                  : state.tieResolution.mode === 'transferred_to_second'
                    ? 'Pengalihan ke Peringkat #2 (Peringkat #1 Berhalangan/Mundur)'
                    : 'Pemenang Suara Terbanyak Tunggal'}
              </p>
              {state.tieResolution.consensusNote && (
                <p className="text-xs mt-1">Catatan: {state.tieResolution.consensusNote}</p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onUnlockWinner}
                className="px-4 py-2 text-xs font-bold rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--accent-red)', color: '#ffffff' }}
              >
                Buka Kunci Penetapan
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : summary.candidates.length === 0 ? (
          <div className="text-sm py-4" style={{ color: 'var(--text-muted)' }}>
            Belum ada suara sah masuk untuk ditetapkan sebagai pemenang.
          </div>
        ) : summary.isTiedAtTop ? (
          /* SERI TERATAS: Blokir penetapan tunggal, wajib Opsi A atau Opsi B */
          <div className="space-y-4">
            <div
              className="p-4 rounded-xl border space-y-2"
              style={{
                backgroundColor: 'var(--accent-amber-soft)',
                borderColor: 'var(--accent-amber-bright)',
              }}
            >
              <div className="flex items-center gap-2 font-extrabold text-sm" style={{ color: 'var(--accent-amber-bright)' }}>
                <WarningIcon className="w-5 h-5 shrink-0" />
                <span>PERINGATAN SERI TERATAS — PENETAPAN TUNGGAL DIBLOKIR</span>
              </div>
              <p className="text-xs leading-relaxed">
                Terdapat {summary.tiedLeaders.length} calon memperoleh suara tertinggi yang sama ({summary.topVotes} suara):{' '}
                <strong>{summary.tiedLeaders.join(', ')}</strong>. Sesuai Pasal 7, pilih penyelesaian melalui Musyawarah Mufakat atau Pemilihan Ulang Putaran berikutnya.
              </p>
            </div>

            {/* Opsi A: Musyawarah Mufakat */}
            <form onSubmit={handleConfirmConsensus} className="surface-sub rounded-xl p-4 space-y-3">
              <div className="text-sm font-bold">
                Opsi A · Musyawarah Mufakat Forum Saksi &amp; Calon Seri
              </div>
              <div>
                <label htmlFor="consensus-winner-select" className="block text-xs font-semibold mb-1">
                  Pilih Calon Ketua RT Hasil Musyawarah Mufakat
                </label>
                <select
                  id="consensus-winner-select"
                  value={consensusWinner}
                  onChange={(e) => setConsensusWinner(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg form-field"
                >
                  <option value="">— Pilih —</option>
                  {summary.tiedLeaders.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="consensus-note-input" className="block text-xs font-semibold mb-1">
                  Catatan Kesepakatan Musyawarah Mufakat
                </label>
                <textarea
                  id="consensus-note-input"
                  rows={2}
                  value={consensusNote}
                  placeholder=""
                  onChange={(e) => setConsensusNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg form-field"
                />
              </div>
              <div>
                <label htmlFor="consensus-time-input" className="block text-xs font-semibold mb-1">
                  Waktu Penetapan (WIB)
                </label>
                <input
                  id="consensus-time-input"
                  type="text"
                  value={consensusTime}
                  placeholder=""
                  onChange={(e) => setConsensusTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg form-field"
                />
              </div>
              {errorMsg && (
                <p className="text-xs font-semibold" style={{ color: 'var(--accent-red)' }}>
                  {errorMsg}
                </p>
              )}
              <button
                type="submit"
                className="w-full py-2.5 text-xs font-extrabold rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--accent-gold)', color: '#0f172a' }}
              >
                Tetapkan Pemenang via Musyawarah Mufakat
              </button>
            </form>

            {/* Opsi B: Pemilihan Ulang Putaran >= 2 */}
            <div className="surface-sub rounded-xl p-4 space-y-2.5">
              <div className="text-sm font-bold">
                Opsi B · Mulai Pemilihan Ulang Putaran {state.currentRound + 1}
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Putaran {state.currentRound} akan diarsipkan sebagai snapshot read-only, finalis seri dikunci di meja hitung baru, dan kategori tidak sah Pasal 5 (6) diaktifkan otomatis.
              </p>
              <button
                type="button"
                onClick={() => {
                  onStartRunoff(summary.tiedLeaders);
                  onClose();
                }}
                className="w-full py-2.5 text-xs font-extrabold rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
              >
                Mulai Pemilihan Ulang Putaran {state.currentRound + 1}
              </button>
            </div>
          </div>
        ) : (
          /* Pemenang Tunggal */
          <form onSubmit={handleConfirmSingle} className="space-y-4">
            <div
              className="p-4 rounded-xl border"
              style={{
                background: 'var(--podium-gold)',
                borderColor: 'var(--accent-gold)',
              }}
            >
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-gold-bright)' }}>
                Peringkat #1 Suara Terbanyak
              </div>
              <div className="text-2xl font-extrabold mt-1">{first?.name}</div>
              <div className="text-sm mono-num mt-1">
                {first?.votes} suara sah ({first?.percentage}%)
              </div>
            </div>

            {second && (
              <div className="surface-sub rounded-xl p-3.5 space-y-2.5">
                <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={transferToSecond}
                    onChange={(e) => setTransferToSecond(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    Alihkan penetapan Ketua RT ke Peringkat #2 (<strong>{second.name}</strong> — {second.votes} suara) apabila Peringkat #1 berhalangan tetap / mengundurkan diri (Pasal 7).
                  </span>
                </label>

                {transferToSecond && (
                  <div>
                    <label htmlFor="transfer-reason-input" className="block text-xs font-semibold mb-1">
                      Alasan Pengalihan ke Peringkat #2
                    </label>
                    <input
                      id="transfer-reason-input"
                      type="text"
                      value={transferReason}
                      placeholder=""
                      onChange={(e) => setTransferReason(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg form-field"
                    />
                  </div>
                )}
              </div>
            )}

            {errorMsg && (
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-red)' }}>
                {errorMsg}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-extrabold rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--accent-gold)', color: '#0f172a' }}
              >
                Kunci &amp; Tetapkan Ketua RT Terpilih
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
