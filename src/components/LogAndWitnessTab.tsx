import React, { useMemo, useState } from 'react';
import { INVALID_CATEGORIES } from '../constants/electionRules';
import type {
  AttendanceEntry,
  BallotEntry,
  ElectionState,
} from '../types/election';
import type { TallySummary } from '../utils/tally';
import { TrashIcon } from './Icons';

interface LogAndWitnessTabProps {
  state: ElectionState;
  summary: TallySummary;
  ballots: BallotEntry[];
  isArchiveReadOnly: boolean;
  onDeleteBallot: (id: string) => void;
  onUpdateWitnessNotes: (notes: string) => void;
  onAddAttendance: (entry: Omit<AttendanceEntry, 'id'>) => void;
  onDeleteAttendance: (id: string) => void;
}

export const LogAndWitnessTab: React.FC<LogAndWitnessTabProps> = ({
  state,
  summary,
  ballots,
  isArchiveReadOnly,
  onDeleteBallot,
  onUpdateWitnessNotes,
  onAddAttendance,
  onDeleteAttendance,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [attName, setAttName] = useState('');
  const [attRole, setAttRole] = useState('');
  const [attAddress, setAttAddress] = useState('');
  const [attStatus, setAttStatus] = useState<AttendanceEntry['presenceStatus']>('');
  const [attTime, setAttTime] = useState('');

  const filteredBallots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const reversed = [...ballots].reverse();
    if (!q) return reversed;
    return reversed.filter((b) => {
      const cat = INVALID_CATEGORIES.find((c) => c.id === b.invalidCategoryId);
      const label = b.type === 'valid' ? b.candidateName : cat?.label ?? 'Tidak Sah';
      return (
        label.toLowerCase().includes(q) ||
        (b.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [ballots, searchQuery]);

  const handleAddAttendanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attName.trim()) return;
    onAddAttendance({
      name: attName.trim(),
      role: attRole.trim(),
      address: attAddress.trim(),
      presenceStatus: attStatus,
      signedAt: attTime.trim(),
    });
    setAttName('');
    setAttRole('');
    setAttAddress('');
    setAttStatus('');
    setAttTime('');
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Breakdown Tidak Sah + Catatan Kesepakatan Saksi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="surface-card rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="text-base font-bold">Rincian Suara Tidak Sah (Pasal 5)</h2>
            <span className="text-xs font-bold mono-num" style={{ color: 'var(--accent-red)' }}>
              Total: {summary.reconciliation.totalInvalid}
            </span>
          </div>
          <div className="space-y-2">
            {INVALID_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg surface-sub text-xs"
              >
                <div>
                  <span className="font-bold mr-1.5">{cat.code}</span>
                  <span>{cat.label}</span>
                </div>
                <span className="font-extrabold mono-num text-sm shrink-0">
                  {summary.invalidBreakdown[cat.id] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card rounded-xl p-4 space-y-3">
          <div className="border-b pb-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="text-base font-bold">Catatan Kesepakatan Forum Saksi</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Catat kesepakatan bersama panitia &amp; saksi (misalnya penyeragaman ejaan nama panggilan atau keputusan syarat calon Pasal 4).
            </p>
          </div>
          <div>
            <label htmlFor="witness-consensus-notes" className="block text-xs font-semibold mb-1.5">
              Isi Catatan Forum Saksi (Tercetak di Berita Acara Halaman 4)
            </label>
            <textarea
              id="witness-consensus-notes"
              rows={8}
              value={state.witnessConsensusNotes}
              placeholder=""
              onChange={(e) => onUpdateWitnessNotes(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-lg form-field"
            />
          </div>
        </section>
      </div>

      {/* Row 2: Daftar Hadir Rapat Terbuka */}
      <section className="surface-card rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-base font-bold">Daftar Hadir Rapat Terbuka Penghitungan Suara</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Data ini dicetak otomatis pada Berita Acara Halaman 5.
            </p>
          </div>
          <span className="text-xs mono-num" style={{ color: 'var(--text-muted)' }}>
            {state.attendance.length} tercatat
          </span>
        </div>

        <form onSubmit={handleAddAttendanceSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
          <div>
            <label htmlFor="att-name" className="block text-xs font-semibold mb-1">
              Nama Lengkap
            </label>
            <input
              id="att-name"
              type="text"
              value={attName}
              placeholder=""
              onChange={(e) => setAttName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="att-role" className="block text-xs font-semibold mb-1">
              Unsur / Jabatan
            </label>
            <input
              id="att-role"
              type="text"
              value={attRole}
              placeholder=""
              onChange={(e) => setAttRole(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="att-address" className="block text-xs font-semibold mb-1">
              Alamat / Rumah
            </label>
            <input
              id="att-address"
              type="text"
              value={attAddress}
              placeholder=""
              onChange={(e) => setAttAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="att-status" className="block text-xs font-semibold mb-1">
              Status Kehadiran
            </label>
            <select
              id="att-status"
              value={attStatus}
              onChange={(e) =>
                setAttStatus(e.target.value as AttendanceEntry['presenceStatus'])
              }
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            >
              <option value="">— Pilih —</option>
              <option value="hadir">Hadir Langsung</option>
              <option value="wakil">Diwakilkan</option>
              <option value="izin">Izin</option>
            </select>
          </div>
          <div>
            <label htmlFor="att-time" className="block text-xs font-semibold mb-1">
              Jam Hadir (WIB)
            </label>
            <input
              id="att-time"
              type="text"
              value={attTime}
              placeholder=""
              onChange={(e) => setAttTime(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <button
            type="submit"
            disabled={!attName.trim()}
            className="px-4 py-2 text-xs font-bold rounded-lg cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
          >
            + Tambah Hadir
          </button>
        </form>

        {state.attendance.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-xs uppercase" style={{ backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-muted)' }}>
                  <th className="py-2 px-3">No</th>
                  <th className="py-2 px-3">Nama Lengkap</th>
                  <th className="py-2 px-3">Unsur / Jabatan</th>
                  <th className="py-2 px-3">Alamat</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Jam</th>
                  <th className="py-2 px-3 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody>
                {state.attendance.map((item, idx) => (
                  <tr key={item.id} className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <td className="py-2 px-3 mono-num">{idx + 1}</td>
                    <td className="py-2 px-3 font-semibold">{item.name}</td>
                    <td className="py-2 px-3">{item.role || '—'}</td>
                    <td className="py-2 px-3">{item.address || '—'}</td>
                    <td className="py-2 px-3">
                      {item.presenceStatus === 'hadir'
                        ? 'Hadir Langsung'
                        : item.presenceStatus === 'wakil'
                          ? 'Diwakilkan'
                          : item.presenceStatus === 'izin'
                            ? 'Izin'
                            : '—'}
                    </td>
                    <td className="py-2 px-3 mono-num">{item.signedAt || '—'}</td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteAttendance(item.id)}
                        aria-label={`Hapus kehadiran ${item.name}`}
                        className="p-1.5 rounded-md surface-sub hover:opacity-80 cursor-pointer"
                        style={{ color: 'var(--accent-red)' }}
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Belum ada peserta rapat terbuka yang dicatat.
          </p>
        )}
      </section>

      {/* Row 3: Riwayat Kronologis Pembacaan Surat Suara */}
      <section className="surface-card rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-base font-bold">Riwayat Kronologis Pembacaan Surat Suara</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Menghapus entri akan menghitung ulang seluruh perolehan dan peringkat secara otomatis.
            </p>
          </div>
          <div className="w-full sm:w-64">
            <label htmlFor="log-search-input" className="block text-xs font-semibold mb-1">
              Cari Log Surat Suara
            </label>
            <input
              id="log-search-input"
              type="text"
              value={searchQuery}
              placeholder=""
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-1.5 text-sm rounded-lg form-field"
            />
          </div>
        </div>

        {filteredBallots.length === 0 ? (
          <p className="text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>
            Belum ada catatan pembacaan surat suara yang sesuai.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-xs uppercase sticky top-0" style={{ backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-muted)' }}>
                  <th className="py-2 px-3">Urutan</th>
                  <th className="py-2 px-3">Waktu</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Pilihan / Kategori Tidak Sah</th>
                  <th className="py-2 px-3 text-right">Koreksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredBallots.map((b) => {
                  const seqNum = ballots.findIndex((orig) => orig.id === b.id) + 1;
                  const cat = INVALID_CATEGORIES.find((c) => c.id === b.invalidCategoryId);
                  const timeStr = new Date(b.timestamp).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false,
                  });
                  return (
                    <tr key={b.id} className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                      <td className="py-2 px-3 mono-num">#{seqNum}</td>
                      <td className="py-2 px-3 mono-num text-xs">{timeStr}</td>
                      <td className="py-2 px-3 text-xs font-bold">
                        {b.type === 'valid' ? (
                          <span style={{ color: 'var(--accent-green-bright)' }}>SAH</span>
                        ) : (
                          <span style={{ color: 'var(--accent-red)' }}>TIDAK SAH</span>
                        )}
                      </td>
                      <td className="py-2 px-3 font-medium">
                        {b.type === 'valid'
                          ? b.candidateName
                          : cat
                            ? `${cat.code} — ${cat.label}`
                            : 'Suara Tidak Sah'}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          disabled={isArchiveReadOnly}
                          onClick={() => onDeleteBallot(b.id)}
                          aria-label={`Hapus surat suara #${seqNum}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md surface-sub hover:opacity-80 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                          style={{ color: 'var(--accent-red)' }}
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
