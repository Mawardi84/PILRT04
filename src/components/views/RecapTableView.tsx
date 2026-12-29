import React from 'react';
import type { CandidateStat } from '../../types/election';
import { MergeIcon } from '../Icons';

interface RecapTableViewProps {
  candidates: CandidateStat[];
  totalValid: number;
  isOperator?: boolean;
  onOpenMerge?: (candidateName: string) => void;
}

export const RecapTableView: React.FC<RecapTableViewProps> = ({
  candidates,
  totalValid,
  isOperator = false,
  onOpenMerge,
}) => {
  return (
    <div className="surface-card rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
        <h3 className="text-base font-bold proj-scale-title">
          Tabel Rekapitulasi Suara Sah
        </h3>
        <span className="text-xs mono-num" style={{ color: 'var(--text-muted)' }}>
          Total Sah: {totalValid}
        </span>
      </div>

      {candidates.length === 0 ? (
        <div className="p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          Belum ada suara sah masuk untuk direkapitulasi.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr
                className="text-left text-xs uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  color: 'var(--text-muted)',
                }}
              >
                <th className="py-2.5 px-4 font-semibold">Peringkat</th>
                <th className="py-2.5 px-4 font-semibold">Nama Calon</th>
                <th className="py-2.5 px-4 font-semibold text-right">Suara Sah</th>
                <th className="py-2.5 px-4 font-semibold text-right">Persentase</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                {isOperator && (
                  <th className="py-2.5 px-4 font-semibold text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody>
              {candidates.map((c) => {
                const isGold = c.isTiedLeader || c.rank === 1;
                return (
                  <tr
                    key={c.name}
                    className="border-t"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <td className="py-2.5 px-4 mono-num font-bold">
                      <span
                        style={{
                          color: isGold ? 'var(--accent-gold-bright)' : 'var(--text-primary)',
                        }}
                      >
                        {c.isTiedLeader ? 'SERI #1' : `#${c.rank}`}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-semibold">{c.name}</td>
                    <td className="py-2.5 px-4 text-right mono-num font-bold">
                      {c.votes}
                    </td>
                    <td className="py-2.5 px-4 text-right mono-num" style={{ color: 'var(--text-secondary)' }}>
                      {c.percentage}%
                    </td>
                    <td className="py-2.5 px-4 text-xs font-semibold">
                      {c.isTiedLeader ? (
                        <span style={{ color: 'var(--accent-gold-bright)' }}>
                          SERI TERATAS
                        </span>
                      ) : c.rank === 1 ? (
                        <span style={{ color: 'var(--accent-green-bright)' }}>
                          MEMIMPIN
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    {isOperator && (
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenMerge?.(c.name)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md surface-sub hover:opacity-80 cursor-pointer"
                        >
                          <MergeIcon className="w-3.5 h-3.5" />
                          Gabung Nama
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
