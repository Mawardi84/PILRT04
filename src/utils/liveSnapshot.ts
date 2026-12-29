import type {
  ElectionState,
  InvalidCategoryId,
  ThemeMode,
  TieResolution,
} from '../types/election';
import type { TallySummary } from './tally';

export const LIVE_SESSION_STORAGE_KEY = 'pilrt04_ngabean_live_session_id_v1';
export const LIVE_BROADCAST_ENABLED_KEY = 'pilrt04_ngabean_live_enabled_v1';

export const SESSION_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const MIN_SESSION_ID_LEN = 8;
export const MAX_SESSION_ID_LEN = 64;
export const MAX_CANDIDATES_SNAPSHOT = 25;

export interface LiveCandidateItem {
  name: string;
  votes: number;
  percentage: number;
  rank: number;
  isTiedLeader: boolean;
}

export type LiveInvalidCounts = Record<InvalidCategoryId, number>;

export interface LiveSessionData {
  ownerId: string;
  sessionActive: boolean;
  title: string;
  subtitle: string;
  currentRound: number;
  isFrozen: boolean;
  isLocked: boolean;
  winnerName: string;
  winnerVotes: number;
  winnerPercent: number;
  decidedAtText: string;
  tieMode: TieResolution['mode'];
  dptTotal: number;
  dptPresent: number;
  physicalInBox: number;
  totalValid: number;
  totalInvalid: number;
  totalEntered: number;
  reconStatus: 'unfilled' | 'matched' | 'mismatch';
  breakingBannerText: string;
  breakingBannerActive: boolean;
  theme: ThemeMode;
  candidates: LiveCandidateItem[];
  invalidCounts: LiveInvalidCounts;
  lastPulseCandidate: string;
}

export function isValidLiveSessionId(raw: string | null | undefined): raw is string {
  if (!raw || typeof raw !== 'string') return false;
  return (
    raw.length >= MIN_SESSION_ID_LEN &&
    raw.length <= MAX_SESSION_ID_LEN &&
    SESSION_ID_REGEX.test(raw)
  );
}

export function generateLiveSessionId(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const length = 12;
  let suffix = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < length; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `rt04-${suffix}`;
}

export function getLiveViewerRouteFromLocation(search?: string): {
  isLiveViewer: boolean;
  sessionId: string | null;
} {
  const query =
    typeof search === 'string'
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  try {
    const params = new URLSearchParams(query);
    if (params.get('view') !== 'live') {
      return { isLiveViewer: false, sessionId: null };
    }
    const rawSession = params.get('session');
    return {
      isLiveViewer: true,
      sessionId: isValidLiveSessionId(rawSession) ? rawSession : null,
    };
  } catch {
    return { isLiveViewer: false, sessionId: null };
  }
}

export function getProjectorSessionIdFromLocation(search?: string): string | null {
  const query =
    typeof search === 'string'
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  try {
    const params = new URLSearchParams(query);
    if (params.get('view') !== 'projector') return null;
    const rawSession = params.get('session');
    return isValidLiveSessionId(rawSession) ? rawSession : null;
  } catch {
    return null;
  }
}

export function buildLiveShareUrl(sessionId: string, origin?: string): string {
  const baseOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const url = new URL(`${baseOrigin}/`);
  url.searchParams.set('view', 'live');
  url.searchParams.set('session', sessionId);
  return url.toString();
}

function clampString(value: string, maxLength: number): string {
  const clean = value.trim();
  return clean.length > maxLength ? clean.slice(0, maxLength) : clean;
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return Math.max(0, min);
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(Math.min(100, Math.max(0, value)).toFixed(1));
}

