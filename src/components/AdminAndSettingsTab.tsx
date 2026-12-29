import React, { useRef, useState } from 'react';
import { ENVELOPE_DEFINITIONS } from '../constants/electionRules';
import type {
  AdminFormData,
  ElectionState,
  EnvelopeRecord,
  PeriodRuleMode,
  SealEnvelopeCode,
  VoterEligibilityStatus,
  VoterRef,
} from '../types/election';
import { exportBallotsToCsv, exportStateToJson, importStateFromJson } from '../utils/storage';
import { ConfirmModal } from './ConfirmModal';
import { TrashIcon } from './Icons';

interface AdminAndSettingsTabProps {
  state: ElectionState;
  simRunning: 'idle' | 'quick' | 'tie';
  onUpdateAdmin: (patch: Partial<AdminFormData>) => void;
  onUpdateEnvelope: (code: SealEnvelopeCode, patch: Partial<EnvelopeRecord>) => void;
  onSetPeriodRuleMode: (mode: PeriodRuleMode) => void;
  onAddVoterRef: (entry: Omit<VoterRef, 'id'>) => void;
  onDeleteVoterRef: (id: string) => void;
  onImportVotersCsv: (rawText: string) => number;
  onImportFullState: (nextState: ElectionState) => void;
  onStartSimulation: (mode: 'quick' | 'tie') => void;
  onStopSimulation: () => void;
  onClearAdminOnly: () => void;
  onResetAllData: () => void;
}

const STATUS_LABELS: Record<VoterEligibilityStatus, string> = {
  '': '— Pilih —',
  eligible: 'Memenuhi Syarat (Sah)',
  tms_non_rt04: 'TMS — Bukan KK/KTP & Domisili RT 04',
  tms_contract: 'TMS — Warga Kontrak / Luar Domisili',
  tms_official_rw_lkk: 'TMS — Pengurus Inti RW 04 / Kel / LKK',
  tms_two_periods: 'TMS — Sudah Menjabat >= 2 Periode',
};

