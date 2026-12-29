import { INVALID_CATEGORIES } from '../constants/electionRules';
import type {
  BallotEntry,
  CandidateStat,
  InvalidCategoryId,
  PeriodRuleMode,
  RankDelta,
  VoterRef,
} from '../types/election';

export interface DuelStats {
  first: CandidateStat | null;
  second: CandidateStat | null;
  isTie: boolean;
  margin: number;
  firstShareOfTopTwo: number;
  secondShareOfTopTwo: number;
  firstShareOfValid: number;
  secondShareOfValid: number;
  majorityThresholdVotes: number;
  firstReachedFiftyPercent: boolean;
}

export interface ReconciliationStats {
  totalValid: number;
  totalInvalid: number;
  totalEntered: number;
  dptTotal: number | null;
  dptPresent: number | null;
  physicalInBox: number | null;
  remainingDpt: number | null;
  turnoutPercent: number | null;
  status: 'unfilled' | 'matched' | 'mismatch';
  statusLabel: string;
}

export interface TallySummary {
  candidates: CandidateStat[];
  isTiedAtTop: boolean;
  tiedLeaders: string[];
  topVotes: number;
  duel: DuelStats;
  reconciliation: ReconciliationStats;
  invalidBreakdown: Record<InvalidCategoryId, number>;
}

export interface Pasal4Warning {
  hasWarning: boolean;
  reasons: string[];
  matchedRef: VoterRef | null;
}

export function normalizeCandidateName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

export function parseOptionalNonNegativeInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
    return null;
  }
  return parsed;
}

export function computeRankDelta(
  currentRank: number,
  previousRank: number | undefined
): RankDelta {
  if (previousRank === undefined) return 'new';
  if (currentRank < previousRank) return 'up';
  if (currentRank > previousRank) return 'down';
  return 'same';
}

export function computeTallySummary(
  ballots: BallotEntry[],
  previousRanks: Record<string, number>,
  dptTotalStr: string,
  dptPresentStr: string,
  physicalBallotsStr: string
): TallySummary {
  const validBallots = ballots.filter((b) => b.type === 'valid');
  const invalidBallots = ballots.filter((b) => b.type === 'invalid');

  const totalValid = validBallots.length;
  const totalInvalid = invalidBallots.length;
  const totalEntered = totalValid + totalInvalid;

  const invalidBreakdown = INVALID_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = 0;
      return acc;
    },
    {} as Record<InvalidCategoryId, number>
  );

  for (const b of invalidBallots) {
    if (b.invalidCategoryId && b.invalidCategoryId in invalidBreakdown) {
      invalidBreakdown[b.invalidCategoryId] += 1;
    }
  }

  // Group valid ballots by canonical lowercase name while preserving display casing
  const map = new Map<
    string,
    { name: string; votes: number; lastVoteAt: number | null }
  >();

  for (const b of validBallots) {
    const clean = normalizeCandidateName(b.candidateName);
    if (!clean) continue;
    const key = clean.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.votes += 1;
      existing.lastVoteAt =
        existing.lastVoteAt === null
          ? b.timestamp
          : Math.max(existing.lastVoteAt, b.timestamp);
    } else {
      map.set(key, {
        name: clean,
        votes: 1,
        lastVoteAt: b.timestamp,
      });
    }
  }

  const sortedRaw = Array.from(map.values()).sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes;
    return a.name.localeCompare(b.name, 'id');
  });

  const topVotes = sortedRaw.length > 0 ? sortedRaw[0].votes : 0;
  const topCandidates =
    topVotes > 0 ? sortedRaw.filter((c) => c.votes === topVotes) : [];
  const isTiedAtTop = topCandidates.length > 1;
  const tiedLeaders = topCandidates.map((c) => c.name);

  let currentRank = 0;
  let lastVotes = -1;

  const candidates: CandidateStat[] = sortedRaw.map((entry, idx) => {
    if (entry.votes !== lastVotes) {
      currentRank = idx + 1;
      lastVotes = entry.votes;
    }
    const percentage =
      totalValid > 0 ? Number(((entry.votes / totalValid) * 100).toFixed(1)) : 0;
    const isTiedLeader = isTiedAtTop && entry.votes === topVotes;
    const prevRank = previousRanks[entry.name];

    return {
      name: entry.name,
      votes: entry.votes,
      percentage,
      rank: currentRank,
      isTiedLeader,
      rankDelta: computeRankDelta(currentRank, prevRank),
      lastVoteAt: entry.lastVoteAt,
    };
  });

  // Head-to-head duel (#1 vs #2)
  const first = candidates[0] ?? null;
  const second = candidates[1] ?? null;
  const topTwoSum = (first?.votes ?? 0) + (second?.votes ?? 0);
  const margin = first && second ? first.votes - second.votes : first ? first.votes : 0;
  const isDuelTie =
    first !== null && second !== null && first.votes > 0 && first.votes === second.votes;
  const majorityThresholdVotes = totalValid > 0 ? Math.floor(totalValid / 2) + 1 : 0;

  const duel: DuelStats = {
    first,
    second,
    isTie: isDuelTie,
    margin,
    firstShareOfTopTwo:
      topTwoSum > 0 && first ? Number(((first.votes / topTwoSum) * 100).toFixed(1)) : 0,
    secondShareOfTopTwo:
      topTwoSum > 0 && second ? Number(((second.votes / topTwoSum) * 100).toFixed(1)) : 0,
    firstShareOfValid: first?.percentage ?? 0,
    secondShareOfValid: second?.percentage ?? 0,
    majorityThresholdVotes,
    firstReachedFiftyPercent:
      first !== null && totalValid > 0 && first.votes > totalValid / 2,
  };

  // Reconciliation
  const dptTotal = parseOptionalNonNegativeInt(dptTotalStr);
  const dptPresent = parseOptionalNonNegativeInt(dptPresentStr);
  const physicalInBox = parseOptionalNonNegativeInt(physicalBallotsStr);

  const remainingDpt =
    dptTotal !== null ? Math.max(0, dptTotal - totalEntered) : null;
  const turnoutPercent =
    dptTotal !== null && dptTotal > 0
      ? Number(((totalEntered / dptTotal) * 100).toFixed(1))
      : null;

  let status: ReconciliationStats['status'] = 'unfilled';
  let statusLabel = 'Belum Diisi';

  if (physicalInBox !== null && dptPresent !== null) {
    if (totalEntered === physicalInBox && physicalInBox === dptPresent) {
      status = 'matched';
      statusLabel = 'Cocok';
    } else {
      status = 'mismatch';
      statusLabel = 'Selisih';
    }
  } else if (physicalInBox !== null || dptPresent !== null) {
    const compareTarget = physicalInBox ?? dptPresent ?? 0;
    if (totalEntered === compareTarget) {
      status = 'unfilled';
      statusLabel = 'Sebagian Terisi';
    } else {
      status = 'mismatch';
      statusLabel = 'Selisih';
    }
  }

  return {
    candidates,
    isTiedAtTop,
    tiedLeaders,
    topVotes,
    duel,
    reconciliation: {
      totalValid,
      totalInvalid,
      totalEntered,
      dptTotal,
      dptPresent,
      physicalInBox,
      remainingDpt,
      turnoutPercent,
      status,
      statusLabel,
    },
    invalidBreakdown,
  };
}

