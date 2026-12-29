import React, { useEffect, useState } from 'react';
import type { TieResolution } from '../types/election';
import type { TallySummary } from '../utils/tally';

interface TickerAndLowerThirdProps {
  summary: TallySummary;
  roundNumber: number;
  tieResolution: TieResolution;
  breakingBannerText: string;
  breakingBannerActive: boolean;
  showTicker: boolean;
  fullBleed?: boolean;
}

interface TickerItem {
  tag: string;
  tagColor: string;
  text: string;
}

function formatWibClock(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const TickerAndLowerThird: React.FC<TickerAndLowerThirdProps> = ({
  summary,
  roundNumber,
  tieResolution,
  breakingBannerText,
  breakingBannerActive,
  showTicker,
  fullBleed = false,
}) => {
  const [clockText, setClockText] = useState<string>(() => formatWibClock());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(formatWibClock());
    }, 10000);
    return () => window.clearInterval(timer);
  }, []);

  const { reconciliation, candidates, isTiedAtTop, tiedLeaders, duel } = summary;
  const isFinal = Boolean(tieResolution.isLocked && tieResolution.winnerName);

  const items: TickerItem[] = [];

  if (isFinal) {
    items.push({
      tag: 'PENETAPAN',
      tagColor: '#f59e0b',
      text: `KETUA RT 04 RW 04 TERPILIH: ${tieResolution.winnerName.toUpperCase()}`,
    });
  } else if (candidates.length === 0) {
    items.push({
      tag: 'UTAMA',
      tagColor: '#ef4444',
      text: `PEMILIHAN KETUA RT 04 RW 04 NGABEAN · MENUNGGU PEMBACAAN SURAT SUARA PERTAMA`,
    });
  } else if (isTiedAtTop) {
    items.push({
      tag: 'SERI',
      tagColor: '#f59e0b',
      text: `IMBANG DI PUNCAK (${duel.first?.votes ?? 0} SUARA): ${tiedLeaders.join(' vs ')}`,
    });
  } else {
    items.push({
      tag: 'UNGGUL',
      tagColor: '#10b981',
      text: `${candidates[0].name.toUpperCase()} (${candidates[0].votes} SUARA · ${candidates[0].percentage}%)`,
    });
  }

  if (candidates.length > 0) {
    const standingsText = candidates
      .slice(0, 8)
      .map((c) => `#${c.rank} ${c.name} ${c.votes} (${c.percentage}%)`)
      .join('   •   ');
    items.push({
      tag: 'QUICK COUNT',
      tagColor: '#38bdf8',
      text: standingsText,
    });
  }

  items.push({
    tag: 'REKONSILIASI',
    tagColor:
      reconciliation.status === 'matched'
        ? '#10b981'
        : reconciliation.status === 'mismatch'
          ? '#ef4444'
          : '#94a3b8',
    text: `${reconciliation.statusLabel.toUpperCase()} · SAH ${reconciliation.totalValid} · TIDAK SAH ${reconciliation.totalInvalid} · TOTAL MASUK ${reconciliation.totalEntered}`,
  });

  items.push({
    tag: 'PARTISIPASI',
    tagColor: '#a78bfa',
    text:
      reconciliation.dptTotal !== null
        ? `DPT ${reconciliation.dptTotal} · HADIR ${reconciliation.dptPresent ?? '—'} · SISA ${reconciliation.remainingDpt ?? '—'}${
            reconciliation.turnoutPercent !== null ? ` (${reconciliation.turnoutPercent}%)` : ''
          }`
        : 'DATA DPT BELUM DIISI',
  });

  items.push({
    tag: 'SEMARANG',
    tagColor: '#60a5fa',
    text:
      roundNumber > 1
        ? `PUTARAN ${roundNumber} · KELURAHAN GUNUNGPATI · KECAMATAN GUNUNGPATI · KOTA SEMARANG`
        : 'KELURAHAN GUNUNGPATI · KECAMATAN GUNUNGPATI · KOTA SEMARANG',
  });

  const renderSegmentGroup = (keyPrefix: string, ariaHidden?: boolean) => (
    <div
      className="flex items-center shrink-0"
      aria-hidden={ariaHidden || undefined}
    >
      {items.map((item, idx) => (
        <div
          key={`${keyPrefix}-${idx}`}
          className="inline-flex items-center gap-2.5 px-5 whitespace-nowrap"
        >
          <span
            className="inline-block w-2 h-2 rotate-45 shrink-0"
            style={{ backgroundColor: item.tagColor }}
            aria-hidden="true"
          />
          <span
            className="text-[10px] md:text-[11px] font-black tracking-[0.1em] uppercase"
            style={{ color: item.tagColor }}
          >
            {item.tag}
          </span>
          <span className="text-xs md:text-sm font-bold tracking-wide text-slate-100 tabular-nums">
            {item.text}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="no-print w-full ticker-font">
      {/* Breaking News Lower-Third Ribbon */}
      {breakingBannerActive && breakingBannerText.trim() !== '' && (
        <div
          className="relative overflow-hidden flex items-stretch shadow-lg border-t border-white/25 breaking-sheen"
          style={{
            background:
              'linear-gradient(90deg, #991b1b 0%, #dc2626 42%, #b91c1c 100%)',
            color: '#ffffff',
          }}
          role="status"
          aria-live="polite"
        >
          <div
            className="news-bug-bevel px-4 pr-7 py-2 flex items-center gap-2 shrink-0 font-black text-[11px] md:text-xs uppercase tracking-[0.14em]"
            style={{ backgroundColor: '#450a0a', color: '#fef08a' }}
          >
            <span className="w-2 h-2 rounded-full bg-red-400 live-dot shrink-0" />
            <span>BREAKING NEWS</span>
          </div>
          <div className="px-4 py-2 flex items-center text-sm md:text-base font-extrabold tracking-wide leading-snug">
            {breakingBannerText}
          </div>
        </div>
      )}

      {/* Main TV News Broadcast Ticker */}
      {showTicker && (
        <div
          className={`w-full overflow-hidden flex items-stretch shadow-xl border-t-2 ${
            fullBleed ? '' : 'rounded-md border border-slate-700/80'
          }`}
          style={{
            borderTopColor: isFinal ? '#f59e0b' : '#dc2626',
            background:
              'linear-gradient(180deg, #0b162c 0%, #071022 55%, #040a16 100%)',
            color: '#f8fafc',
          }}
        >
          {/* Left Slanted Broadcast Badge */}
          <div
            className="news-bug-bevel flex items-center gap-2 pl-4 pr-7 py-2.5 shrink-0 z-10 font-black text-[11px] md:text-xs uppercase tracking-[0.14em] select-none"
            style={{
              background: isFinal
                ? 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)'
                : 'linear-gradient(135deg, #b91c1c 0%, #ef4444 100%)',
              color: isFinal ? '#0f172a' : '#ffffff',
            }}
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${isFinal ? '' : 'live-dot'}`}
              style={{
                backgroundColor: isFinal ? '#0f172a' : '#ffffff',
              }}
              aria-hidden="true"
            />
            <span>{isFinal ? 'HASIL RESMI' : 'LIVE REPORT'}</span>
          </div>

          {/* Embedded Broadcast Clock Strip */}
          <div
            className="news-clock-bevel hidden sm:flex items-center -ml-3.5 pl-6 pr-7 py-2 shrink-0 z-10 font-bold text-xs md:text-[13px] tabular-nums tracking-wide select-none"
            style={{
              background: 'linear-gradient(180deg, #1d4ed8 0%, #1e3a8a 100%)',
              color: '#f8fafc',
            }}
            aria-hidden="true"
          >
            {clockText} WIB
          </div>

          {/* Scrolling News Headline Viewport */}
          <div className="ticker-viewport overflow-hidden flex-1 flex items-center py-2.5 min-w-0">
            <div className="ticker-track">
              {renderSegmentGroup('a', false)}
              {renderSegmentGroup('b', true)}
            </div>
          </div>

          {/* Right Broadcast Station / Round Block */}
          <div
            className="news-right-bevel hidden md:flex items-center pl-7 pr-4 py-2 shrink-0 z-10 text-[11px] font-black uppercase tracking-[0.14em] select-none"
            style={{
              background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
              color: '#e2e8f0',
            }}
            aria-hidden="true"
          >
            <span className="text-amber-400">RT 04</span>
            {roundNumber > 1 && <span className="ml-1.5">· P{roundNumber}</span>}
          </div>
        </div>
      )}
    </div>
  );
};