export const AdminAndSettingsTab: React.FC<AdminAndSettingsTabProps> = ({
  state,
  simRunning,
  onUpdateAdmin,
  onUpdateEnvelope,
  onSetPeriodRuleMode,
  onAddVoterRef,
  onDeleteVoterRef,
  onImportVotersCsv,
  onImportFullState,
  onStartSimulation,
  onStopSimulation,
  onClearAdminOnly,
  onResetAllData,
}) => {
  const [voterName, setVoterName] = useState('');
  const [voterAddress, setVoterAddress] = useState('');
  const [voterStatus, setVoterStatus] = useState<VoterEligibilityStatus>('');
  const [voterPeriods, setVoterPeriods] = useState('');
  const [voterConsecutive, setVoterConsecutive] = useState('');
  const [voterNote, setVoterNote] = useState('');
  const [bulkImportText, setBulkImportText] = useState('');
  const [statusFeedback, setStatusFeedback] = useState('');
  const [confirmClearAdminOpen, setConfirmClearAdminOpen] = useState(false);
  const [confirmResetAllOpen, setConfirmResetAllOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { admin } = state;

  const handleAddVoterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voterName.trim()) return;
    onAddVoterRef({
      name: voterName.trim(),
      address: voterAddress.trim(),
      status: voterStatus,
      periodsServed: voterPeriods.trim(),
      consecutivePeriods: voterConsecutive.trim(),
      note: voterNote.trim(),
    });
    setVoterName('');
    setVoterAddress('');
    setVoterStatus('');
    setVoterPeriods('');
    setVoterConsecutive('');
    setVoterNote('');
  };

  const handleBulkImport = () => {
    const count = onImportVotersCsv(bulkImportText);
    if (count > 0) {
      setBulkImportText('');
      setStatusFeedback(`Berhasil mengimpor ${count} data referensi warga.`);
    } else {
      setStatusFeedback('Tidak ada baris data valid yang dapat diimpor.');
    }
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    triggerDownload(
      exportStateToJson(state),
      `pilrt04_ngabean_backup_${Date.now()}.json`,
      'application/json'
    );
  };

  const handleExportCsv = () => {
    triggerDownload(
      exportBallotsToCsv(state),
      `pilrt04_ngabean_rekap_${Date.now()}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const imported = importStateFromJson(content);
      if (imported) {
        onImportFullState(imported);
        setStatusFeedback('Data cadangan JSON berhasil dipulihkan.');
      } else {
        setStatusFeedback('File JSON tidak valid atau format tidak dikenali.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* 1. Simulasi & Cadangan Data */}
      <section className="surface-card rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-base font-bold">Simulasi Uji Coba, Ekspor &amp; Manajemen Data</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Simulasi demo hanya berjalan bila tombol ditekan dan tidak pernah mengisi form saat aplikasi baru dibuka.
            </p>
          </div>
          {statusFeedback && (
            <span className="text-xs font-semibold" style={{ color: 'var(--accent-blue-bright)' }}>
              {statusFeedback}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {simRunning === 'idle' ? (
            <>
              <button
                type="button"
                onClick={() => onStartSimulation('quick')}
                className="px-3.5 py-2 text-xs font-bold rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
              >
                Simulasi Live Quick-Count
              </button>
              <button
                type="button"
                onClick={() => onStartSimulation('tie')}
                className="px-3.5 py-2 text-xs font-bold rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--accent-gold)', color: '#0f172a' }}
              >
                Simulasi Demo Seri
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onStopSimulation}
              className="px-3.5 py-2 text-xs font-bold rounded-lg cursor-pointer"
              style={{ backgroundColor: 'var(--accent-amber)', color: '#0f172a' }}
            >
              Hentikan Simulasi Berjalan
            </button>
          )}

          <button
            type="button"
            onClick={handleExportJson}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
          >
            Ekspor JSON Cadangan
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
          >
            Impor JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJsonFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
          >
            Ekspor CSV Rekapitulasi
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearAdminOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
            style={{ color: 'var(--accent-amber-bright)' }}
          >
            Kosongkan Form Admin
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetAllOpen(true)}
            className="px-3.5 py-2 text-xs font-bold rounded-lg cursor-pointer"
            style={{ backgroundColor: 'var(--accent-red)', color: '#ffffff' }}
          >
            Reset Semua Data
          </button>
        </div>
      </section>

      {/* 2. Aturan Masa Jabatan 2 Periode (Pasal 4) */}
      <section className="surface-card rounded-xl p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold">Aturan Masa Jabatan Maksimal 2 Periode (Pasal 4)</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Menentukan bagaimana peringatan otomatis TMS 2 periode diterapkan saat nama calon dimasukkan di Meja Hitung.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSetPeriodRuleMode('consecutive')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            style={
              state.periodRuleMode === 'consecutive'
                ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                : { backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }
            }
          >
            Secara berturut-turut
          </button>
          <button
            type="button"
            onClick={() => onSetPeriodRuleMode('cumulative')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            style={
              state.periodRuleMode === 'cumulative'
                ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                : { backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }
            }
          >
            Berturut-turut maupun tidak berturut-turut
          </button>
        </div>
      </section>

      {/* 3. Administrasi Berita Acara, DPT & Rekonsiliasi */}
      <section className="surface-card rounded-xl p-4 space-y-4">
        <div className="border-b pb-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="text-base font-bold">Data Administrasi Berita Acara &amp; Rekonsiliasi Kotak Suara</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Seluruh kolom kosong akan otomatis dicetak sebagai garis titik-titik siap tulis tangan pada dokumen Berita Acara F4 / A4.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="admin-letter-number" className="block text-xs font-semibold mb-1">
              Nomor Surat / Berita Acara
            </label>
            <input
              id="admin-letter-number"
              type="text"
              value={admin.letterNumber}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ letterNumber: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="admin-term-period" className="block text-xs font-semibold mb-1">
              Masa Bakti Ketua RT (Tahun)
            </label>
            <input
              id="admin-term-period"
              type="text"
              value={admin.termPeriod}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ termPeriod: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="admin-secretariat" className="block text-xs font-semibold mb-1">
              Alamat Sekretariat Panitia (Kop Surat)
            </label>
            <input
              id="admin-secretariat"
              type="text"
              value={admin.secretariatAddress}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ secretariatAddress: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="admin-date" className="block text-xs font-semibold mb-1">
              Hari &amp; Tanggal Pemilihan
            </label>
            <input
              id="admin-date"
              type="text"
              value={admin.electionDate}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ electionDate: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="admin-start" className="block text-xs font-semibold mb-1">
              Jam Mulai Penghitungan (WIB)
            </label>
            <input
              id="admin-start"
              type="text"
              value={admin.startTime}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ startTime: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="admin-end" className="block text-xs font-semibold mb-1">
              Jam Selesai Penghitungan (WIB)
            </label>
            <input
              id="admin-end"
              type="text"
              value={admin.endTime}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ endTime: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="admin-location" className="block text-xs font-semibold mb-1">
              Tempat / Lokasi Rapat Terbuka
            </label>
            <input
              id="admin-location"
              type="text"
              value={admin.location}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ location: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="admin-dpt-total" className="block text-xs font-semibold mb-1">
              Jumlah Pemilih Terdaftar (DPT)
            </label>
            <input
              id="admin-dpt-total"
              type="number"
              min="0"
              value={admin.dptTotal}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ dptTotal: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
            />
          </div>
          <div>
            <label htmlFor="admin-dpt-present" className="block text-xs font-semibold mb-1">
              Jumlah Pemilih Hadir / Menggunakan Hak Pilih
            </label>
            <input
              id="admin-dpt-present"
              type="number"
              min="0"
              value={admin.dptPresent}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ dptPresent: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
            />
          </div>

          <div>
            <label htmlFor="admin-physical" className="block text-xs font-semibold mb-1">
              Jumlah Fisik Surat Suara di Kotak
            </label>
            <input
              id="admin-physical"
              type="number"
              min="0"
              value={admin.physicalBallotsInBox}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ physicalBallotsInBox: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
            />
          </div>
          <div>
            <label htmlFor="admin-printed" className="block text-xs font-semibold mb-1">
              Surat Suara Diterima / Dicetak
            </label>
            <input
              id="admin-printed"
              type="number"
              min="0"
              value={admin.printedBallots}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ printedBallots: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
            />
          </div>
          <div>
            <label htmlFor="admin-used" className="block text-xs font-semibold mb-1">
              Surat Suara Terpakai
            </label>
            <input
              id="admin-used"
              type="number"
              min="0"
              value={admin.usedBallots}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ usedBallots: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
            />
          </div>
          <div>
            <label htmlFor="admin-damaged" className="block text-xs font-semibold mb-1">
              Surat Suara Rusak / Salah Tulis
            </label>
            <input
              id="admin-damaged"
              type="number"
              min="0"
              value={admin.damagedBallots}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ damagedBallots: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
            />
          </div>
          <div>
            <label htmlFor="admin-remaining" className="block text-xs font-semibold mb-1">
              Surat Suara Sisa / Tidak Terpakai
            </label>
            <input
              id="admin-remaining"
              type="number"
              min="0"
              value={admin.remainingBallots}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ remainingBallots: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
            />
          </div>
        </div>

        {/* Susunan Panitia & Saksi */}
        <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-sm font-bold">Susunan Panitia &amp; Saksi</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="admin-chair" className="block text-xs font-semibold mb-1">
                Ketua Panitia Pemilihan
              </label>
              <input
                id="admin-chair"
                type="text"
                value={admin.chairName}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ chairName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-sec" className="block text-xs font-semibold mb-1">
                Sekretaris Panitia
              </label>
              <input
                id="admin-sec"
                type="text"
                value={admin.secretaryName}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ secretaryName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-m1" className="block text-xs font-semibold mb-1">
                Anggota Panitia 1
              </label>
              <input
                id="admin-m1"
                type="text"
                value={admin.member1Name}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ member1Name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-m2" className="block text-xs font-semibold mb-1">
                Anggota Panitia 2
              </label>
              <input
                id="admin-m2"
                type="text"
                value={admin.member2Name}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ member2Name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-m3" className="block text-xs font-semibold mb-1">
                Anggota Panitia 3
              </label>
              <input
                id="admin-m3"
                type="text"
                value={admin.member3Name}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ member3Name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-w1" className="block text-xs font-semibold mb-1">
                Saksi 1
              </label>
              <input
                id="admin-w1"
                type="text"
                value={admin.witness1Name}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ witness1Name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-w2" className="block text-xs font-semibold mb-1">
                Saksi 2
              </label>
              <input
                id="admin-w2"
                type="text"
                value={admin.witness2Name}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ witness2Name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-w3" className="block text-xs font-semibold mb-1">
                Saksi 3
              </label>
              <input
                id="admin-w3"
                type="text"
                value={admin.witness3Name}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ witness3Name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-winner-nik" className="block text-xs font-semibold mb-1">
                NIK Calon Terpilih
              </label>
              <input
                id="admin-winner-nik"
                type="text"
                value={admin.winnerNik}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ winnerNik: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
              />
            </div>
            <div>
              <label htmlFor="admin-winner-address" className="block text-xs font-semibold mb-1">
                Alamat Calon Terpilih
              </label>
              <input
                id="admin-winner-address"
                type="text"
                value={admin.winnerAddress}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ winnerAddress: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-copies-count" className="block text-xs font-semibold mb-1">
                Jumlah Rangkap Berita Acara
              </label>
              <input
                id="admin-copies-count"
                type="text"
                value={admin.copiesCount}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ copiesCount: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-sign-date" className="block text-xs font-semibold mb-1">
                Tanggal Tanda Tangan (Semarang)
              </label>
              <input
                id="admin-sign-date"
                type="text"
                value={admin.signDate}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ signDate: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-rw-chair" className="block text-xs font-semibold mb-1">
                Nama Ketua RW 04 (Mengetahui)
              </label>
              <input
                id="admin-rw-chair"
                type="text"
                value={admin.rwChairName}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ rwChairName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-lurah-name" className="block text-xs font-semibold mb-1">
                Nama Lurah Gunungpati (Mengetahui)
              </label>
              <input
                id="admin-lurah-name"
                type="text"
                value={admin.lurahName}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ lurahName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-lurah-nip" className="block text-xs font-semibold mb-1">
                NIP Lurah Gunungpati
              </label>
              <input
                id="admin-lurah-nip"
                type="text"
                value={admin.lurahNip}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ lurahNip: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
              />
            </div>
          </div>
        </div>

        {/* Saksi Eksternal / Utusan RW 04 */}
        <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-sm font-bold">Saksi Eksternal / Netral (Utusan Pengurus RW 04 Ngabean — Halaman 2)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-rw-name" className="block text-xs font-semibold mb-1">
                Nama Utusan Pengurus RW 04
              </label>
              <input
                id="admin-rw-name"
                type="text"
                value={admin.rwRepresentativeName}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ rwRepresentativeName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
            <div>
              <label htmlFor="admin-rw-role" className="block text-xs font-semibold mb-1">
                Jabatan di Pengurus RW 04
              </label>
              <input
                id="admin-rw-role"
                type="text"
                value={admin.rwRepresentativeRole}
                placeholder=""
                onChange={(e) => onUpdateAdmin({ rwRepresentativeRole: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg form-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={admin.rwChecks.boxSealedBeforeOpen}
                onChange={(e) =>
                  onUpdateAdmin({
                    rwChecks: { ...admin.rwChecks, boxSealedBeforeOpen: e.target.checked },
                  })
                }
              />
              <span>Kotak suara dalam keadaan tersegel utuh sebelum dibuka</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={admin.rwChecks.ballotsStampedAndSigned}
                onChange={(e) =>
                  onUpdateAdmin({
                    rwChecks: { ...admin.rwChecks, ballotsStampedAndSigned: e.target.checked },
                  })
                }
              />
              <span>Surat suara sah memiliki stempel panitia &amp; paraf asli Ketua</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={admin.rwChecks.openAndTransparentCount}
                onChange={(e) =>
                  onUpdateAdmin({
                    rwChecks: { ...admin.rwChecks, openAndTransparentCount: e.target.checked },
                  })
                }
              />
              <span>Penghitungan suara dilakukan terbuka dan disaksikan warga</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={admin.rwChecks.reconciliationMatched}
                onChange={(e) =>
                  onUpdateAdmin({
                    rwChecks: { ...admin.rwChecks, reconciliationMatched: e.target.checked },
                  })
                }
              />
              <span>Jumlah surat suara sesuai daftar pemilih hadir</span>
            </label>
          </div>

          <div>
            <label htmlFor="admin-rw-note" className="block text-xs font-semibold mb-1">
              Catatan / Keberatan Saksi Eksternal RW 04
            </label>
            <textarea
              id="admin-rw-note"
              rows={2}
              value={admin.rwObjectionNote}
              placeholder=""
              onChange={(e) => onUpdateAdmin({ rwObjectionNote: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
        </div>
      </section>

      {/* 4. Penyegelan & Arsip (Pasal 6: Sampul A - E) */}
      <section className="surface-card rounded-xl p-4 space-y-3">
        <div className="border-b pb-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="text-base font-bold">Penyegelan &amp; Pengarsipan Berkas (Pasal 6 · Sampul A–E)</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Tercetak otomatis pada Berita Acara Penyegelan Halaman 3.
          </p>
        </div>

        <div className="space-y-2.5">
          {ENVELOPE_DEFINITIONS.map((def) => {
            const rec = admin.envelopes[def.code];
            return (
              <div
                key={def.code}
                className="surface-sub rounded-xl p-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <div className="md:col-span-4">
                  <div className="text-xs font-extrabold">{def.code}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {def.label}
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label htmlFor={`env-count-${def.code}`} className="block text-xs font-semibold mb-1">
                    Jumlah Lembar
                  </label>
                  <input
                    id={`env-count-${def.code}`}
                    type="number"
                    min="0"
                    value={rec.count}
                    placeholder=""
                    onChange={(e) => onUpdateEnvelope(def.code, { count: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm rounded-lg form-field mono-num"
                  />
                </div>
                <div className="md:col-span-3">
                  <label htmlFor={`env-status-${def.code}`} className="block text-xs font-semibold mb-1">
                    Status Segel
                  </label>
                  <select
                    id={`env-status-${def.code}`}
                    value={rec.sealStatus}
                    onChange={(e) =>
                      onUpdateEnvelope(def.code, {
                        sealStatus: e.target.value as EnvelopeRecord['sealStatus'],
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm rounded-lg form-field"
                  >
                    <option value="">— Pilih —</option>
                    <option value="tersegel">Tersegel Rapi &amp; Diparaf</option>
                    <option value="belum_tersegel">Belum Tersegel</option>
                    <option value="tidak_ada">Nihil / Tidak Ada Isi</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label htmlFor={`env-note-${def.code}`} className="block text-xs font-semibold mb-1">
                    Keterangan
                  </label>
                  <input
                    id="env-note-${def.code}"
                    type="text"
                    value={rec.note}
                    placeholder=""
                    onChange={(e) => onUpdateEnvelope(def.code, { note: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm rounded-lg form-field"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. CRUD Daftar Referensi Warga & Impor Massal CSV/TSV */}
      <section className="surface-card rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-base font-bold">Daftar Referensi Warga (Autocomplete &amp; Cek Syarat Pasal 4)</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Digunakan untuk saran ketik cepat nama calon dan peringatan otomatis status TMS Pasal 4.
            </p>
          </div>
          <span className="text-xs mono-num" style={{ color: 'var(--text-muted)' }}>
            {state.votersRef.length} warga
          </span>
        </div>

        <form onSubmit={handleAddVoterSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
          <div>
            <label htmlFor="ref-name" className="block text-xs font-semibold mb-1">
              Nama Warga
            </label>
            <input
              id="ref-name"
              type="text"
              value={voterName}
              placeholder=""
              onChange={(e) => setVoterName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="ref-addr" className="block text-xs font-semibold mb-1">
              Alamat / No. Rumah
            </label>
            <input
              id="ref-addr"
              type="text"
              value={voterAddress}
              placeholder=""
              onChange={(e) => setVoterAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
          </div>
          <div>
            <label htmlFor="ref-status" className="block text-xs font-semibold mb-1">
              Status Pasal 4
            </label>
            <select
              id="ref-status"
              value={voterStatus}
              onChange={(e) => setVoterStatus(e.target.value as VoterEligibilityStatus)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            >
              <option value="">— Pilih —</option>
              <option value="eligible">Memenuhi Syarat (Sah)</option>
              <option value="tms_non_rt04">TMS — Bukan KK/KTP &amp; Domisili RT 04</option>
              <option value="tms_contract">TMS — Warga Kontrak / Luar Domisili</option>
              <option value="tms_official_rw_lkk">TMS — Pengurus Inti RW 04 / Kel / LKK</option>
              <option value="tms_two_periods">TMS — Sudah Menjabat &gt;= 2 Periode</option>
            </select>
          </div>
          <div>
            <label htmlFor="ref-periods" className="block text-xs font-semibold mb-1">
              Total Periode RT
            </label>
            <input
              id="ref-periods"
              type="number"
              min="0"
              value={voterPeriods}
              placeholder=""
              onChange={(e) => setVoterPeriods(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
            />
          </div>
          <div>
            <label htmlFor="ref-consecutive" className="block text-xs font-semibold mb-1">
              Berturut-turut
            </label>
            <input
              id="ref-consecutive"
              type="number"
              min="0"
              value={voterConsecutive}
              placeholder=""
              onChange={(e) => setVoterConsecutive(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num"
            />
          </div>
          <button
            type="submit"
            disabled={!voterName.trim()}
            className="px-4 py-2 text-xs font-bold rounded-lg cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
          >
            + Tambah Referensi
          </button>
        </form>

        <div className="surface-sub rounded-xl p-3 space-y-2">
          <label htmlFor="bulk-voters-import" className="block text-xs font-semibold">
            Impor Massal CSV / TSV (Format baris: Nama, Alamat, Status, Total Periode, Berturut-turut, Catatan)
          </label>
          <textarea
            id="bulk-voters-import"
            rows={3}
            value={bulkImportText}
            placeholder=""
            onChange={(e) => setBulkImportText(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg form-field font-mono"
          />
          <button
            type="button"
            onClick={handleBulkImport}
            disabled={!bulkImportText.trim()}
            className="px-3.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
          >
            Impor Baris Warga
          </button>
        </div>

        {state.votersRef.length > 0 && (
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-xs uppercase sticky top-0" style={{ backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-muted)' }}>
                  <th className="py-2 px-3">Nama</th>
                  <th className="py-2 px-3">Alamat</th>
                  <th className="py-2 px-3">Status Pasal 4</th>
                  <th className="py-2 px-3">Periode (Total / Berturut)</th>
                  <th className="py-2 px-3 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody>
                {state.votersRef.map((v) => (
                  <tr key={v.id} className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    <td className="py-2 px-3 font-semibold">{v.name}</td>
                    <td className="py-2 px-3">{v.address || '—'}</td>
                    <td className="py-2 px-3 text-xs">
                      <span
                        style={{
                          color:
                            v.status && v.status !== 'eligible'
                              ? 'var(--accent-amber-bright)'
                              : 'var(--text-secondary)',
                        }}
                      >
                        {STATUS_LABELS[v.status] || '—'}
                      </span>
                    </td>
                    <td className="py-2 px-3 mono-num text-xs">
                      {v.periodsServed || '0'} / {v.consecutivePeriods || '0'}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteVoterRef(v.id)}
                        aria-label={`Hapus referensi ${v.name}`}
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
        )}
      </section>

      <ConfirmModal
        isOpen={confirmClearAdminOpen}
        title="Kosongkan Form Admin?"
        message="Seluruh kolom data administrasi, jadwal, angka DPT/kotak, susunan panitia, saksi, dan status sampul akan dikosongkan. Suara sah/tidak sah dan log pembacaan tetap tersimpan aman."
        confirmLabel="Kosongkan Form Admin"
        isDanger={false}
        onCancel={() => setConfirmClearAdminOpen(false)}
        onConfirm={onClearAdminOnly}
      />

      <ConfirmModal
        isOpen={confirmResetAllOpen}
        title="Reset Semua Data Pemilihan?"
        message="Tindakan ini akan menghapus seluruh perolehan suara, log surat suara, arsip putaran, daftar hadir, referensi warga, serta data administrasi hingga kembali kosong."
        confirmLabel="Ya, Reset Semua Data"
        isDanger
        onCancel={() => setConfirmResetAllOpen(false)}
        onConfirm={onResetAllData}
      />
    </div>
  );
};
