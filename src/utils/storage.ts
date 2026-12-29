import {
  createDefaultProjectorConfig,
  createEmptyAdminFormData,
  createEmptyEnvelopes,
  createEmptyTieResolution,
  createInitialElectionState,
  INVALID_CATEGORIES,
  STORAGE_KEY,
} from '../constants/electionRules';
import type { ElectionState } from '../types/election';
import { computeTallySummary } from './tally';

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function sanitizeElectionState(raw: unknown): ElectionState {
  const base = createInitialElectionState();
  if (!isRecord(raw)) return base;

  const currentRound =
    typeof raw.currentRound === 'number' &&
    Number.isInteger(raw.currentRound) &&
    raw.currentRound >= 1
      ? raw.currentRound
      : 1;

  const runoffFinalists = Array.isArray(raw.runoffFinalists)
    ? raw.runoffFinalists.filter((item): item is string => typeof item === 'string')
    : [];

  const ballots = Array.isArray(raw.ballots)
    ? raw.ballots.filter(
        (b): b is ElectionState['ballots'][number] =>
          isRecord(b) &&
          typeof b.id === 'string' &&
          typeof b.round === 'number' &&
          (b.type === 'valid' || b.type === 'invalid') &&
          typeof b.candidateName === 'string' &&
          typeof b.timestamp === 'number'
      )
    : [];

  const previousRanks: Record<string, number> = {};
  if (isRecord(raw.previousRanks)) {
    for (const [k, v] of Object.entries(raw.previousRanks)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        previousRanks[k] = v;
      }
    }
  }

  const archivedRounds = Array.isArray(raw.archivedRounds)
    ? raw.archivedRounds.filter(
        (r): r is ElectionState['archivedRounds'][number] =>
          isRecord(r) &&
          typeof r.round === 'number' &&
          typeof r.finalizedAt === 'number' &&
          Array.isArray(r.ballots)
      )
    : [];

  const votersRef = Array.isArray(raw.votersRef)
    ? raw.votersRef.filter(
        (v): v is ElectionState['votersRef'][number] =>
          isRecord(v) && typeof v.id === 'string' && typeof v.name === 'string'
      )
    : [];

  const attendance = Array.isArray(raw.attendance)
    ? raw.attendance.filter(
        (a): a is ElectionState['attendance'][number] =>
          isRecord(a) && typeof a.id === 'string' && typeof a.name === 'string'
      )
    : [];

  const adminDefaults = createEmptyAdminFormData();
  const rawAdmin = isRecord(raw.admin) ? raw.admin : {};
  const rawChecks = isRecord(rawAdmin.rwChecks) ? rawAdmin.rwChecks : {};
  const defaultEnvelopes = createEmptyEnvelopes();
  const rawEnvelopes = isRecord(rawAdmin.envelopes) ? rawAdmin.envelopes : {};

  const envelopes = { ...defaultEnvelopes };
  for (const key of Object.keys(defaultEnvelopes) as Array<keyof typeof defaultEnvelopes>) {
    const item = rawEnvelopes[key];
    if (isRecord(item)) {
      envelopes[key] = {
        ...defaultEnvelopes[key],
        count: typeof item.count === 'string' ? item.count : '',
        sealStatus:
          item.sealStatus === 'tersegel' ||
          item.sealStatus === 'belum_tersegel' ||
          item.sealStatus === 'tidak_ada'
            ? item.sealStatus
            : '',
        note: typeof item.note === 'string' ? item.note : '',
      };
    }
  }

  const admin: ElectionState['admin'] = {
    ...adminDefaults,
    letterNumber: typeof rawAdmin.letterNumber === 'string' ? rawAdmin.letterNumber : '',
    secretariatAddress:
      typeof rawAdmin.secretariatAddress === 'string' ? rawAdmin.secretariatAddress : '',
    termPeriod: typeof rawAdmin.termPeriod === 'string' ? rawAdmin.termPeriod : '',
    electionDate: typeof rawAdmin.electionDate === 'string' ? rawAdmin.electionDate : '',
    startTime: typeof rawAdmin.startTime === 'string' ? rawAdmin.startTime : '',
    endTime: typeof rawAdmin.endTime === 'string' ? rawAdmin.endTime : '',
    location: typeof rawAdmin.location === 'string' ? rawAdmin.location : '',
    dptTotal: typeof rawAdmin.dptTotal === 'string' ? rawAdmin.dptTotal : '',
    dptPresent: typeof rawAdmin.dptPresent === 'string' ? rawAdmin.dptPresent : '',
    physicalBallotsInBox:
      typeof rawAdmin.physicalBallotsInBox === 'string'
        ? rawAdmin.physicalBallotsInBox
        : '',
    printedBallots:
      typeof rawAdmin.printedBallots === 'string' ? rawAdmin.printedBallots : '',
    usedBallots: typeof rawAdmin.usedBallots === 'string' ? rawAdmin.usedBallots : '',
    damagedBallots:
      typeof rawAdmin.damagedBallots === 'string' ? rawAdmin.damagedBallots : '',
    remainingBallots:
      typeof rawAdmin.remainingBallots === 'string' ? rawAdmin.remainingBallots : '',
    chairName: typeof rawAdmin.chairName === 'string' ? rawAdmin.chairName : '',
    secretaryName:
      typeof rawAdmin.secretaryName === 'string' ? rawAdmin.secretaryName : '',
    member1Name: typeof rawAdmin.member1Name === 'string' ? rawAdmin.member1Name : '',
    member2Name: typeof rawAdmin.member2Name === 'string' ? rawAdmin.member2Name : '',
    member3Name: typeof rawAdmin.member3Name === 'string' ? rawAdmin.member3Name : '',
    rwRepresentativeName:
      typeof rawAdmin.rwRepresentativeName === 'string'
        ? rawAdmin.rwRepresentativeName
        : '',
    rwRepresentativeRole:
      typeof rawAdmin.rwRepresentativeRole === 'string'
        ? rawAdmin.rwRepresentativeRole
        : '',
    rwChecks: {
      boxSealedBeforeOpen: Boolean(rawChecks.boxSealedBeforeOpen),
      ballotsStampedAndSigned: Boolean(rawChecks.ballotsStampedAndSigned),
      openAndTransparentCount: Boolean(rawChecks.openAndTransparentCount),
      reconciliationMatched: Boolean(rawChecks.reconciliationMatched),
    },
    rwObjectionNote:
      typeof rawAdmin.rwObjectionNote === 'string' ? rawAdmin.rwObjectionNote : '',
    witness1Name: typeof rawAdmin.witness1Name === 'string' ? rawAdmin.witness1Name : '',
    witness2Name: typeof rawAdmin.witness2Name === 'string' ? rawAdmin.witness2Name : '',
    witness3Name: typeof rawAdmin.witness3Name === 'string' ? rawAdmin.witness3Name : '',
    winnerNik: typeof rawAdmin.winnerNik === 'string' ? rawAdmin.winnerNik : '',
    winnerAddress: typeof rawAdmin.winnerAddress === 'string' ? rawAdmin.winnerAddress : '',
    copiesCount: typeof rawAdmin.copiesCount === 'string' ? rawAdmin.copiesCount : '',
    signDate: typeof rawAdmin.signDate === 'string' ? rawAdmin.signDate : '',
    rwChairName: typeof rawAdmin.rwChairName === 'string' ? rawAdmin.rwChairName : '',
    lurahName: typeof rawAdmin.lurahName === 'string' ? rawAdmin.lurahName : '',
    lurahNip: typeof rawAdmin.lurahNip === 'string' ? rawAdmin.lurahNip : '',
    envelopes,
  };

  const projDefault = createDefaultProjectorConfig();
  const rawProj = isRecord(raw.projector) ? raw.projector : {};
  const projector: ElectionState['projector'] = {
    viewMode:
      rawProj.viewMode === 'scoreboard' ||
      rawProj.viewMode === 'horserace' ||
      rawProj.viewMode === 'tally-cards' ||
      rawProj.viewMode === 'recap-table'
        ? rawProj.viewMode
        : projDefault.viewMode,
    scoreboardLayout:
      rawProj.scoreboardLayout === 'podium-list' ||
      rawProj.scoreboardLayout === 'full-list'
        ? rawProj.scoreboardLayout
        : projDefault.scoreboardLayout,
    showPercentages:
      typeof rawProj.showPercentages === 'boolean'
        ? rawProj.showPercentages
        : projDefault.showPercentages,
    showMiniTallyDots:
      typeof rawProj.showMiniTallyDots === 'boolean'
        ? rawProj.showMiniTallyDots
        : projDefault.showMiniTallyDots,
    showKpiStrip:
      typeof rawProj.showKpiStrip === 'boolean'
        ? rawProj.showKpiStrip
        : projDefault.showKpiStrip,
    showTicker:
      typeof rawProj.showTicker === 'boolean'
        ? rawProj.showTicker
        : projDefault.showTicker,
    fontScale:
      rawProj.fontScale === 'normal' ||
      rawProj.fontScale === 'large' ||
      rawProj.fontScale === 'xlarge'
        ? rawProj.fontScale
        : projDefault.fontScale,
    themeOverride:
      rawProj.themeOverride === 'studio-dark' ||
      rawProj.themeOverride === 'emerald-light' ||
      rawProj.themeOverride === 'high-contrast'
        ? rawProj.themeOverride
        : '',
    isFrozen: typeof rawProj.isFrozen === 'boolean' ? rawProj.isFrozen : false,
    breakingBannerText:
      typeof rawProj.breakingBannerText === 'string' ? rawProj.breakingBannerText : '',
    breakingBannerActive:
      typeof rawProj.breakingBannerActive === 'boolean'
        ? rawProj.breakingBannerActive
        : false,
    showWinnerStage:
      typeof rawProj.showWinnerStage === 'boolean'
        ? rawProj.showWinnerStage
        : projDefault.showWinnerStage,
    confettiEnabled:
      typeof rawProj.confettiEnabled === 'boolean'
        ? rawProj.confettiEnabled
        : projDefault.confettiEnabled,
  };

  const candidatePhotos: Record<string, string> = {};
  if (isRecord(raw.candidatePhotos)) {
    for (const [key, value] of Object.entries(raw.candidatePhotos)) {
      if (
        typeof key === 'string' &&
        key.trim() &&
        typeof value === 'string' &&
        /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(value) &&
        value.length <= 200_000
      ) {
        candidatePhotos[key.trim().toLowerCase()] = value;
      }
    }
  }

  const tieDefaults = createEmptyTieResolution();
  const rawTie = isRecord(raw.tieResolution) ? raw.tieResolution : {};
  const tieResolution: ElectionState['tieResolution'] = {
    mode:
      rawTie.mode === 'single' ||
      rawTie.mode === 'transferred_to_second' ||
      rawTie.mode === 'musyawarah_mufakat' ||
      rawTie.mode === 'runoff_active' ||
      rawTie.mode === 'none'
        ? rawTie.mode
        : tieDefaults.mode,
    winnerName: typeof rawTie.winnerName === 'string' ? rawTie.winnerName : '',
    runnerUpName: typeof rawTie.runnerUpName === 'string' ? rawTie.runnerUpName : '',
    transferredReason:
      typeof rawTie.transferredReason === 'string' ? rawTie.transferredReason : '',
    consensusNote:
      typeof rawTie.consensusNote === 'string' ? rawTie.consensusNote : '',
    decidedAtText:
      typeof rawTie.decidedAtText === 'string' ? rawTie.decidedAtText : '',
    isLocked: typeof rawTie.isLocked === 'boolean' ? rawTie.isLocked : false,
  };

  return {
    currentRound,
    runoffFinalists,
    ballots,
    previousRanks,
    archivedRounds,
    witnessConsensusNotes:
      typeof raw.witnessConsensusNotes === 'string' ? raw.witnessConsensusNotes : '',
    votersRef,
    attendance,
    candidatePhotos,
    periodRuleMode: raw.periodRuleMode === 'cumulative' ? 'cumulative' : 'consecutive',
    theme:
      raw.theme === 'emerald-light' || raw.theme === 'high-contrast'
        ? raw.theme
        : 'studio-dark',
    audioMuted: typeof raw.audioMuted === 'boolean' ? raw.audioMuted : false,
    admin,
    projector,
    tieResolution,
    lastPulseCandidate:
      typeof raw.lastPulseCandidate === 'string' ? raw.lastPulseCandidate : null,
    lastPulseAt: typeof raw.lastPulseAt === 'number' ? raw.lastPulseAt : null,
  };
}

