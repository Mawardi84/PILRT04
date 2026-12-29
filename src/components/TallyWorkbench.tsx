import React, { useEffect, useMemo, useRef, useState } from 'react';
import { INVALID_CATEGORIES } from '../constants/electionRules';
import type {
  AdminFormData,
  BroadcastViewMode,
  ElectionState,
  InvalidCategoryId,
  ScoreboardLayoutMode,
} from '../types/election';
import {
  checkPasal4Eligibility,
  normalizeCandidateName,
  type TallySummary,
} from '../utils/tally';
import { CandidateAvatar } from './CandidateAvatar';
import { HeroProgressAndDuel } from './HeroProgressAndDuel';
import { MergeIcon, SparklesIcon, UndoIcon, WarningIcon } from './Icons';
import { HorseraceView } from './views/HorseraceView';
import { RecapTableView } from './views/RecapTableView';
import { ScoreboardView } from './views/ScoreboardView';
import { TallyCardsView } from './views/TallyCardsView';

interface TallyWorkbenchProps {
  state: ElectionState;
  summary: TallySummary;
  viewingRound: number;
  isArchiveReadOnly: boolean;
  isSplitMode?: boolean;
  archiveNote: string;
  canUndo: boolean;
  onReturnToActiveRound: () => void;
  onRecordValid: (name: string) => void;
  onDecrementCandidate: (name: string) => void;
  onRecordInvalid: (categoryId: InvalidCategoryId) => void;
  onUndo: () => void;
  onOpenMerge: (preselectedSource?: string) => void;
  onSelectView: (view: BroadcastViewMode) => void;
  onChangeScoreboardLayout: (layout: ScoreboardLayoutMode) => void;
  onTogglePercentages: () => void;
  onToggleMiniTallyDots: () => void;
  onUpdateAdmin: (patch: Partial<AdminFormData>) => void;
  onUploadPhoto: (candidateName: string, dataUrl: string) => void;
  onRemovePhoto: (candidateName: string) => void;
  onOpenWinnerStage?: () => void;
}

const VIEW_TABS: Array<{ id: BroadcastViewMode; label: string }> = [
  { id: 'scoreboard', label: '[1] Papan Skor' },
  { id: 'horserace', label: '[2] Horserace' },
  { id: 'tally-cards', label: '[3] Kartu Turus' },
  { id: 'recap-table', label: '[4] Tabel Rekap' },
];