export function buildRanksMap(candidates: CandidateStat[]): Record<string, number> {
  const ranks: Record<string, number> = {};
  for (const c of candidates) {
    ranks[c.name] = c.rank;
  }
  return ranks;
}

export function checkPasal4Eligibility(
  candidateName: string,
  votersRef: VoterRef[],
  periodRuleMode: PeriodRuleMode
): Pasal4Warning {
  const clean = normalizeCandidateName(candidateName).toLowerCase();
  if (!clean) {
    return { hasWarning: false, reasons: [], matchedRef: null };
  }

  const matched = votersRef.find(
    (v) => normalizeCandidateName(v.name).toLowerCase() === clean
  );
  if (!matched) {
    return { hasWarning: false, reasons: [], matchedRef: null };
  }

  const reasons: string[] = [];

  if (matched.status === 'tms_non_rt04') {
    reasons.push('Bukan ber-KK/KTP RT 04 RW 04 & domisili aktif (Pasal 4).');
  } else if (matched.status === 'tms_contract') {
    reasons.push(
      'Warga kontrak / luar domisili: boleh memilih namun TMS dicalonkan (Pasal 4).'
    );
  } else if (matched.status === 'tms_official_rw_lkk') {
    reasons.push('Sedang menjabat pengurus inti RW 04 / Kelurahan / LKK lain (Pasal 4).');
  } else if (matched.status === 'tms_two_periods') {
    reasons.push('Sudah menjabat Ketua RT >= 2 periode (Pasal 4).');
  }

  const totalPeriods = parseOptionalNonNegativeInt(matched.periodsServed) ?? 0;
  const consecutive = parseOptionalNonNegativeInt(matched.consecutivePeriods) ?? 0;

  if (periodRuleMode === 'consecutive' && consecutive >= 2) {
    const msg = `Sudah menjabat ${consecutive} periode berturut-turut (batas maksimal 2 periode berturut-turut).`;
    if (!reasons.includes(msg) && matched.status !== 'tms_two_periods') {
      reasons.push(msg);
    }
  } else if (periodRuleMode === 'cumulative' && totalPeriods >= 2) {
    const msg = `Sudah menjabat ${totalPeriods} periode (aturan kumulatif: berturut-turut maupun tidak berturut-turut).`;
    if (!reasons.includes(msg) && matched.status !== 'tms_two_periods') {
      reasons.push(msg);
    }
  }

  return {
    hasWarning: reasons.length > 0,
    reasons,
    matchedRef: matched,
  };
}

export function mergeCandidateNames(
  ballots: BallotEntry[],
  sourceName: string,
  targetName: string
): BallotEntry[] {
  const sourceKey = normalizeCandidateName(sourceName).toLowerCase();
  const cleanTarget = normalizeCandidateName(targetName);
  if (!sourceKey || !cleanTarget) return ballots;

  return ballots.map((entry) => {
    if (entry.type !== 'valid') return entry;
    const currentKey = normalizeCandidateName(entry.candidateName).toLowerCase();
    if (currentKey === sourceKey) {
      return {
        ...entry,
        candidateName: cleanTarget,
      };
    }
    return entry;
  });
}

export function removeLastValidBallotForCandidate(
  ballots: BallotEntry[],
  round: number,
  candidateName: string
): { ballots: BallotEntry[]; removed: boolean } {
  const targetKey = normalizeCandidateName(candidateName).toLowerCase();
  if (!targetKey) return { ballots, removed: false };

  for (let i = ballots.length - 1; i >= 0; i -= 1) {
    const entry = ballots[i];
    if (
      entry.round === round &&
      entry.type === 'valid' &&
      normalizeCandidateName(entry.candidateName).toLowerCase() === targetKey
    ) {
      return {
        ballots: [...ballots.slice(0, i), ...ballots.slice(i + 1)],
        removed: true,
      };
    }
  }

  return { ballots, removed: false };
}