export function buildLiveSessionPayload(
  ownerId: string,
  state: ElectionState,
  summary: TallySummary,
  sessionActive: boolean
): LiveSessionData {
  const safeCandidates: LiveCandidateItem[] = summary.candidates
    .slice(0, MAX_CANDIDATES_SNAPSHOT)
    .map((c) => ({
      name: clampString(c.name || 'Calon', 120),
      votes: clampInt(c.votes, 0, 100000),
      percentage: clampPercent(c.percentage),
      rank: clampInt(c.rank, 1, MAX_CANDIDATES_SNAPSHOT),
      isTiedLeader: Boolean(c.isTiedLeader),
    }));

  const safeInvalidCounts: LiveInvalidCounts = {
    no_stamp_or_paraf: clampInt(summary.invalidBreakdown.no_stamp_or_paraf ?? 0, 0, 100000),
    blank_or_scribbled: clampInt(summary.invalidBreakdown.blank_or_scribbled ?? 0, 0, 100000),
    multiple_names: clampInt(summary.invalidBreakdown.multiple_names ?? 0, 0, 100000),
    tms_pasal4: clampInt(summary.invalidBreakdown.tms_pasal4 ?? 0, 0, 100000),
    unreadable_or_ambiguous: clampInt(
      summary.invalidBreakdown.unreadable_or_ambiguous ?? 0,
      0,
      100000
    ),
    outside_runoff_finalists: clampInt(
      summary.invalidBreakdown.outside_runoff_finalists ?? 0,
      0,
      100000
    ),
  };

  const totalValid = clampInt(summary.reconciliation.totalValid, 0, 100000);
  const totalInvalid = clampInt(summary.reconciliation.totalInvalid, 0, 100000);
  const totalEntered = totalValid + totalInvalid;

  const winnerMatch = state.tieResolution.winnerName
    ? summary.candidates.find(
        (c) =>
          c.name.trim().toLowerCase() ===
          state.tieResolution.winnerName.trim().toLowerCase()
      )
    : undefined;

  return {
    ownerId: clampString(ownerId, 128),
    sessionActive: Boolean(sessionActive),
    title: 'Pemilihan Ketua RT 04 RW 04 Ngabean',
    subtitle: 'Kelurahan Gunungpati · Kecamatan Gunungpati · Kota Semarang',
    currentRound: clampInt(state.currentRound, 1, 20),
    isFrozen: Boolean(state.projector.isFrozen),
    isLocked: Boolean(state.tieResolution.isLocked),
    winnerName: state.tieResolution.isLocked
      ? clampString(state.tieResolution.winnerName, 120)
      : '',
    winnerVotes:
      state.tieResolution.isLocked && winnerMatch
        ? clampInt(winnerMatch.votes, 0, 100000)
        : 0,
    winnerPercent:
      state.tieResolution.isLocked && winnerMatch
        ? clampPercent(winnerMatch.percentage)
        : 0,
    decidedAtText: state.tieResolution.isLocked
      ? clampString(state.tieResolution.decidedAtText, 80)
      : '',
    tieMode: state.tieResolution.mode,
    dptTotal:
      summary.reconciliation.dptTotal === null
        ? -1
        : clampInt(summary.reconciliation.dptTotal, 0, 100000),
    dptPresent:
      summary.reconciliation.dptPresent === null
        ? -1
        : clampInt(summary.reconciliation.dptPresent, 0, 100000),
    physicalInBox:
      summary.reconciliation.physicalInBox === null
        ? -1
        : clampInt(summary.reconciliation.physicalInBox, 0, 100000),
    totalValid,
    totalInvalid,
    totalEntered,
    reconStatus: summary.reconciliation.status,
    breakingBannerText: clampString(state.projector.breakingBannerText, 200),
    breakingBannerActive: Boolean(state.projector.breakingBannerActive),
    theme: state.projector.themeOverride || state.theme,
    candidates: safeCandidates,
    invalidCounts: safeInvalidCounts,
    lastPulseCandidate: clampString(state.lastPulseCandidate ?? '', 120),
  };
}

export function getLivePayloadFingerprint(data: LiveSessionData): string {
  return JSON.stringify(data);
}

export function mergeLiveSessionIntoElectionState(
  base: ElectionState,
  live: LiveSessionData
): ElectionState {
  const ballots: ElectionState['ballots'] = [];
  const baseTs = Date.now();
  let seq = 0;

  for (const c of live.candidates) {
    const safeVotes = clampInt(c.votes, 0, 5000);
    for (let i = 0; i < safeVotes; i += 1) {
      ballots.push({
        id: `cloud-v-${seq++}`,
        round: live.currentRound,
        type: 'valid',
        candidateName: c.name,
        timestamp: baseTs,
      });
    }
  }

  for (const [catId, countRaw] of Object.entries(live.invalidCounts) as Array<
    [InvalidCategoryId, number]
  >) {
    const safeCount = clampInt(countRaw, 0, 5000);
    for (let i = 0; i < safeCount; i += 1) {
      ballots.push({
        id: `cloud-i-${seq++}`,
        round: live.currentRound,
        type: 'invalid',
        candidateName: '',
        invalidCategoryId: catId,
        timestamp: baseTs,
      });
    }
  }

  return {
    ...base,
    currentRound: live.currentRound,
    ballots,
    theme: live.theme,
    lastPulseCandidate: live.lastPulseCandidate || null,
    lastPulseAt: live.lastPulseCandidate ? baseTs : base.lastPulseAt,
    admin: {
      ...base.admin,
      dptTotal: live.dptTotal >= 0 ? String(live.dptTotal) : '',
      dptPresent: live.dptPresent >= 0 ? String(live.dptPresent) : '',
      physicalBallotsInBox:
        live.physicalInBox >= 0 ? String(live.physicalInBox) : '',
    },
    projector: {
      ...base.projector,
      isFrozen: live.isFrozen,
      breakingBannerText: live.breakingBannerText,
      breakingBannerActive: live.breakingBannerActive,
    },
    tieResolution: {
      ...base.tieResolution,
      mode: live.tieMode,
      isLocked: live.isLocked,
      winnerName: live.winnerName,
      decidedAtText: live.decidedAtText,
    },
  };
}

