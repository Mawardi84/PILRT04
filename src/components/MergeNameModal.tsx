import React, { useEffect, useState } from 'react';
import type { CandidateStat } from '../types/election';
import { MergeIcon } from './Icons';

interface MergeNameModalProps {
  isOpen: boolean;
  candidates: CandidateStat[];
  initialSourceName?: string;
  onClose: () => void;
  onMerge: (sourceName: string, targetName: string) => void;
}

export const MergeNameModal: React.FC<MergeNameModalProps> = ({
  isOpen,
  candidates,
  initialSourceName = '',
  onClose,
  onMerge,
}) => {
  const [sourceName, setSourceName] = useState(initialSourceName);
  const [targetName, setTargetName] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSourceName(initialSourceName);
      setTargetName('');
    }
  }, [isOpen, initialSourceName]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceName || !targetName.trim()) return;
    if (sourceName.trim().toLowerCase() === targetName.trim().toLowerCase()) return;
    onMerge(sourceName, targetName.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Gabung Ejaan Nama Calon"
    >
      <div
        className="w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2">
            <MergeIcon className="w-4 h-4" />
            <h3 className="text-base font-bold">Gabung Ejaan / Nama Panggilan</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
          >
            Tutup
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="merge-source-select" className="block text-xs font-semibold mb-1">
              Nama Sumber yang Akan Digabung
            </label>
            <select
              id="merge-source-select"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            >
              <option value="">— Pilih —</option>
              {candidates.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.votes} suara)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="merge-target-input" className="block text-xs font-semibold mb-1">
              Gabungkan ke Nama Resmi Calon
            </label>
            <input
              id="merge-target-input"
              type="text"
              list="merge-target-list"
              value={targetName}
              placeholder=""
              onChange={(e) => setTargetName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg form-field"
            />
            <datalist id="merge-target-list">
              {candidates
                .filter((c) => c.name !== sourceName)
                .map((c) => (
                  <option key={c.name} value={c.name} />
                ))}
            </datalist>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg surface-sub cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!sourceName || !targetName.trim()}
              className="px-4 py-2 text-xs font-bold rounded-lg cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent-blue)', color: '#ffffff' }}
            >
              Gabung &amp; Hitung Ulang
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