export const TallyWorkbench: React.FC<TallyWorkbenchProps> = ({
  state,
  summary,
  viewingRound,
  isArchiveReadOnly,
  isSplitMode = false,
  archiveNote,
  canUndo,
  onReturnToActiveRound,
  onRecordValid,
  onDecrementCandidate,
  onRecordInvalid,
  onUndo,
  onOpenMerge,
  onSelectView,
  onChangeScoreboardLayout,
  onTogglePercentages,
  onToggleMiniTallyDots,
  onUpdateAdmin,
  onUploadPhoto,
  onRemovePhoto,
  onOpenWinnerStage,
}) => {
  const [candidateInput, setCandidateInput] = useState('');
  const [flashState, setFlashState] = useState<{
    kind: 'valid' | 'invalid';
    key: number;
  } | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    kind: 'valid' | 'invalid' | 'undo';
    title: string;
    subtitle: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const triggerFeedback = (
    kind: 'valid' | 'invalid' | 'undo',
    title: string,
    subtitle: string
  ) => {
    const now = Date.now();
    if (kind === 'valid' || kind === 'invalid') {
      setFlashState({ kind, key: now });
    }
    setToast({ id: now, kind, title, subtitle });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === now ? null : prev));
    }, 2200);
  };

  const handleRecordValidWithFeedback = (name: string) => {
    if (isArchiveReadOnly) return;
    const clean = normalizeCandidateName(name);
    if (!clean) return;
    onRecordValid(clean);
    const existing = summary.candidates.find(
      (c) => c.name.toLowerCase() === clean.toLowerCase()
    );
    const nextCount = (existing?.votes ?? 0) + 1;
    triggerFeedback('valid', `+1 ${clean}`, `Total sementara: ${nextCount} suara sah`);
  };

  const handleDecrementWithFeedback = (name: string) => {
    if (isArchiveReadOnly) return;
    const clean = normalizeCandidateName(name);
    if (!clean) return;
    const existing = summary.candidates.find(
      (c) => c.name.toLowerCase() === clean.toLowerCase()
    );
    if (!existing || existing.votes <= 0) return;
    onDecrementCandidate(clean);
    const nextCount = Math.max(0, existing.votes - 1);
    triggerFeedback('invalid', `-1 ${clean}`, `Total sementara: ${nextCount} suara sah`);
  };

  const handleRecordInvalidWithFeedback = (categoryId: InvalidCategoryId) => {
    if (isArchiveReadOnly) return;
    onRecordInvalid(categoryId);
    const cat = INVALID_CATEGORIES.find((c) => c.id === categoryId);
    triggerFeedback(
      'invalid',
      `Tidak Sah · ${cat ? cat.code : 'Pasal 5'}`,
      cat ? cat.shortLabel : 'Tercatat sebagai suara tidak sah'
    );
  };

  const handleUndoWithFeedback = () => {
    if (!canUndo || isArchiveReadOnly) return;
    onUndo();
    triggerFeedback('undo', 'Undo Berhasil', 'Pencatatan surat suara terakhir dibatalkan');
  };

  const visibleInvalidCategories = useMemo(
    () =>
      INVALID_CATEGORIES.filter((cat) => cat.minRound <= viewingRound),
    [viewingRound]
  );

  const suggestionNames = useMemo(() => {
    const names = new Set<string>();
    for (const c of summary.candidates) {
      names.add(c.name);
    }
    for (const v of state.votersRef) {
      if (v.name.trim()) names.add(v.name.trim());
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'id'));
  }, [summary.candidates, state.votersRef]);

  const pasal4Warning = useMemo(
    () =>
      checkPasal4Eligibility(
        candidateInput,
        state.votersRef,
        state.periodRuleMode
      ),
    [candidateInput, state.votersRef, state.periodRuleMode]
  );

  const isOutsideRunoffFinalists = useMemo(() => {
    if (state.currentRound < 2 || state.runoffFinalists.length === 0) {
      return false;
    }
    const clean = normalizeCandidateName(candidateInput).toLowerCase();
    if (!clean) return false;
    return !state.runoffFinalists.some(
      (f) => normalizeCandidateName(f).toLowerCase() === clean
    );
  }, [candidateInput, state.currentRound, state.runoffFinalists]);

  const handleSubmitCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (isArchiveReadOnly) return;
    const clean = normalizeCandidateName(candidateInput);
    if (!clean) return;
    handleRecordValidWithFeedback(clean);
    setCandidateInput('');
  };

  const { reconciliation } = summary;
  const reconBadgeStyle =
    reconciliation.status === 'matched'
      ? {
          backgroundColor: 'var(--accent-green-soft)',
          color: 'var(--accent-green-bright)',
        }
      : reconciliation.status === 'mismatch'
        ? {
            backgroundColor: 'var(--accent-red-soft)',
            color: 'var(--accent-red)',
          }
        : {
            backgroundColor: 'var(--bg-surface-2)',
            color: 'var(--text-muted)',
          };

  return (
    <div className="space-y-4">
      {/* Sticky Floating Reconciliation KPI Strip */}
      <div
        className="sticky top-0 z-20 rounded-xl px-4 py-3 border shadow-md backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
          borderColor:
            reconciliation.status === 'mismatch'
              ? 'var(--accent-red)'
              : reconciliation.status === 'matched'
                ? 'var(--accent-green-bright)'
                : 'var(--border-subtle)',
        }}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-center">
          <div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Suara Sah</div>
            <div className="text-xl font-bold mono-num leading-tight" style={{ color: 'var(--accent-green-bright)' }}>
              {reconciliation.totalValid}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Tidak Sah</div>
            <div className="text-xl font-bold mono-num leading-tight" style={{ color: 'var(--accent-red)' }}>
              {reconciliation.totalInvalid}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Total Terhitung</div>
            <div className="text-xl font-bold mono-num leading-tight">{reconciliation.totalEntered}</div>
          </div>
          <div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Fisik di Kotak</div>
            <div className="text-xl font-bold mono-num leading-tight">
              {reconciliation.physicalInBox !== null ? reconciliation.physicalInBox : '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>DPT Hadir</div>
            <div className="text-xl font-bold mono-num leading-tight">
              {reconciliation.dptPresent !== null ? reconciliation.dptPresent : '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Rekonsiliasi</div>
            <div className="mt-0.5 flex items-center gap-2 flex-wrap">
              <span
                className="inline-block px-2 py-0.5 rounded text-xs font-bold"
                style={reconBadgeStyle}
              >
                {reconciliation.statusLabel}
              </span>
              {state.tieResolution.isLocked && onOpenWinnerStage && (
                <button
                  type="button"
                  onClick={onOpenWinnerStage}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-gold)', color: '#0f172a' }}
                  title="Tampilkan panggung pemenang"
                >
                  <SparklesIcon className="w-3 h-3" />
                  <span>Panggung</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Input: Jumlah Surat Suara yang Masuk & DPT */}
      <div className="surface-card rounded-xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="workbench-physical-ballots" className="block text-xs font-semibold mb-1">
              Jumlah Surat Suara yang Masuk (Fisik di Kotak)
            </label>
            <input
              id="workbench-physical-ballots"
              type="number"
              min="0"
              value={state.admin.physicalBallotsInBox}
              placeholder=""
              disabled={isArchiveReadOnly}
              onChange={(e) => onUpdateAdmin({ physicalBallotsInBox: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num disabled:opacity-50"
            />
          </div>
          <div>
            <label htmlFor="workbench-dpt-present" className="block text-xs font-semibold mb-1">
              Pemilih Hadir (DPT Hadir)
            </label>
            <input
              id="workbench-dpt-present"
              type="number"
              min="0"
              value={state.admin.dptPresent}
              placeholder=""
              disabled={isArchiveReadOnly}
              onChange={(e) => onUpdateAdmin({ dptPresent: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num disabled:opacity-50"
            />
          </div>
          <div>
            <label htmlFor="workbench-dpt-total" className="block text-xs font-semibold mb-1">
              Total Pemilih Terdaftar (DPT)
            </label>
            <input
              id="workbench-dpt-total"
              type="number"
              min="0"
              value={state.admin.dptTotal}
              placeholder=""
              disabled={isArchiveReadOnly}
              onChange={(e) => onUpdateAdmin({ dptTotal: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg form-field mono-num disabled:opacity-50"
            />
          </div>
        </div>
      </div>

      {/* Read-only Archive Banner */}
      {isArchiveReadOnly && (
        <div
          className="rounded-xl p-4 border flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--accent-blue-soft)',
            borderColor: 'var(--accent-blue-bright)',
          }}
        >
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--accent-blue-bright)' }}>
              Mode Read-Only Arsip · Putaran {viewingRound}
            </div>
            <p className="text-sm mt-0.5">
              {archiveNote || 'Anda sedang meninjau arsip hasil penghitungan putaran sebelumnya.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onReturnToActiveRound}
            className="px-3.5 py-2 text-xs font-bold rounded-lg cursor-pointer"
            style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
          >
            Kembali ke Putaran {state.currentRound}
          </button>
        </div>
      )}

      {/* Runoff Amber Banner (Putaran >= 2) */}
      {!isArchiveReadOnly && state.currentRound >= 2 && (
        <div
          className="rounded-xl p-4 border space-y-3"
          style={{
            backgroundColor: 'var(--accent-amber-soft)',
            borderColor: 'var(--accent-amber-bright)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--accent-amber-bright)' }}>
                Pemilihan Ulang · Putaran {state.currentRound}
              </div>
              <p className="text-sm font-medium mt-0.5">
                Finalis calon seri terkunci. Gunakan tombol cepat atau pintasan Alt+1 s.d. Alt+5.
              </p>
            </div>
          </div>

          {state.runoffFinalists.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {state.runoffFinalists.slice(0, 5).map((finalist, idx) => (
                <button
                  key={finalist}
                  type="button"
                  onClick={() => handleRecordValidWithFeedback(finalist)}
                  className="px-3.5 py-2 rounded-lg text-sm font-bold transition-transform active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-gold)',
                    color: '#0f172a',
                  }}
                >
                  [Alt+{idx + 1}] +1 {finalist}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Split: Left Input Console + Right Live Display */}
      <div
        className={`grid grid-cols-1 gap-4 items-start ${
          isSplitMode ? '' : 'lg:grid-cols-12'
        }`}
      >
        {/* Input Console */}
        <section
          key={flashState ? `console-${flashState.key}` : 'console-idle'}
          aria-label="Konsol Pencatatan Suara"
          className={`${
            isSplitMode ? '' : 'lg:col-span-5'
          } surface-card rounded-xl p-4 space-y-4 min-w-0 ${
            flashState?.kind === 'valid'
              ? 'flash-valid'
              : flashState?.kind === 'invalid'
                ? 'flash-invalid'
                : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <h2 className="text-base font-bold">Meja Hitung (Plano Live)</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Catat setiap pembacaan surat suara secara langsung
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleUndoWithFeedback}
                disabled={!canUndo || isArchiveReadOnly}
                title="Undo suara terakhir (Ctrl+Z)"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg surface-sub disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <UndoIcon className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenMerge()}
                disabled={isArchiveReadOnly || summary.candidates.length < 2}
                title="Gabung ejaan nama calon"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg surface-sub disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <MergeIcon className="w-3.5 h-3.5" />
                <span>Gabung</span>
              </button>
            </div>
          </div>

          {/* Valid Ballot Entry Form */}
          <form onSubmit={handleSubmitCandidate} className="space-y-3">
            <div>
              <label htmlFor="candidate-name-input" className="block text-xs font-semibold mb-1.5">
                Nama Calon Tertulis di Surat Suara
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="candidate-name-input"
                  type="text"
                  list="candidate-suggestions"
                  value={candidateInput}
                  placeholder=""
                  disabled={isArchiveReadOnly}
                  onChange={(e) => setCandidateInput(e.target.value)}
                  className="flex-1 min-w-0 w-full px-3 py-2.5 text-sm rounded-lg form-field disabled:opacity-50"
                  autoComplete="off"
                />
                <datalist id="candidate-suggestions">
                  {suggestionNames.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                <button
                  type="submit"
                  disabled={isArchiveReadOnly || !candidateInput.trim()}
                  className="px-4 py-2.5 text-sm font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: 'var(--accent-blue)',
                    color: '#ffffff',
                  }}
                >
                  +1 Suara Sah
                </button>
              </div>
            </div>

            {/* Non-blocking Pasal 4 Warning */}
            {pasal4Warning.hasWarning && (
              <div
                className="rounded-lg p-3 border text-xs space-y-1"
                style={{
                  backgroundColor: 'var(--accent-amber-soft)',
                  borderColor: 'var(--accent-amber-bright)',
                  color: 'var(--text-primary)',
                }}
                role="alert"
              >
                <div className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--accent-amber-bright)' }}>
                  <WarningIcon className="w-4 h-4 shrink-0" />
                  <span>Peringatan Syarat Calon (Pasal 4 — Keputusan Forum Saksi)</span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5">
                  {pasal4Warning.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Non-finalist warning in Putaran >= 2 */}
            {isOutsideRunoffFinalists && (
              <div
                className="rounded-lg p-3 border text-xs space-y-1"
                style={{
                  backgroundColor: 'var(--accent-red-soft)',
                  borderColor: 'var(--accent-red)',
                }}
                role="alert"
              >
                <div className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--accent-red)' }}>
                  <WarningIcon className="w-4 h-4 shrink-0" />
                  <span>Nama di Luar Finalis Seri Putaran {state.currentRound}</span>
                </div>
                <p>
                  Pada putaran ulang, suara hanya sah untuk finalis seri ({state.runoffFinalists.join(', ')}). Gunakan tombol Tidak Sah Pasal 5 (6) di bawah bila surat suara menulis nama di luar finalis.
                </p>
              </div>
            )}
          </form>

          {/* Quick - / + Steppers for existing candidates */}
          {summary.candidates.length > 0 && !isArchiveReadOnly && (
            <div className="space-y-2">
              <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Tombol Cepat Calon (− / + Suara Sah)
              </div>
              <div className="flex flex-wrap gap-2">
                {summary.candidates.map((c) => (
                  <div
                    key={c.name}
                    className="inline-flex items-center gap-1.5 p-1 rounded-lg surface-sub border"
                    style={{ borderColor: 'var(--border-strong)' }}
                  >
                    <button
                      type="button"
                      onClick={() => handleDecrementWithFeedback(c.name)}
                      disabled={c.votes <= 0}
                      aria-label={`Kurangi 1 suara ${c.name}`}
                      title={`Kurangi 1 suara ${c.name}`}
                      className="w-7 h-7 rounded-md font-black text-sm leading-none flex items-center justify-center transition-transform active:scale-95 hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent-red-soft)',
                        color: 'var(--accent-red)',
                      }}
                    >
                      −
                    </button>
                    <div className="inline-flex items-center gap-1.5 px-1 text-xs font-bold">
                      <CandidateAvatar
                        name={c.name}
                        photos={state.candidatePhotos}
                        size="xs"
                        isGold={c.isTiedLeader || c.rank === 1}
                      />
                      <span>{c.name}</span>
                      <span
                        className="mono-num px-1.5 py-0.5 rounded text-[11px]"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {c.votes}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRecordValidWithFeedback(c.name)}
                      aria-label={`Tambah 1 suara ${c.name}`}
                      title={`Tambah 1 suara ${c.name}`}
                      className="w-7 h-7 rounded-md font-black text-sm leading-none flex items-center justify-center transition-transform active:scale-95 hover:opacity-90 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent-green-soft)',
                        color: 'var(--accent-green-bright)',
                      }}
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Invalid Ballot Quick Buttons (Pasal 5) */}
          <div className="pt-3 border-t space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-red)' }}>
              Suara Tidak Sah (Pasal 5)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {visibleInvalidCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  disabled={isArchiveReadOnly}
                  onClick={() => handleRecordInvalidWithFeedback(cat.id)}
                  className="w-full px-3 py-2 rounded-lg text-left border transition-all active:scale-[0.99] hover:opacity-90 flex items-center justify-between gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: 'var(--accent-red-soft)',
                    borderColor: 'rgba(239, 68, 68, 0.3)',
                  }}
                >
                  <span className="text-xs font-semibold leading-snug">
                    <strong className="mr-1.5">{cat.code}:</strong>
                    {cat.label}
                  </span>
                  <span className="text-xs font-extrabold mono-num shrink-0" style={{ color: 'var(--accent-red)' }}>
                    {summary.invalidBreakdown[cat.id] ?? 0}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Live Tally Display */}
        <section
          aria-label="Tampilan Skor Langsung"
          className={`${isSplitMode ? '' : 'lg:col-span-7'} space-y-4 min-w-0`}
        >
          <HeroProgressAndDuel
            summary={summary}
            roundNumber={viewingRound}
            showKpiStrip
          />

          {/* Broadcast View Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg surface-sub">
              {VIEW_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectView(tab.id)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  style={
                    state.projector.viewMode === tab.id
                      ? { backgroundColor: 'var(--accent-blue)', color: '#ffffff' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {state.projector.viewMode === 'scoreboard' && (
            <ScoreboardView
              candidates={summary.candidates}
              candidatePhotos={state.candidatePhotos}
              isTiedAtTop={summary.isTiedAtTop}
              layoutMode={state.projector.scoreboardLayout}
              showPercentages={state.projector.showPercentages}
              showMiniTallyDots={state.projector.showMiniTallyDots}
              lastPulseCandidate={state.lastPulseCandidate}
              lastPulseAt={state.lastPulseAt}
              isOperator={!isArchiveReadOnly}
              onChangeLayout={onChangeScoreboardLayout}
              onTogglePercentages={onTogglePercentages}
              onToggleMiniTallyDots={onToggleMiniTallyDots}
              onOpenMerge={(name) => onOpenMerge(name)}
              onUploadPhoto={onUploadPhoto}
              onRemovePhoto={onRemovePhoto}
              onIncrementCandidate={handleRecordValidWithFeedback}
              onDecrementCandidate={handleDecrementWithFeedback}
            />
          )}

          {state.projector.viewMode === 'horserace' && (
            <HorseraceView
              candidates={summary.candidates}
              candidatePhotos={state.candidatePhotos}
              showPercentages={state.projector.showPercentages}
            />
          )}

          {state.projector.viewMode === 'tally-cards' && (
            <TallyCardsView
              candidates={summary.candidates}
              candidatePhotos={state.candidatePhotos}
              showPercentages={state.projector.showPercentages}
            />
          )}

          {state.projector.viewMode === 'recap-table' && (
            <RecapTableView
              candidates={summary.candidates}
              totalValid={summary.reconciliation.totalValid}
              isOperator={!isArchiveReadOnly}
              onOpenMerge={(name) => onOpenMerge(name)}
            />
          )}
        </section>
      </div>

      {/* High-contrast Corner Confirmation Toast */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="toast-pop fixed bottom-6 right-6 z-40 rounded-2xl px-5 py-3.5 shadow-2xl border max-w-xs"
          style={{
            backgroundColor:
              toast.kind === 'valid'
                ? '#064e3b'
                : toast.kind === 'invalid'
                  ? '#7f1d1d'
                  : '#1e3a8a',
            borderColor:
              toast.kind === 'valid'
                ? '#34d399'
                : toast.kind === 'invalid'
                  ? '#f87171'
                  : '#60a5fa',
            color: '#ffffff',
          }}
        >
          <div className="text-base font-extrabold leading-tight">{toast.title}</div>
          <div className="text-xs opacity-90 mt-0.5">{toast.subtitle}</div>
        </div>
      )}
    </div>
  );
};