export function loadState(): ElectionState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createInitialElectionState();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialElectionState();
    const parsed: unknown = JSON.parse(raw);
    return sanitizeElectionState(parsed);
  } catch {
    return createInitialElectionState();
  }
}

export function saveState(state: ElectionState): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportStateToJson(state: ElectionState): string {
  return JSON.stringify(state, null, 2);
}

export function importStateFromJson(rawJson: string): ElectionState | null {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isRecord(parsed)) return null;
    if (!('ballots' in parsed) && !('admin' in parsed) && !('currentRound' in parsed)) {
      return null;
    }
    return sanitizeElectionState(parsed);
  } catch {
    return null;
  }
}

export function escapeCsvCell(raw: string | number | null | undefined): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  // Formula injection protection: prefix dangerous leading characters
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportBallotsToCsv(state: ElectionState): string {
  const summary = computeTallySummary(
    state.ballots,
    state.previousRanks,
    state.admin.dptTotal,
    state.admin.dptPresent,
    state.admin.physicalBallotsInBox
  );

  const lines: string[] = [];
  lines.push(
    [
      'No',
      'Putaran',
      'Waktu',
      'Status Surat Suara',
      'Nama Calon / Kategori Tidak Sah',
      'Kode Pasal',
      'Catatan',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  state.ballots.forEach((b, idx) => {
    const cat = INVALID_CATEGORIES.find((c) => c.id === b.invalidCategoryId);
    const timeStr = new Date(b.timestamp).toLocaleTimeString('id-ID', {
      hour12: false,
    });
    const displayLabel =
      b.type === 'valid'
        ? b.candidateName
        : cat
          ? cat.shortLabel
          : 'Suara Tidak Sah';
    lines.push(
      [
        idx + 1,
        b.round,
        timeStr,
        b.type === 'valid' ? 'SAH' : 'TIDAK SAH',
        displayLabel,
        b.type === 'invalid' && cat ? cat.code : '-',
        b.note ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });

  lines.push('');
  lines.push(['REKAPITULASI CALON', 'Putaran', state.currentRound].map(escapeCsvCell).join(','));
  lines.push(['Peringkat', 'Nama Calon', 'Perolehan Suara', 'Persentase (%)', 'Status'].map(escapeCsvCell).join(','));

  summary.candidates.forEach((c) => {
    lines.push(
      [
        c.rank,
        c.name,
        c.votes,
        `${c.percentage}%`,
        c.isTiedLeader ? 'SERI TERATAS' : c.rank === 1 ? 'UNGGUL' : '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });

  return `\uFEFF${lines.join('\r\n')}`;
}
