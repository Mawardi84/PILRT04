import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  DEMO_QUICK_COUNT_SEQUENCE,
  DEMO_TIE_SEQUENCE,
} from '../constants/demoData';
import {
  createEmptyAdminFormData,
  createEmptyTieResolution,
  createInitialElectionState,
} from '../constants/electionRules';
import type {
  AdminFormData,
  AttendanceEntry,
  BallotEntry,
  ElectionState,
  EnvelopeRecord,
  InvalidCategoryId,
  PeriodRuleMode,
  ProjectorConfig,
  SealEnvelopeCode,
  ThemeMode,
  VoterEligibilityStatus,
  VoterRef,
} from '../types/election';
import { playBroadcastChime } from '../utils/audio';
import { loadState, saveState } from '../utils/storage';
import { normalizePhotoKey } from '../utils/avatar';
import {
  buildRanksMap,
  computeTallySummary,
  mergeCandidateNames,
  normalizeCandidateName,
  removeLastValidBallotForCandidate,
} from '../utils/tally';

interface StoreState {
  election: ElectionState;
  undoStack: Array<{
    ballots: BallotEntry[];
    previousRanks: Record<string, number>;
    lastPulseCandidate: string | null;
    lastPulseAt: number | null;
  }>;
}

type Action =
  | { type: 'RECORD_VALID'; candidateName: string; note?: string; id: string; timestamp: number }
  | { type: 'RECORD_INVALID'; categoryId: InvalidCategoryId; note?: string; id: string; timestamp: number }
  | { type: 'REMOVE_LAST_VALID_FOR_CANDIDATE'; candidateName: string }
  | { type: 'DELETE_BALLOT'; ballotId: string }
  | { type: 'UNDO' }
  | { type: 'MERGE_NAMES'; sourceName: string; targetName: string }
  | { type: 'UPDATE_WITNESS_NOTES'; notes: string }
  | { type: 'ADD_VOTER_REF'; entry: VoterRef }
  | { type: 'DELETE_VOTER_REF'; id: string }
  | { type: 'IMPORT_VOTERS_REF'; entries: VoterRef[] }
  | { type: 'ADD_ATTENDANCE'; entry: AttendanceEntry }
  | { type: 'DELETE_ATTENDANCE'; id: string }
  | { type: 'UPDATE_ADMIN'; patch: Partial<AdminFormData> }
  | { type: 'UPDATE_ENVELOPE'; code: SealEnvelopeCode; patch: Partial<EnvelopeRecord> }
  | { type: 'UPDATE_PROJECTOR'; patch: Partial<ProjectorConfig> }
  | { type: 'SET_PERIOD_RULE_MODE'; mode: PeriodRuleMode }
  | { type: 'SET_THEME'; theme: ThemeMode }
  | { type: 'TOGGLE_AUDIO_MUTE' }
  | { type: 'SET_CANDIDATE_PHOTO'; candidateName: string; dataUrl: string }
  | { type: 'REMOVE_CANDIDATE_PHOTO'; candidateName: string }
  | {
      type: 'LOCK_SINGLE_WINNER';
      winnerName: string;
      runnerUpName: string;
      transferredToSecond: boolean;
      transferredReason: string;
    }
  | {
      type: 'RESOLVE_TIE_CONSENSUS';
      winnerName: string;
      consensusNote: string;
      decidedAtText: string;
    }
  | { type: 'START_RUNOFF_ROUND'; finalists: string[]; finalizedAt: number }
  | { type: 'UNLOCK_WINNER' }
  | { type: 'CLEAR_ADMIN_ONLY' }
  | { type: 'RESET_ALL_DATA' }
  | { type: 'IMPORT_FULL_STATE'; state: ElectionState }
  | {
      type: 'APPLY_SIM_SETUP';
      dptTotal: string;
      dptPresent: string;
      physicalBallotsInBox: string;
      votersRef: VoterRef[];
    }
  | { type: 'SYNC_FROM_EXTERNAL'; state: ElectionState };

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function pushUndo(state: StoreState): StoreState['undoStack'] {
  const snapshot = {
    ballots: state.election.ballots,
    previousRanks: state.election.previousRanks,
    lastPulseCandidate: state.election.lastPulseCandidate,
    lastPulseAt: state.election.lastPulseAt,
  };
  return [...state.undoStack.slice(-39), snapshot];
}

