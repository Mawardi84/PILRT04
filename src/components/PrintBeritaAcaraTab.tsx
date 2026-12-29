import React, { useState } from 'react';
import {
  ENVELOPE_DEFINITIONS,
  INVALID_CATEGORIES,
  OFFICIAL_HEADER_LINES,
} from '../constants/electionRules';
import type { ElectionState } from '../types/election';
import { computeTallySummary, type TallySummary } from '../utils/tally';
import { PrintIcon } from './Icons';

interface PrintBeritaAcaraTabProps {
  state: ElectionState;
  summary: TallySummary;
}

const DOTS = '........................................';
const SHORT_DOTS = '....................';

function valOrDots(val: string | number | null | undefined, short = false): string {
  if (val === null || val === undefined) return short ? SHORT_DOTS : DOTS;
  const str = String(val).trim();
  return str === '' ? (short ? SHORT_DOTS : DOTS) : str;
}

const OfficialKopSurat: React.FC<{ secretariatAddress?: string }> = ({
  secretariatAddress,
}) => (
  <div className="print-kop-surat">
    <h1 style={{ fontSize: '13pt', fontWeight: 'bold', letterSpacing: '0.4px' }}>
      {OFFICIAL_HEADER_LINES[0]}
    </h1>
    <h2 style={{ fontSize: '12pt', fontWeight: 'bold' }}>
      {OFFICIAL_HEADER_LINES[1]}
    </h2>
    <p style={{ fontSize: '12pt', fontWeight: 'bold' }}>
      {OFFICIAL_HEADER_LINES[2]}
    </p>
    <p style={{ fontSize: '10pt', fontWeight: 'normal', marginTop: '2px' }}>
      Alamat Sekretariat: {valOrDots(secretariatAddress)}
    </p>
  </div>
);

