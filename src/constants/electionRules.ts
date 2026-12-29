import type {
  AdminFormData,
  ElectionState,
  EnvelopeRecord,
  InvalidCategory,
  ProjectorConfig,
  SealEnvelopeCode,
  TieResolution,
} from '../types/election';

export const STORAGE_KEY = 'pilrt04_ngabean_react_clean_v1';
export const BROADCAST_CHANNEL_NAME = 'pilrt04_ngabean_projector_sync_v1';

export const OFFICIAL_HEADER_LINES = [
  'PANITIA PEMILIHAN KETUA RT 04 RW 04 NGABEAN',
  'KELURAHAN GUNUNGPATI KECAMATAN GUNUNGPATI',
  'KOTA SEMARANG',
] as const;

export const INVALID_CATEGORIES: InvalidCategory[] = [
  {
    id: 'no_stamp_or_paraf',
    code: 'Pasal 5 (1)',
    label: 'Tidak ada stempel panitia atau paraf asli Ketua Panitia',
    shortLabel: 'Tanpa Stempel / Paraf',
    description: 'Surat suara tidak memiliki stempel resmi panitia dan/atau paraf asli Ketua Panitia.',
    minRound: 1,
  },
  {
    id: 'blank_or_scribbled',
    code: 'Pasal 5 (2)',
    label: 'Kertas suara kosong / dicoret-coret tanpa nama',
    shortLabel: 'Kosong / Coretan',
    description: 'Surat suara tidak ditulisi nama calon atau hanya berisi coretan.',
    minRound: 1,
  },
  {
    id: 'multiple_names',
    code: 'Pasal 5 (3)',
    label: 'Menulis lebih dari 1 nama calon',
    shortLabel: 'Lebih Dari 1 Nama',
    description: 'Pemilih menuliskan dua nama calon atau lebih pada satu lembar surat suara.',
    minRound: 1,
  },
  {
    id: 'tms_pasal4',
    code: 'Pasal 5 (4)',
    label: 'Nama TMS (luar KK/KTP RT 04, warga kontrak, pengurus inti RW/LKK, atau >= 2 periode)',
    shortLabel: 'Calon TMS Pasal 4',
    description: 'Nama calon tidak memenuhi syarat sesuai ketentuan Pasal 4 Tata Tertib Pemilihan.',
    minRound: 1,
  },
  {
    id: 'unreadable_or_ambiguous',
    code: 'Pasal 5 (5)',
    label: 'Tulisan tidak terbaca atau nama panggilan kembar/ambigu',
    shortLabel: 'Tidak Terbaca / Ambigu',
    description: 'Tulisan tidak dapat dibaca secara jelas atau menyebut panggilan kembar tanpa keterangan.',
    minRound: 1,
  },
  {
    id: 'outside_runoff_finalists',
    code: 'Pasal 5 (6)',
    label: 'Menuliskan nama di luar finalis calon seri (Putaran >= 2)',
    shortLabel: 'Di Luar Finalis Seri',
    description: 'Pada pemilihan ulang putaran lanjutan, suara hanya sah untuk finalis calon seri.',
    minRound: 2,
  },
];

export const ENVELOPE_DEFINITIONS: Array<{
  code: SealEnvelopeCode;
  label: string;
}> = [
  {
    code: 'Sampul A',
    label: 'Surat Suara Rusak / Salah Tulis / Batal Sebelum Masuk Kotak',
  },
  {
    code: 'Sampul B',
    label: 'Surat Suara Sisa / Cadangan Tidak Terpakai',
  },
  {
    code: 'Sampul C',
    label: 'Arsip Surat Suara Sah Hasil Penghitungan',
  },
  {
    code: 'Sampul D',
    label: 'Arsip Surat Suara Tidak Sah Hasil Penghitungan',
  },
  {
    code: 'Sampul E',
    label: 'Arsip Daftar Pemilih Tetap (DPT), Daftar Hadir & Berita Acara',
  },
];

export function createEmptyEnvelopes(): Record<SealEnvelopeCode, EnvelopeRecord> {
  return {
    'Sampul A': {
      code: 'Sampul A',
      label: ENVELOPE_DEFINITIONS[0].label,
      count: '',
      sealStatus: '',
      note: '',
    },
    'Sampul B': {
      code: 'Sampul B',
      label: ENVELOPE_DEFINITIONS[1].label,
      count: '',
      sealStatus: '',
      note: '',
    },
    'Sampul C': {
      code: 'Sampul C',
      label: ENVELOPE_DEFINITIONS[2].label,
      count: '',
      sealStatus: '',
      note: '',
    },
    'Sampul D': {
      code: 'Sampul D',
      label: ENVELOPE_DEFINITIONS[3].label,
      count: '',
      sealStatus: '',
      note: '',
    },
    'Sampul E': {
      code: 'Sampul E',
      label: ENVELOPE_DEFINITIONS[4].label,
      count: '',
      sealStatus: '',
      note: '',
    },
  };
}

export function createEmptyAdminFormData(): AdminFormData {
  return {
    letterNumber: '',
    secretariatAddress: '',
    termPeriod: '',
    electionDate: '',
    startTime: '',
    endTime: '',
    location: '',
    dptTotal: '',
    dptPresent: '',
    physicalBallotsInBox: '',
    printedBallots: '',
    usedBallots: '',
    damagedBallots: '',
    remainingBallots: '',
    chairName: '',
    secretaryName: '',
    member1Name: '',
    member2Name: '',
    member3Name: '',
    rwRepresentativeName: '',
    rwRepresentativeRole: '',
    rwChecks: {
      boxSealedBeforeOpen: false,
      ballotsStampedAndSigned: false,
      openAndTransparentCount: false,
      reconciliationMatched: false,
    },
    rwObjectionNote: '',
    witness1Name: '',
    witness2Name: '',
    witness3Name: '',
    winnerNik: '',
    winnerAddress: '',
    copiesCount: '',
    signDate: '',
    rwChairName: '',
    lurahName: '',
    lurahNip: '',
    envelopes: createEmptyEnvelopes(),
  };
}

export function createDefaultProjectorConfig(): ProjectorConfig {
  return {
    viewMode: 'scoreboard',
    scoreboardLayout: 'podium-list',
    showPercentages: true,
    showMiniTallyDots: true,
    showKpiStrip: true,
    showTicker: true,
    fontScale: 'normal',
    themeOverride: '',
    isFrozen: false,
    breakingBannerText: '',
    breakingBannerActive: false,
    showWinnerStage: true,
    confettiEnabled: true,
  };
}

export function createEmptyTieResolution(): TieResolution {
  return {
    mode: 'none',
    winnerName: '',
    runnerUpName: '',
    transferredReason: '',
    consensusNote: '',
    decidedAtText: '',
    isLocked: false,
  };
}

export function createInitialElectionState(): ElectionState {
  return {
    currentRound: 1,
    runoffFinalists: [],
    ballots: [],
    previousRanks: {},
    archivedRounds: [],
    witnessConsensusNotes: '',
    votersRef: [],
    attendance: [],
    candidatePhotos: {},
    periodRuleMode: 'consecutive',
    theme: 'studio-dark',
    audioMuted: false,
    admin: createEmptyAdminFormData(),
    projector: createDefaultProjectorConfig(),
    tieResolution: createEmptyTieResolution(),
    lastPulseCandidate: null,
    lastPulseAt: null,
  };
}