function reducer(state: StoreState, action: Action): StoreState {
  const el = state.election;

  switch (action.type) {
    case 'RECORD_VALID': {
      const cleanName = normalizeCandidateName(action.candidateName);
      if (!cleanName) return state;

      const prevSummary = computeTallySummary(
        el.ballots,
        el.previousRanks,
        el.admin.dptTotal,
        el.admin.dptPresent,
        el.admin.physicalBallotsInBox
      );
      const prevRanks = buildRanksMap(prevSummary.candidates);

      const newBallot: BallotEntry = {
        id: action.id,
        round: el.currentRound,
        type: 'valid',
        candidateName: cleanName,
        note: action.note,
        timestamp: action.timestamp,
      };

      return {
        undoStack: pushUndo(state),
        election: {
          ...el,
          ballots: [...el.ballots, newBallot],
          previousRanks: prevRanks,
          lastPulseCandidate: cleanName,
          lastPulseAt: action.timestamp,
        },
      };
    }

    case 'RECORD_INVALID': {
      const newBallot: BallotEntry = {
        id: action.id,
        round: el.currentRound,
        type: 'invalid',
        candidateName: '',
        invalidCategoryId: action.categoryId,
        note: action.note,
        timestamp: action.timestamp,
      };

      return {
        undoStack: pushUndo(state),
        election: {
          ...el,
          ballots: [...el.ballots, newBallot],
          lastPulseCandidate: null,
          lastPulseAt: action.timestamp,
        },
      };
    }

    case 'REMOVE_LAST_VALID_FOR_CANDIDATE': {
      const prevSummary = computeTallySummary(
        el.ballots,
        el.previousRanks,
        el.admin.dptTotal,
        el.admin.dptPresent,
        el.admin.physicalBallotsInBox
      );
      const prevRanks = buildRanksMap(prevSummary.candidates);
      const { ballots: nextBallots, removed } = removeLastValidBallotForCandidate(
        el.ballots,
        el.currentRound,
        action.candidateName
      );
      if (!removed) return state;

      return {
        undoStack: pushUndo(state),
        election: {
          ...el,
          ballots: nextBallots,
          previousRanks: prevRanks,
          lastPulseCandidate: null,
          lastPulseAt: null,
        },
      };
    }

    case 'DELETE_BALLOT': {
      const nextBallots = el.ballots.filter((b) => b.id !== action.ballotId);
      if (nextBallots.length === el.ballots.length) return state;

      return {
        undoStack: pushUndo(state),
        election: {
          ...el,
          ballots: nextBallots,
          lastPulseCandidate: null,
          lastPulseAt: null,
        },
      };
    }

    case 'UNDO': {
      if (state.undoStack.length === 0) return state;
      const last = state.undoStack[state.undoStack.length - 1];
      return {
        undoStack: state.undoStack.slice(0, -1),
        election: {
          ...el,
          ballots: last.ballots,
          previousRanks: last.previousRanks,
          lastPulseCandidate: last.lastPulseCandidate,
          lastPulseAt: last.lastPulseAt,
        },
      };
    }

    case 'MERGE_NAMES': {
      const nextBallots = mergeCandidateNames(
        el.ballots,
        action.sourceName,
        action.targetName
      );
      const srcKey = normalizePhotoKey(action.sourceName);
      const tgtKey = normalizePhotoKey(action.targetName);
      let nextPhotos = el.candidatePhotos;
      if (el.candidatePhotos[srcKey] && !el.candidatePhotos[tgtKey]) {
        nextPhotos = {
          ...el.candidatePhotos,
          [tgtKey]: el.candidatePhotos[srcKey],
        };
      }
      return {
        undoStack: pushUndo(state),
        election: {
          ...el,
          ballots: nextBallots,
          candidatePhotos: nextPhotos,
        },
      };
    }

    case 'SET_CANDIDATE_PHOTO': {
      const key = normalizePhotoKey(action.candidateName);
      if (!key || !/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(action.dataUrl)) {
        return state;
      }
      return {
        ...state,
        election: {
          ...el,
          candidatePhotos: {
            ...el.candidatePhotos,
            [key]: action.dataUrl,
          },
        },
      };
    }

    case 'REMOVE_CANDIDATE_PHOTO': {
      const key = normalizePhotoKey(action.candidateName);
      if (!key || !(key in el.candidatePhotos)) return state;
      const nextPhotos = { ...el.candidatePhotos };
      delete nextPhotos[key];
      return {
        ...state,
        election: {
          ...el,
          candidatePhotos: nextPhotos,
        },
      };
    }

    case 'UPDATE_WITNESS_NOTES':
      return {
        ...state,
        election: { ...el, witnessConsensusNotes: action.notes },
      };

    case 'ADD_VOTER_REF':
      return {
        ...state,
        election: { ...el, votersRef: [...el.votersRef, action.entry] },
      };

    case 'DELETE_VOTER_REF':
      return {
        ...state,
        election: {
          ...el,
          votersRef: el.votersRef.filter((v) => v.id !== action.id),
        },
      };

    case 'IMPORT_VOTERS_REF':
      return {
        ...state,
        election: {
          ...el,
          votersRef: [...el.votersRef, ...action.entries],
        },
      };

    case 'ADD_ATTENDANCE':
      return {
        ...state,
        election: { ...el, attendance: [...el.attendance, action.entry] },
      };

    case 'DELETE_ATTENDANCE':
      return {
        ...state,
        election: {
          ...el,
          attendance: el.attendance.filter((a) => a.id !== action.id),
        },
      };

    case 'UPDATE_ADMIN':
      return {
        ...state,
        election: {
          ...el,
          admin: {
            ...el.admin,
            ...action.patch,
            rwChecks: action.patch.rwChecks
              ? { ...el.admin.rwChecks, ...action.patch.rwChecks }
              : el.admin.rwChecks,
          },
        },
      };

    case 'UPDATE_ENVELOPE':
      return {
        ...state,
        election: {
          ...el,
          admin: {
            ...el.admin,
            envelopes: {
              ...el.admin.envelopes,
              [action.code]: {
                ...el.admin.envelopes[action.code],
                ...action.patch,
              },
            },
          },
        },
      };

    case 'UPDATE_PROJECTOR':
      return {
        ...state,
        election: {
          ...el,
          projector: { ...el.projector, ...action.patch },
        },
      };

    case 'SET_PERIOD_RULE_MODE':
      return {
        ...state,
        election: { ...el, periodRuleMode: action.mode },
      };

    case 'SET_THEME':
      return {
        ...state,
        election: { ...el, theme: action.theme },
      };

    case 'TOGGLE_AUDIO_MUTE':
      return {
        ...state,
        election: { ...el, audioMuted: !el.audioMuted },
      };

    case 'LOCK_SINGLE_WINNER':
      return {
        ...state,
        election: {
          ...el,
          projector: {
            ...el.projector,
            showWinnerStage: true,
          },
          tieResolution: {
            mode: action.transferredToSecond ? 'transferred_to_second' : 'single',
            winnerName: action.winnerName,
            runnerUpName: action.runnerUpName,
            transferredReason: action.transferredReason,
            consensusNote: '',
            decidedAtText: new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            }),
            isLocked: true,
          },
        },
      };

    case 'RESOLVE_TIE_CONSENSUS':
      return {
        ...state,
        election: {
          ...el,
          projector: {
            ...el.projector,
            showWinnerStage: true,
          },
          tieResolution: {
            mode: 'musyawarah_mufakat',
            winnerName: action.winnerName,
            runnerUpName: '',
            transferredReason: '',
            consensusNote: action.consensusNote,
            decidedAtText: action.decidedAtText,
            isLocked: true,
          },
        },
      };

    case 'START_RUNOFF_ROUND': {
      const currentSummary = computeTallySummary(
        el.ballots,
        el.previousRanks,
        el.admin.dptTotal,
        el.admin.dptPresent,
        el.admin.physicalBallotsInBox
      );
      const snapshot = {
        round: el.currentRound,
        finalizedAt: action.finalizedAt,
        totalValid: currentSummary.reconciliation.totalValid,
        totalInvalid: currentSummary.reconciliation.totalInvalid,
        ballots: el.ballots,
        previousRanks: el.previousRanks,
        tiedLeaders: action.finalists,
        tieResolutionNote: `Suara seri teratas (${action.finalists.join(', ')}), dilanjutkan ke Putaran ${el.currentRound + 1}.`,
      };

      return {
        undoStack: [],
        election: {
          ...el,
          currentRound: el.currentRound + 1,
          runoffFinalists: action.finalists,
          ballots: [],
          previousRanks: {},
          archivedRounds: [...el.archivedRounds, snapshot],
          admin: {
            ...el.admin,
            dptPresent: '',
            physicalBallotsInBox: '',
          },
          tieResolution: createEmptyTieResolution(),
          lastPulseCandidate: null,
          lastPulseAt: null,
        },
      };
    }

    case 'UNLOCK_WINNER':
      return {
        ...state,
        election: {
          ...el,
          tieResolution: createEmptyTieResolution(),
        },
      };

    case 'CLEAR_ADMIN_ONLY':
      return {
        ...state,
        election: {
          ...el,
          admin: createEmptyAdminFormData(),
        },
      };

    case 'RESET_ALL_DATA':
      return {
        undoStack: [],
        election: createInitialElectionState(),
      };

    case 'IMPORT_FULL_STATE':
      return {
        undoStack: [],
        election: action.state,
      };

    case 'APPLY_SIM_SETUP':
      return {
        undoStack: [],
        election: {
          ...createInitialElectionState(),
          theme: el.theme,
          audioMuted: el.audioMuted,
          periodRuleMode: el.periodRuleMode,
          projector: el.projector,
          votersRef: action.votersRef,
          candidatePhotos: el.candidatePhotos,
          admin: {
            ...createEmptyAdminFormData(),
            dptTotal: action.dptTotal,
            dptPresent: action.dptPresent,
            physicalBallotsInBox: action.physicalBallotsInBox,
          },
        },
      };

    case 'SYNC_FROM_EXTERNAL':
      return {
        ...state,
        election: action.state,
      };

    default:
      return state;
  }
}

