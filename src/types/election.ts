export type PeriodRuleMode = 'consecutive' | 'cumulative';

export type ThemeMode = 'studio-dark' | 'emerald-light' | 'high-contrast';

export type BroadcastViewMode =
  | 'scoreboard'
  | 'horserace'
  | 'tally-cards'
  | 'recap-table';

export type ScoreboardLayoutMode = 'podium-list' | 'full-list';

export type OperatorTab = 'tally' | 'log-witness' | 'admin-settings' | 'print-ba';

export type InvalidCategoryId =
  | 'no_stamp_or_paraf'
  | 'blank_or_scribbled'
  | 'multiple_names'
  | 'tms_pasal4'
  | 'unreadable_or_ambiguous'
  | 'outside_runoff_finalists';

export interface InvalidCategory {
  id: InvalidCategoryId;
  code: string;
  label: string;
  shortLabel: string;
  description: string;
  minRound: number;
}

export type RankDelta = 'up' | 'down' | 'new' | 'same';

export interface CandidateStat {
  name: string;
  votes: number;
  percentage: number;
  rank: number;
  isTiedLeader: boolean;
  rankDelta: RankDelta;
  lastVoteAt: number | null;
}

export interface BallotEntry {
  id: string;
  round: number;
  type: 'valid' | 'invalid';
  candidateName: string;
  invalidCategoryId?: InvalidCategoryId;
  note?: string;
  timestamp: number;
}

export interface RoundSnapshot {
  round: number;
  finalizedAt: number;
  totalValid: number;
  totalInvalid: number;
  ballots: BallotEntry[];
  previousRanks: Record<string, number>;
  tiedLeaders: string[];
  tieResolutionNote?: string;
}

export type VoterEligibilityStatus =
  | ''
  | 'eligible'
  | 'tms_non_rt04'
  | 'tms_contract'
  | 'tms_official_rw_lkk'
  | 'tms_two_periods';

export interface VoterRef {
  id: string;
  name: string;
  address: string;
  status: VoterEligibilityStatus;
  periodsServed: string;
  consecutivePeriods: string;
  note: string;
}

export interface AttendanceEntry {
  id: string;
  name: string;
  role: string;
  address: string;
  presenceStatus: '' | 'hadir' | 'izin' | 'wakil';
  signedAt: string;
}

export type SealEnvelopeCode =
  | 'Sampul A'
  | 'Sampul B'
  | 'Sampul C'
  | 'Sampul D'
  | 'Sampul E';

export interface EnvelopeRecord {
  code: SealEnvelopeCode;
  label: string;
  count: string;
  sealStatus: '' | 'tersegel' | 'belum_tersegel' | 'tidak_ada';
  note: string;
}

export interface AdminFormData {
  letterNumber: string;
  secretariatAddress: string;
  termPeriod: string;
  electionDate: string;
  startTime: string;
  endTime: string;
  location: string;
  dptTotal: string;
  dptPresent: string;
  physicalBallotsInBox: string;
  printedBallots: string;
  usedBallots: string;
  damagedBallots: string;
  remainingBallots: string;
  chairName: string;
  secretaryName: string;
  member1Name: string;
  member2Name: string;
  member3Name: string;
  rwRepresentativeName: string;
  rwRepresentativeRole: string;
  rwChecks: {
    boxSealedBeforeOpen: boolean;
    ballotsStampedAndSigned: boolean;
    openAndTransparentCount: boolean;
    reconciliationMatched: boolean;
  };
  rwObjectionNote: string;
  witness1Name: string;
  witness2Name: string;
  witness3Name: string;
  winnerNik: string;
  winnerAddress: string;
  copiesCount: string;
  signDate: string;
  rwChairName: string;
  lurahName: string;
  lurahNip: string;
  envelopes: Record<SealEnvelopeCode, EnvelopeRecord>;
}

export interface ProjectorConfig {
  viewMode: BroadcastViewMode;
  scoreboardLayout: ScoreboardLayoutMode;
  showPercentages: boolean;
  showMiniTallyDots: boolean;
  showKpiStrip: boolean;
  showTicker: boolean;
  fontScale: 'normal' | 'large' | 'xlarge';
  themeOverride: '' | ThemeMode;
  isFrozen: boolean;
  breakingBannerText: string;
  breakingBannerActive: boolean;
  showWinnerStage: boolean;
  confettiEnabled: boolean;
}

export interface TieResolution {
  mode:
    | 'none'
    | 'single'
    | 'transferred_to_second'
    | 'musyawarah_mufakat'
    | 'runoff_active';
  winnerName: string;
  runnerUpName: string;
  transferredReason: string;
  consensusNote: string;
  decidedAtText: string;
  isLocked: boolean;
}

export interface ElectionState {
  currentRound: number;
  runoffFinalists: string[];
  ballots: BallotEntry[];
  previousRanks: Record<string, number>;
  archivedRounds: RoundSnapshot[];
  witnessConsensusNotes: string;
  votersRef: VoterRef[];
  attendance: AttendanceEntry[];
  candidatePhotos: Record<string, string>;
  periodRuleMode: PeriodRuleMode;
  theme: ThemeMode;
  audioMuted: boolean;
  admin: AdminFormData;
  projector: ProjectorConfig;
  tieResolution: TieResolution;
  lastPulseCandidate: string | null;
  lastPulseAt: number | null;
}

export interface ScreenDetailed {
  availLeft: number;
  availTop: number;
  availWidth: number;
  availHeight: number;
  left: number;
  top: number;
  width: number;
  height: number;
  isPrimary: boolean;
  isInternal: boolean;
  label: string;
}

export interface ScreenDetails {
  screens: ScreenDetailed[];
  currentScreen: ScreenDetailed;
}

declare global {
  interface Window {
    getScreenDetails?: () => Promise<ScreenDetails>;
  }
}