export const PrintBeritaAcaraTab: React.FC<PrintBeritaAcaraTabProps> = ({
  state,
  summary,
}) => {
  const [selectedPrintPage, setSelectedPrintPage] = useState<'all' | 1 | 2 | 3 | 4 | 5>('all');
  const [paperSize, setPaperSize] = useState<'F4' | 'A4'>('F4');

  const handlePrint = (page: 'all' | 1 | 2 | 3 | 4 | 5) => {
    setSelectedPrintPage(page);
    window.setTimeout(() => {
      window.print();
    }, 60);
  };

  const pageClass = (pageNum: 1 | 2 | 3 | 4 | 5) =>
    `print-sheet ${paperSize === 'F4' ? 'paper-f4' : 'paper-a4'} ${
      selectedPrintPage !== 'all' && selectedPrintPage !== pageNum
        ? 'print-sheet-hidden'
        : ''
    }`;

  const { admin, tieResolution } = state;
  const { reconciliation, candidates } = summary;
  const hasMultiRound = state.archivedRounds.length > 0 || state.currentRound > 1;

  const renderEstablishmentNarrative = () => {
    if (!tieResolution.isLocked || !tieResolution.winnerName) {
      return `Berdasarkan hasil rapat terbuka penghitungan suara, ditetapkan sebagai Ketua RT 04 RW 04 Ngabean terpilih adalah Sdr./Sdri. ${DOTS} dengan perolehan ${SHORT_DOTS} suara sah.`;
    }

    if (tieResolution.mode === 'transferred_to_second') {
      return `Berdasarkan hasil penghitungan suara Putaran ${state.currentRound}, perolehan suara terbanyak pertama diperoleh Sdr./Sdri. ${valOrDots(candidates[0]?.name)} (${candidates[0]?.votes ?? 0} suara). Oleh karena yang bersangkutan berhalangan tetap / mengundurkan diri (${valOrDots(tieResolution.transferredReason)}), maka sesuai ketentuan Pasal 7 Tata Tertib Pemilihan, penetapan Ketua RT 04 RW 04 Ngabean dialihkan kepada peringkat kedua, yaitu Sdr./Sdri. ${tieResolution.winnerName}.`;
    }

    if (tieResolution.mode === 'musyawarah_mufakat') {
      return `Berdasarkan hasil penghitungan suara Putaran ${state.currentRound} yang menghasilkan suara seri tertinggi, forum rapat terbuka bersama panitia, saksi, dan para calon seri telah menempuh Musyawarah Mufakat (Pasal 7) pada pukul ${valOrDots(tieResolution.decidedAtText, true)} WIB dengan catatan: "${valOrDots(tieResolution.consensusNote)}", dan bersepakat menetapkan Sdr./Sdri. ${tieResolution.winnerName} sebagai Ketua RT 04 RW 04 Ngabean terpilih.`;
    }

    if (hasMultiRound) {
      return `Pemilihan Ketua RT 04 RW 04 Ngabean dilaksanakan dalam ${state.currentRound} putaran (Putaran 1 s.d. Putaran ${state.currentRound} pemilihan ulang calon seri). Berdasarkan hasil akhir Putaran ${state.currentRound}, ditetapkan sebagai Ketua RT 04 RW 04 Ngabean terpilih adalah Sdr./Sdri. ${tieResolution.winnerName}.`;
    }

    return `Berdasarkan hasil rapat terbuka penghitungan suara Putaran ${state.currentRound}, ditetapkan sebagai Ketua RT 04 RW 04 Ngabean terpilih adalah Sdr./Sdri. ${tieResolution.winnerName} dengan perolehan ${candidates.find((c) => c.name === tieResolution.winnerName)?.votes ?? SHORT_DOTS} suara sah.`;
  };

  const sealStatusText = (status: string) => {
    if (status === 'tersegel') return 'Tersegel Rapi & Diparaf';
    if (status === 'belum_tersegel') return 'Belum Tersegel';
    if (status === 'tidak_ada') return 'Nihil / Tidak Ada Isi';
    return DOTS;
  };

  return (
    <div className="space-y-4">
      {/* Toolbar (hidden during actual printing) */}
      <div className="no-print surface-card rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">
            Pratinjau &amp; Cetak Berita Acara Resmi (5 Halaman {paperSize})
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Ukuran kertas aktif: {paperSize === 'F4' ? 'F4 / Folio (215 × 330 mm)' : 'A4 (210 × 297 mm)'}. Saat dicetak, tema layar otomatis dinetralkan menjadi putih-hitam murni berfont Times New Roman standar Tata Naskah Dinas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg surface-sub" role="group" aria-label="Pilih ukuran kertas cetak">
            <button
              type="button"
              onClick={() => setPaperSize('F4')}
              className="px-2.5 py-1.5 text-xs font-bold rounded-md cursor-pointer"
              style={
                paperSize === 'F4'
                  ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              F4 (215×330)
            </button>
            <button
              type="button"
              onClick={() => setPaperSize('A4')}
              className="px-2.5 py-1.5 text-xs font-bold rounded-md cursor-pointer"
              style={
                paperSize === 'A4'
                  ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              A4 (210×297)
            </button>
          </div>
          <button
            type="button"
            onClick={() => handlePrint('all')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold rounded-lg cursor-pointer"
            style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
          >
            <PrintIcon className="w-4 h-4" />
            <span>Cetak Semua (5 Halaman)</span>
          </button>
          {([1, 2, 3, 4, 5] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handlePrint(p)}
              className="px-3 py-2 text-xs font-semibold rounded-lg surface-sub hover:opacity-85 cursor-pointer"
            >
              Hal {p}
            </button>
          ))}
        </div>
      </div>

      {/* 5 F4/A4 Sheets */}
      <div className="print-preview-wrapper rounded-xl">
        {/* HALAMAN 1 */}
        <article
          className={pageClass(1)}
          aria-label="Halaman 1 Berita Acara Penetapan"
          style={{ fontSize: '9.5pt', lineHeight: 1.26, paddingTop: '14mm', paddingBottom: '14mm' }}
        >
          <OfficialKopSurat secretariatAddress={admin.secretariatAddress} />
          <div style={{ textAlign: 'center', marginBottom: '6px' }}>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline', fontSize: '11.5pt' }}>
              BERITA ACARA
            </div>
            <div style={{ fontWeight: 'bold', fontSize: '10.5pt' }}>
              PEMILIHAN KETUA RT 04 / RW 04 KELURAHAN GUNUNGPATI
            </div>
            <div style={{ fontWeight: 'bold', fontSize: '10pt' }}>
              MASA BAKTI {valOrDots(admin.termPeriod, true)}
            </div>
            <div>Nomor: {valOrDots(admin.letterNumber)}</div>
          </div>

          <p style={{ textAlign: 'justify', marginBottom: '5px' }}>
            Pada hari ini, {valOrDots(admin.electionDate)}, bertempat di {valOrDots(admin.location)}, RT 04 / RW 04 Ngabean, Kelurahan Gunungpati, Kecamatan Gunungpati, Kota Semarang, telah dilaksanakan rapat warga dan pemungutan suara secara terbuka untuk memilih Ketua RT 04 / RW 04 Masa Bakti {valOrDots(admin.termPeriod, true)}, dengan berpedoman pada Peraturan Wali Kota Semarang Nomor 1 Tahun 2025 tentang Pedoman Pembentukan Lembaga Kemasyarakatan Kelurahan sebagaimana telah diubah dengan Peraturan Wali Kota Semarang Nomor 9 Tahun 2025.
          </p>

          <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>
            I. Kehadiran Pemilih dan Penggunaan Surat Suara
          </div>
          <ol style={{ margin: '0 0 5px 18px', padding: 0, listStyleType: 'decimal' }}>
            <li>
              Jumlah Daftar Pemilih Tetap (DPT) / Kepala Keluarga (KK) terdaftar:{' '}
              {valOrDots(admin.dptTotal, true)} pemilih
            </li>
            <li>
              Jumlah pemilih yang hadir dan menggunakan hak pilih:{' '}
              {valOrDots(admin.dptPresent, true)} pemilih
            </li>
            <li>
              Jumlah pemilih yang tidak hadir:{' '}
              {reconciliation.dptTotal !== null && reconciliation.dptPresent !== null
                ? Math.max(0, reconciliation.dptTotal - reconciliation.dptPresent)
                : SHORT_DOTS}{' '}
              pemilih
            </li>
            <li>
              Jumlah surat suara diterima / disediakan:{' '}
              {valOrDots(admin.printedBallots, true)} lembar
            </li>
            <li>
              Jumlah surat suara terpakai (dihitung):{' '}
              {admin.usedBallots.trim()
                ? admin.usedBallots.trim()
                : reconciliation.totalEntered > 0
                  ? reconciliation.totalEntered
                  : SHORT_DOTS}{' '}
              lembar
            </li>
            <li>
              Jumlah surat suara tidak terpakai / rusak dikembalikan:{' '}
              {admin.remainingBallots.trim() || admin.damagedBallots.trim()
                ? `${valOrDots(admin.remainingBallots, true)} tidak terpakai / ${valOrDots(admin.damagedBallots, true)} rusak`
                : SHORT_DOTS}{' '}
              lembar
            </li>
          </ol>

          <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>
            II. Hasil Penghitungan Suara
          </div>
          <p style={{ textAlign: 'justify', marginBottom: '4px' }}>
            Penghitungan suara dilaksanakan secara terbuka di hadapan warga dan saksi mulai pukul{' '}
            {valOrDots(admin.startTime, true)} WIB sampai dengan pukul{' '}
            {valOrDots(admin.endTime, true)} WIB, dengan rincian sebagai berikut:
          </p>

          <table className="print-table print-table-compact" style={{ marginTop: '3px', marginBottom: '4px' }}>
            <thead>
              <tr>
                <th style={{ width: '12%', padding: '3px 6px' }}>No. Urut</th>
                <th style={{ padding: '3px 6px' }}>Nama Calon Ketua RT</th>
                <th style={{ width: '22%', padding: '3px 6px' }}>Perolehan Suara</th>
                <th style={{ width: '22%', padding: '3px 6px' }}>Persentase Suara Sah</th>
              </tr>
            </thead>
            <tbody>
              {candidates.length === 0 ? (
                [1, 2, 3].map((n) => (
                  <tr key={n}>
                    <td style={{ padding: '3px 6px' }}>{n}</td>
                    <td style={{ padding: '3px 6px' }}>{DOTS}</td>
                    <td style={{ padding: '3px 6px' }}>{SHORT_DOTS} suara</td>
                    <td style={{ padding: '3px 6px' }}>{SHORT_DOTS} %</td>
                  </tr>
                ))
              ) : (
                candidates.map((c, idx) => (
                  <tr key={c.name}>
                    <td style={{ padding: '3px 6px' }}>{idx + 1}</td>
                    <td style={{ padding: '3px 6px' }}>{c.name}</td>
                    <td style={{ padding: '3px 6px' }}>{c.votes} suara</td>
                    <td style={{ padding: '3px 6px' }}>{c.percentage} %</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <ul style={{ margin: '0 0 5px 18px', padding: 0, listStyleType: 'disc' }}>
            <li>Jumlah Suara Sah: {reconciliation.totalValid} suara</li>
            <li>Jumlah Suara Tidak Sah: {reconciliation.totalInvalid} suara</li>
            <li>Total Surat Suara Terhitung (Sah + Tidak Sah): {reconciliation.totalEntered} suara</li>
          </ul>

          {hasMultiRound && (
            <div style={{ marginBottom: '4px', fontSize: '9pt' }}>
              <div style={{ fontWeight: 'bold' }}>Riwayat Putaran Sebelumnya:</div>
              {state.archivedRounds.map((arch) => {
                const archSummary = computeTallySummary(
                  arch.ballots,
                  arch.previousRanks,
                  admin.dptTotal,
                  admin.dptPresent,
                  admin.physicalBallotsInBox
                );
                return (
                  <div key={arch.round}>
                    Putaran {arch.round}: Sah {arch.totalValid}, Tidak Sah {arch.totalInvalid}.{' '}
                    {arch.tieResolutionNote || ''}{' '}
                    ({archSummary.candidates.map((c) => `${c.name}: ${c.votes}`).join('; ')})
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>
            III. Penetapan Calon Terpilih
          </div>
          <p style={{ textAlign: 'justify', marginBottom: '3px' }}>
            {tieResolution.isLocked &&
            (tieResolution.mode === 'transferred_to_second' ||
              tieResolution.mode === 'musyawarah_mufakat')
              ? renderEstablishmentNarrative()
              : `Berdasarkan hasil penghitungan suara sebagaimana tercantum di atas, calon yang memperoleh suara terbanyak dan dinyatakan terpilih sebagai Ketua RT 04 / RW 04 Kelurahan Gunungpati Kecamatan Gunungpati Kota Semarang Masa Bakti ${valOrDots(admin.termPeriod, true)} adalah:`}
          </p>

          {(() => {
            const electedName =
              tieResolution.isLocked && tieResolution.winnerName
                ? tieResolution.winnerName
                : '';
            const electedStat = electedName
              ? candidates.find((c) => c.name === electedName)
              : undefined;
            const matchedVoter = electedName
              ? state.votersRef.find(
                  (v) => v.name.trim().toLowerCase() === electedName.trim().toLowerCase()
                )
              : undefined;
            const resolvedAddress =
              admin.winnerAddress.trim() || matchedVoter?.address?.trim() || '';

            return (
              <ul style={{ margin: '0 0 4px 18px', padding: 0, listStyleType: 'disc' }}>
                <li>Nama Lengkap: {valOrDots(electedName)}</li>
                <li>NIK: {valOrDots(admin.winnerNik)}</li>
                <li>Alamat: {valOrDots(resolvedAddress)}</li>
                <li>
                  Perolehan Suara:{' '}
                  {electedStat ? electedStat.votes : SHORT_DOTS} suara (
                  {electedStat ? electedStat.percentage : SHORT_DOTS} % dari suara sah)
                </li>
              </ul>
            );
          })()}

          <p style={{ textAlign: 'justify', marginBottom: '5px' }}>
            Berita acara ini dibuat dengan sebenar-benarnya dalam rangkap{' '}
            {valOrDots(admin.copiesCount, true)} untuk disampaikan kepada Ketua RW 04 dan Lurah Gunungpati sebagai bahan penerbitan Keputusan Penetapan Pengurus RT.
          </p>

          <div style={{ textAlign: 'right', marginBottom: '2px' }}>
            Semarang, {valOrDots(admin.signDate, true)}
          </div>
          <div style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: '2px' }}>
            Panitia Pemilihan Ketua RT 04 / RW 04
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '4px' }}>
            <tbody>
              <tr>
                <td style={{ width: '50%', textAlign: 'center', verticalAlign: 'top' }}>
                  <div>Ketua Panitia</div>
                  <div style={{ height: '30px' }} />
                  <div style={{ fontWeight: 'bold' }}>( {valOrDots(admin.chairName, true)} )</div>
                </td>
                <td style={{ width: '50%', textAlign: 'center', verticalAlign: 'top' }}>
                  <div>Sekretaris Panitia</div>
                  <div style={{ height: '30px' }} />
                  <div style={{ fontWeight: 'bold' }}>( {valOrDots(admin.secretaryName, true)} )</div>
                </td>
              </tr>
            </tbody>
          </table>

          <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>
            Saksi
          </div>
          <ol style={{ margin: '0 0 5px 18px', padding: 0, listStyleType: 'decimal' }}>
            <li>
              Saksi 1 : {valOrDots(admin.witness1Name)} ( {SHORT_DOTS} )
            </li>
            <li>
              Saksi 2 : {valOrDots(admin.witness2Name)} ( {SHORT_DOTS} )
            </li>
            <li>
              Saksi 3 : {valOrDots(admin.witness3Name)} ( {SHORT_DOTS} )
            </li>
          </ol>

          <div style={{ textAlign: 'center', fontWeight: 'bold', marginBottom: '2px' }}>
            Mengetahui,
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ width: '50%', textAlign: 'center', verticalAlign: 'top' }}>
                  <div>Ketua RW 04 Kelurahan Gunungpati</div>
                  <div style={{ height: '30px' }} />
                  <div style={{ fontWeight: 'bold' }}>( {valOrDots(admin.rwChairName, true)} )</div>
                </td>
                <td style={{ width: '50%', textAlign: 'center', verticalAlign: 'top' }}>
                  <div>Lurah Gunungpati</div>
                  <div style={{ height: '30px' }} />
                  <div style={{ fontWeight: 'bold' }}>( {valOrDots(admin.lurahName, true)} )</div>
                  <div>NIP. {valOrDots(admin.lurahNip, true)}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </article>

        {/* HALAMAN 2 */}
        <article className={pageClass(2)} aria-label="Halaman 2 Berita Acara Saksi Eksternal RW 04">
          <OfficialKopSurat secretariatAddress={admin.secretariatAddress} />
          <div style={{ textAlign: 'center', marginBottom: '12px' }}>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline', fontSize: '12pt' }}>
              BERITA ACARA PEMANTAUAN SAKSI EKSTERNAL / NETRAL (UTUSAN PENGURUS RW 04 NGABEAN)
            </div>
            <div>Lampiran Berita Acara Nomor: {valOrDots(admin.letterNumber)}</div>
          </div>

          <p style={{ textAlign: 'justify', marginBottom: '10px' }}>
            Yang bertanda tangan di bawah ini, utusan Pengurus RW 04 Ngabean selaku Saksi Eksternal / Netral dalam Pemilihan Ketua RT 04 RW 04 Ngabean pada tanggal {valOrDots(admin.electionDate)} di {valOrDots(admin.location)}:
          </p>

          <table className="print-table">
            <tbody>
              <tr>
                <td style={{ width: '35%' }}>Nama Lengkap</td>
                <td>{valOrDots(admin.rwRepresentativeName)}</td>
              </tr>
              <tr>
                <td>Jabatan di Pengurus RW 04</td>
                <td>{valOrDots(admin.rwRepresentativeRole)}</td>
              </tr>
            </tbody>
          </table>

          <div style={{ fontWeight: 'bold', marginTop: '12px', marginBottom: '6px' }}>
            Daftar Periksa (Checklist) Pemantauan Netralitas &amp; Prosedur:
          </div>
          <table className="print-table">
            <thead>
              <tr>
                <th style={{ width: '8%' }}>No</th>
                <th>Aspek Pemantauan</th>
                <th style={{ width: '20%' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1</td>
                <td>Kotak suara dalam keadaan tersegel utuh sebelum dibuka</td>
                <td>{admin.rwChecks.boxSealedBeforeOpen ? '[✓] Sesuai' : '[  ] ............'}</td>
              </tr>
              <tr>
                <td>2</td>
                <td>Surat suara sah memiliki stempel panitia dan paraf asli Ketua Panitia</td>
                <td>{admin.rwChecks.ballotsStampedAndSigned ? '[✓] Sesuai' : '[  ] ............'}</td>
              </tr>
              <tr>
                <td>3</td>
                <td>Penghitungan suara dilaksanakan secara terbuka dan disaksikan warga</td>
                <td>{admin.rwChecks.openAndTransparentCount ? '[✓] Sesuai' : '[  ] ............'}</td>
              </tr>
              <tr>
                <td>4</td>
                <td>Rekonsiliasi surat suara sesuai daftar pemilih hadir</td>
                <td>{admin.rwChecks.reconciliationMatched ? '[✓] Sesuai' : '[  ] ............'}</td>
              </tr>
            </tbody>
          </table>

          <div style={{ fontWeight: 'bold', marginTop: '12px', marginBottom: '4px' }}>
            Catatan / Keberatan Saksi Eksternal RW 04:
          </div>
          <div style={{ border: '1px solid #000', padding: '10px', minHeight: '90px' }}>
            {admin.rwObjectionNote.trim()
              ? admin.rwObjectionNote
              : `${DOTS}\n${DOTS}\n${DOTS}`}
          </div>

          <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ width: '45%', textAlign: 'center' }}>
              <div>Mengetahui, Ketua Panitia RT 04</div>
              <div style={{ height: '55px' }} />
              <div style={{ fontWeight: 'bold' }}>({valOrDots(admin.chairName, true)})</div>
            </div>
            <div style={{ width: '45%', textAlign: 'center' }}>
              <div>Saksi Eksternal / Utusan RW 04</div>
              <div style={{ height: '55px' }} />
              <div style={{ fontWeight: 'bold' }}>({valOrDots(admin.rwRepresentativeName, true)})</div>
            </div>
          </div>
        </article>

        {/* HALAMAN 3 */}
        <article className={pageClass(3)} aria-label="Halaman 3 Berita Acara Penyegelan">
          <OfficialKopSurat secretariatAddress={admin.secretariatAddress} />
          <div style={{ textAlign: 'center', marginBottom: '12px' }}>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline', fontSize: '12pt' }}>
              BERITA ACARA PENYEGELAN &amp; PENGARSIPAN SURAT SUARA (PASAL 6)
            </div>
            <div>Lampiran Berita Acara Nomor: {valOrDots(admin.letterNumber)}</div>
          </div>

          <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
            A. Kontrol Jumlah Surat Suara
          </div>
          <table className="print-table">
            <tbody>
              <tr>
                <td style={{ width: '55%' }}>1. Jumlah Surat Suara Dicetak / Diterima Panitia</td>
                <td>{valOrDots(admin.printedBallots, true)} lembar</td>
              </tr>
              <tr>
                <td>2. Jumlah Surat Suara Terpakai dalam Penghitungan</td>
                <td>{valOrDots(admin.usedBallots, true)} lembar</td>
              </tr>
              <tr>
                <td>3. Jumlah Surat Suara Rusak / Salah Tulis Sebelum Masuk Kotak</td>
                <td>{valOrDots(admin.damagedBallots, true)} lembar</td>
              </tr>
              <tr>
                <td>4. Jumlah Surat Suara Sisa / Cadangan Tidak Terpakai</td>
                <td>{valOrDots(admin.remainingBallots, true)} lembar</td>
              </tr>
            </tbody>
          </table>

          <div style={{ fontWeight: 'bold', marginTop: '12px', marginBottom: '4px' }}>
            B. Daftar Sampul Penyegelan &amp; Arsip (Sampul A – Sampul E)
          </div>
          <table className="print-table">
            <thead>
              <tr>
                <th style={{ width: '16%' }}>Kode Sampul</th>
                <th>Isi Berkas / Arsip</th>
                <th style={{ width: '15%' }}>Jumlah</th>
                <th style={{ width: '24%' }}>Status Segel</th>
                <th style={{ width: '20%' }}>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {ENVELOPE_DEFINITIONS.map((def) => {
                const rec = admin.envelopes[def.code];
                return (
                  <tr key={def.code}>
                    <td style={{ fontWeight: 'bold' }}>{def.code}</td>
                    <td>{def.label}</td>
                    <td>{valOrDots(rec.count, true)}</td>
                    <td>{sealStatusText(rec.sealStatus)}</td>
                    <td>{valOrDots(rec.note, true)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div style={{ marginTop: '28px', display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ width: '32%', textAlign: 'center' }}>
              <div>Ketua Panitia</div>
              <div style={{ height: '50px' }} />
              <div>({valOrDots(admin.chairName, true)})</div>
            </div>
            <div style={{ width: '32%', textAlign: 'center' }}>
              <div>Anggota Panitia 1</div>
              <div style={{ height: '50px' }} />
              <div>({valOrDots(admin.member1Name, true)})</div>
            </div>
            <div style={{ width: '32%', textAlign: 'center' }}>
              <div>Saksi 3</div>
              <div style={{ height: '50px' }} />
              <div>({valOrDots(admin.witness3Name, true)})</div>
            </div>
          </div>
        </article>

        {/* HALAMAN 4 */}
        <article className={pageClass(4)} aria-label="Halaman 4 Lembar Kerja Plano Tally Sheet">
          <OfficialKopSurat secretariatAddress={admin.secretariatAddress} />
          <div style={{ textAlign: 'center', marginBottom: '12px' }}>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline', fontSize: '12pt' }}>
              LEMBAR KERJA PENGHITUNGAN SUARA / PLANO (TALLY SHEET)
            </div>
            <div>Putaran {state.currentRound} · Tanggal: {valOrDots(admin.electionDate, true)}</div>
          </div>

          <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
            A. Rekapitulasi Perolehan Suara Sah per Calon
          </div>
          <table className="print-table">
            <thead>
              <tr>
                <th style={{ width: '8%' }}>No</th>
                <th>Nama Calon</th>
                <th style={{ width: '30%' }}>Turus / Ikatan 5</th>
                <th style={{ width: '16%' }}>Total Suara</th>
                <th style={{ width: '14%' }}>Persen</th>
              </tr>
            </thead>
            <tbody>
              {candidates.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{DOTS}</td>
                    <td>{SHORT_DOTS}</td>
                    <td>{SHORT_DOTS}</td>
                    <td>{SHORT_DOTS}</td>
                  </tr>
                ))
              ) : (
                candidates.map((c, idx) => {
                  const full = Math.floor(c.votes / 5);
                  const rem = c.votes % 5;
                  const tallyText = `${'||||/ '.repeat(full)}${'|'.repeat(rem)}`.trim();
                  return (
                    <tr key={c.name}>
                      <td>{idx + 1}</td>
                      <td>{c.name}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '9.5pt' }}>{tallyText}</td>
                      <td>{c.votes}</td>
                      <td>{c.percentage}%</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          <div style={{ fontWeight: 'bold', marginTop: '10px', marginBottom: '4px' }}>
            B. Rincian Suara Tidak Sah (Pasal 5)
          </div>
          <table className="print-table">
            <thead>
              <tr>
                <th style={{ width: '16%' }}>Pasal</th>
                <th>Kategori Suara Tidak Sah</th>
                <th style={{ width: '16%' }}>Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {INVALID_CATEGORIES.map((cat) => (
                <tr key={cat.id}>
                  <td>{cat.code}</td>
                  <td>{cat.label}</td>
                  <td>{summary.invalidBreakdown[cat.id] ?? 0}</td>
                </tr>
              ))}
              <tr>
                <td colSpan={2} style={{ fontWeight: 'bold' }}>
                  Total Suara Tidak Sah
                </td>
                <td style={{ fontWeight: 'bold' }}>{reconciliation.totalInvalid}</td>
              </tr>
            </tbody>
          </table>

          <div style={{ fontWeight: 'bold', marginTop: '10px', marginBottom: '4px' }}>
            C. Catatan Kesepakatan Forum Saksi:
          </div>
          <div style={{ border: '1px solid #000', padding: '8px', minHeight: '70px' }}>
            {state.witnessConsensusNotes.trim()
              ? state.witnessConsensusNotes
              : `${DOTS}\n${DOTS}`}
          </div>
        </article>

        {/* HALAMAN 5 */}
        <article className={pageClass(5)} aria-label="Halaman 5 Daftar Hadir Rapat Terbuka">
          <OfficialKopSurat secretariatAddress={admin.secretariatAddress} />
          <div style={{ textAlign: 'center', marginBottom: '12px' }}>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline', fontSize: '12pt' }}>
              DAFTAR HADIR RAPAT TERBUKA PENGHITUNGAN SUARA
            </div>
            <div>
              Hari/Tanggal: {valOrDots(admin.electionDate, true)} · Tempat: {valOrDots(admin.location, true)}
            </div>
          </div>

          <table className="print-table">
            <thead>
              <tr>
                <th style={{ width: '7%' }}>No</th>
                <th style={{ width: '28%' }}>Nama Lengkap</th>
                <th style={{ width: '20%' }}>Unsur / Jabatan</th>
                <th style={{ width: '18%' }}>Alamat</th>
                <th style={{ width: '12%' }}>Jam</th>
                <th style={{ width: '15%' }}>Tanda Tangan</th>
              </tr>
            </thead>
            <tbody>
              {state.attendance.length > 0
                ? state.attendance.map((item, idx) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{item.name}</td>
                      <td>{valOrDots(item.role, true)}</td>
                      <td>{valOrDots(item.address, true)}</td>
                      <td>{valOrDots(item.signedAt, true)}</td>
                      <td style={{ height: '24px' }} />
                    </tr>
                  ))
                : Array.from({ length: 14 }).map((_, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td style={{ height: '24px' }} />
                      <td />
                      <td />
                      <td />
                      <td />
                    </tr>
                  ))}
            </tbody>
          </table>

          <div style={{ marginTop: '24px', textAlign: 'right' }}>
            <div style={{ display: 'inline-block', textAlign: 'center', minWidth: '210px' }}>
              <div>Ngabean, {valOrDots(admin.electionDate, true)}</div>
              <div>Ketua Panitia Pemilihan RT 04 RW 04</div>
              <div style={{ height: '50px' }} />
              <div style={{ fontWeight: 'bold' }}>({valOrDots(admin.chairName, true)})</div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