export function parseVotersCsvOrTsv(rawText: string): VoterRef[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const results: VoterRef[] = [];

  for (const line of lines) {
    const delimiter = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
    const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    const name = cols[0] ?? '';
    if (!name || name.toLowerCase() === 'nama') continue;
    const address = cols[1] ?? '';
    const statusRaw = (cols[2] ?? '').toLowerCase();
    let status: VoterEligibilityStatus = 'eligible';
    if (statusRaw.includes('kontrak')) status = 'tms_contract';
    else if (statusRaw.includes('non') || statusRaw.includes('luar')) status = 'tms_non_rt04';
    else if (statusRaw.includes('rw') || statusRaw.includes('lkk') || statusRaw.includes('pengurus'))
      status = 'tms_official_rw_lkk';
    else if (statusRaw.includes('2') || statusRaw.includes('periode')) status = 'tms_two_periods';
    else if (statusRaw === '') status = 'eligible';

    const periodsServed = cols[3] ?? '';
    const consecutivePeriods = cols[4] ?? '';
    const note = cols[5] ?? '';

    results.push({
      id: makeId('ref'),
      name,
      address,
      status,
      periodsServed,
      consecutivePeriods,
      note,
    });
  }

  return results;
}

export function useElectionStore(readOnlyStorageMode = false) {
  const [store, dispatch] = useReducer(reducer, undefined, () => ({
    election: loadState(),
    undoStack: [],
  }));

  const [viewingRound, setViewingRound] = useState<number>(store.election.currentRound);
  const [simRunning, setSimRunning] = useState<'idle' | 'quick' | 'tie'>('idle');
  const simTimerRef = useRef<number | null>(null);
  const audioMutedRef = useRef(store.election.audioMuted);
  audioMutedRef.current = store.election.audioMuted;

  useEffect(() => {
    setViewingRound(store.election.currentRound);
  }, [store.election.currentRound]);

  useEffect(() => {
    if (!readOnlyStorageMode) {
      saveState(store.election);
    }
  }, [store.election, readOnlyStorageMode]);

  const stopSimulation = useCallback(() => {
    if (simTimerRef.current !== null) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    setSimRunning('idle');
  }, []);

  useEffect(() => {
    return () => {
      if (simTimerRef.current !== null) {
        window.clearInterval(simTimerRef.current);
      }
    };
  }, []);

  const recordValidBallot = useCallback(
    (candidateName: string, note?: string) => {
      const clean = normalizeCandidateName(candidateName);
      if (!clean) return;
      dispatch({
        type: 'RECORD_VALID',
        candidateName: clean,
        note,
        id: makeId('b'),
        timestamp: Date.now(),
      });
      playBroadcastChime('sah', audioMutedRef.current);
    },
    []
  );

  const recordInvalidBallot = useCallback(
    (categoryId: InvalidCategoryId, note?: string) => {
      dispatch({
        type: 'RECORD_INVALID',
        categoryId,
        note,
        id: makeId('b'),
        timestamp: Date.now(),
      });
      playBroadcastChime('tidakSah', audioMutedRef.current);
    },
    []
  );

  const startSimulation = useCallback(
    (mode: 'quick' | 'tie') => {
      stopSimulation();
      const dataset =
        mode === 'quick' ? DEMO_QUICK_COUNT_SEQUENCE : DEMO_TIE_SEQUENCE;

      dispatch({
        type: 'APPLY_SIM_SETUP',
        dptTotal: dataset.dptTotal,
        dptPresent: dataset.dptPresent,
        physicalBallotsInBox: dataset.physicalBallotsInBox,
        votersRef: dataset.votersRef,
      });
      setViewingRound(1);
      setSimRunning(mode);

      let index = 0;
      simTimerRef.current = window.setInterval(() => {
        if (index >= dataset.ballots.length) {
          if (simTimerRef.current !== null) {
            window.clearInterval(simTimerRef.current);
            simTimerRef.current = null;
          }
          setSimRunning('idle');
          if (mode === 'tie') {
            playBroadcastChime('seri', audioMutedRef.current);
          }
          return;
        }
        const item = dataset.ballots[index];
        index += 1;
        if (item.type === 'valid') {
          dispatch({
            type: 'RECORD_VALID',
            candidateName: item.candidateName,
            id: makeId('sim'),
            timestamp: Date.now(),
          });
          playBroadcastChime('sah', audioMutedRef.current);
        } else if (item.invalidCategoryId) {
          dispatch({
            type: 'RECORD_INVALID',
            categoryId: item.invalidCategoryId,
            id: makeId('sim'),
            timestamp: Date.now(),
          });
          playBroadcastChime('tidakSah', audioMutedRef.current);
        }
      }, 170);
    },
    [stopSimulation]
  );

  const activeRoundData = useMemo(() => {
    const isViewingArchive = viewingRound !== store.election.currentRound;
    if (!isViewingArchive) {
      return {
        isArchiveReadOnly: false,
        roundNumber: store.election.currentRound,
        ballots: store.election.ballots,
        previousRanks: store.election.previousRanks,
        archiveNote: '',
      };
    }

    const found = store.election.archivedRounds.find(
      (r) => r.round === viewingRound
    );
    if (!found) {
      return {
        isArchiveReadOnly: false,
        roundNumber: store.election.currentRound,
        ballots: store.election.ballots,
        previousRanks: store.election.previousRanks,
        archiveNote: '',
      };
    }

    return {
      isArchiveReadOnly: true,
      roundNumber: found.round,
      ballots: found.ballots,
      previousRanks: found.previousRanks,
      archiveNote: found.tieResolutionNote ?? '',
    };
  }, [viewingRound, store.election]);

  const currentSummary = useMemo(
    () =>
      computeTallySummary(
        activeRoundData.ballots,
        activeRoundData.previousRanks,
        store.election.admin.dptTotal,
        store.election.admin.dptPresent,
        store.election.admin.physicalBallotsInBox
      ),
    [
      activeRoundData,
      store.election.admin.dptTotal,
      store.election.admin.dptPresent,
      store.election.admin.physicalBallotsInBox,
    ]
  );

  const deleteBallot = useCallback((ballotId: string) => {
    dispatch({ type: 'DELETE_BALLOT', ballotId });
  }, []);

  const removeLastValidBallot = useCallback((candidateName: string) => {
    dispatch({ type: 'REMOVE_LAST_VALID_FOR_CANDIDATE', candidateName });
  }, []);

  const undoLastBallot = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, []);

  const mergeNames = useCallback((sourceName: string, targetName: string) => {
    dispatch({ type: 'MERGE_NAMES', sourceName, targetName });
  }, []);

  const updateWitnessNotes = useCallback((notes: string) => {
    dispatch({ type: 'UPDATE_WITNESS_NOTES', notes });
  }, []);

  const addVoterRef = useCallback((entry: Omit<VoterRef, 'id'>) => {
    dispatch({
      type: 'ADD_VOTER_REF',
      entry: { ...entry, id: makeId('ref') },
    });
  }, []);

  const deleteVoterRef = useCallback((id: string) => {
    dispatch({ type: 'DELETE_VOTER_REF', id });
  }, []);

  const importVotersCsv = useCallback((rawText: string) => {
    const entries = parseVotersCsvOrTsv(rawText);
    if (entries.length > 0) {
      dispatch({ type: 'IMPORT_VOTERS_REF', entries });
    }
    return entries.length;
  }, []);

  const addAttendance = useCallback((entry: Omit<AttendanceEntry, 'id'>) => {
    dispatch({
      type: 'ADD_ATTENDANCE',
      entry: { ...entry, id: makeId('att') },
    });
  }, []);

  const deleteAttendance = useCallback((id: string) => {
    dispatch({ type: 'DELETE_ATTENDANCE', id });
  }, []);

  const updateAdmin = useCallback((patch: Partial<AdminFormData>) => {
    dispatch({ type: 'UPDATE_ADMIN', patch });
  }, []);

  const updateEnvelope = useCallback(
    (code: SealEnvelopeCode, patch: Partial<EnvelopeRecord>) => {
      dispatch({ type: 'UPDATE_ENVELOPE', code, patch });
    },
    []
  );

  const updateProjector = useCallback((patch: Partial<ProjectorConfig>) => {
    dispatch({ type: 'UPDATE_PROJECTOR', patch });
  }, []);

  const setPeriodRuleMode = useCallback((mode: PeriodRuleMode) => {
    dispatch({ type: 'SET_PERIOD_RULE_MODE', mode });
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    dispatch({ type: 'SET_THEME', theme });
  }, []);

  const toggleAudioMuted = useCallback(() => {
    dispatch({ type: 'TOGGLE_AUDIO_MUTE' });
  }, []);

  const setCandidatePhoto = useCallback((candidateName: string, dataUrl: string) => {
    dispatch({ type: 'SET_CANDIDATE_PHOTO', candidateName, dataUrl });
  }, []);

  const removeCandidatePhoto = useCallback((candidateName: string) => {
    dispatch({ type: 'REMOVE_CANDIDATE_PHOTO', candidateName });
  }, []);

  const lockSingleWinner = useCallback(
    (
      winnerName: string,
      runnerUpName: string,
      transferredToSecond: boolean,
      transferredReason: string
    ) => {
      dispatch({
        type: 'LOCK_SINGLE_WINNER',
        winnerName,
        runnerUpName,
        transferredToSecond,
        transferredReason,
      });
      playBroadcastChime('winner', audioMutedRef.current);
    },
    []
  );

  const resolveTieConsensus = useCallback(
    (winnerName: string, consensusNote: string, decidedAtText: string) => {
      dispatch({
        type: 'RESOLVE_TIE_CONSENSUS',
        winnerName,
        consensusNote,
        decidedAtText,
      });
      playBroadcastChime('winner', audioMutedRef.current);
    },
    []
  );

  const startNextRunoffRound = useCallback((finalists: string[]) => {
    dispatch({
      type: 'START_RUNOFF_ROUND',
      finalists,
      finalizedAt: Date.now(),
    });
    playBroadcastChime('seri', audioMutedRef.current);
  }, []);

  const unlockWinner = useCallback(() => {
    dispatch({ type: 'UNLOCK_WINNER' });
  }, []);

  const clearAdminOnly = useCallback(() => {
    dispatch({ type: 'CLEAR_ADMIN_ONLY' });
  }, []);

  const resetAllData = useCallback(() => {
    stopSimulation();
    dispatch({ type: 'RESET_ALL_DATA' });
    setViewingRound(1);
  }, [stopSimulation]);

  const importFullState = useCallback(
    (nextState: ElectionState) => {
      stopSimulation();
      dispatch({ type: 'IMPORT_FULL_STATE', state: nextState });
      setViewingRound(nextState.currentRound);
    },
    [stopSimulation]
  );

  const syncFromExternal = useCallback((nextState: ElectionState) => {
    dispatch({ type: 'SYNC_FROM_EXTERNAL', state: nextState });
  }, []);

  return {
    state: store.election,
    canUndo: store.undoStack.length > 0,
    viewingRound,
    setViewingRound,
    activeRoundData,
    summary: currentSummary,
    simRunning,
    recordValidBallot,
    recordInvalidBallot,
    removeLastValidBallot,
    deleteBallot,
    undoLastBallot,
    mergeNames,
    updateWitnessNotes,
    addVoterRef,
    deleteVoterRef,
    importVotersCsv,
    addAttendance,
    deleteAttendance,
    updateAdmin,
    updateEnvelope,
    updateProjector,
    setPeriodRuleMode,
    setTheme,
    toggleAudioMuted,
    setCandidatePhoto,
    removeCandidatePhoto,
    lockSingleWinner,
    resolveTieConsensus,
    startNextRunoffRound,
    unlockWinner,
    clearAdminOnly,
    resetAllData,
    importFullState,
    startSimulation,
    stopSimulation,
    syncFromExternal,
  };
}
