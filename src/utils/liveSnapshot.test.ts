import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialElectionState } from '../constants/electionRules';
import {
  buildLiveSessionPayload,
  buildLiveShareUrl,
  generateLiveSessionId,
  getLivePayloadFingerprint,
  getLiveViewerRouteFromLocation,
  getProjectorSessionIdFromLocation,
  isValidLiveSessionId,
  mergeLiveSessionIntoElectionState,
} from './liveSnapshot';
import { computeTallySummary } from './tally';

test('generateLiveSessionId returns valid Firestore-safe IDs', () => {
  const id = generateLiveSessionId();
  assert.equal(isValidLiveSessionId(id), true);
  assert.ok(id.startsWith('rt04-'));
  assert.equal(isValidLiveSessionId('abc'), false);
  assert.equal(isValidLiveSessionId('../bad$id'), false);
  assert.equal(isValidLiveSessionId('x'.repeat(65)), false);
});

test('getLiveViewerRouteFromLocation parses live route safely', () => {
  assert.deepEqual(getLiveViewerRouteFromLocation('?view=live&session=rt04-abc12345'), {
    isLiveViewer: true,
    sessionId: 'rt04-abc12345',
  });
  assert.deepEqual(getLiveViewerRouteFromLocation('?view=live&session=bad'), {
    isLiveViewer: true,
    sessionId: null,
  });
  assert.deepEqual(getLiveViewerRouteFromLocation('?view=projector'), {
    isLiveViewer: false,
    sessionId: null,
  });
});

test('buildLiveSessionPayload strips PII/photos and enforces bounds & math invariant', () => {
  const state = createInitialElectionState();
  state.admin.winnerNik = '3374010101900001';
  state.admin.winnerAddress = 'Jl. Rahasia No. 1';
  state.admin.witness1Name = 'Saksi Rahasia';
  state.candidatePhotos = { 'Budi Santoso': 'data:image/jpeg;base64,HUGEBLOB' };
  state.admin.dptTotal = '100';
  state.admin.dptPresent = '2';
  state.admin.physicalBallotsInBox = '2';
  state.projector.breakingBannerText = 'B'.repeat(500);
  state.projector.breakingBannerActive = true;
  state.ballots = [
    {
      id: 'b1',
      round: 1,
      type: 'valid',
      candidateName: 'Budi Santoso',
      timestamp: 1000,
    },
    {
      id: 'b2',
      round: 1,
      type: 'invalid',
      candidateName: '',
      invalidCategoryId: 'blank_or_scribbled',
      timestamp: 2000,
    },
  ];

  const summary = computeTallySummary(
    state.ballots,
    {},
    state.admin.dptTotal,
    state.admin.dptPresent,
    state.admin.physicalBallotsInBox
  );

  const payload = buildLiveSessionPayload('operator_uid_123', state, summary, true);
  assert.equal(payload.totalValid, 1);
  assert.equal(payload.totalInvalid, 1);
  assert.equal(payload.totalEntered, payload.totalValid + payload.totalInvalid);
  assert.equal(payload.breakingBannerText.length, 200);
  assert.equal(payload.reconStatus, 'matched');

  const serialized = JSON.stringify(payload);
  assert.equal(serialized.includes('3374010101900001'), false);
  assert.equal(serialized.includes('Jl. Rahasia'), false);
  assert.equal(serialized.includes('Saksi Rahasia'), false);
  assert.equal(serialized.includes('data:image/jpeg'), false);

  const fp1 = getLivePayloadFingerprint(payload);
  const fp2 = getLivePayloadFingerprint(
    buildLiveSessionPayload('operator_uid_123', state, summary, true)
  );
  assert.equal(fp1, fp2);
});

test('buildLiveShareUrl creates clean spectator phone URL', () => {
  const url = buildLiveShareUrl('rt04-xyz12345', 'https://example.com');
  assert.equal(url, 'https://example.com/?view=live&session=rt04-xyz12345');
});

test('getProjectorSessionIdFromLocation parses optional cloud fallback session ID', () => {
  assert.equal(
    getProjectorSessionIdFromLocation('?view=projector&session=rt04-abc12345'),
    'rt04-abc12345'
  );
  assert.equal(getProjectorSessionIdFromLocation('?view=projector'), null);
  assert.equal(getProjectorSessionIdFromLocation('?view=projector&session=bad'), null);
});

test('mergeLiveSessionIntoElectionState reconstructs accurate tally summary for ProjectorView', () => {
  const base = createInitialElectionState();
  const merged = mergeLiveSessionIntoElectionState(base, {
    ownerId: 'op_1',
    sessionActive: true,
    title: 'Pemilihan Ketua RT 04 RW 04 Ngabean',
    subtitle: 'Gunungpati',
    currentRound: 2,
    isFrozen: true,
    isLocked: false,
    winnerName: '',
    winnerVotes: 0,
    winnerPercent: 0,
    decidedAtText: '',
    tieMode: 'none',
    dptTotal: 50,
    dptPresent: 5,
    physicalInBox: 5,
    totalValid: 4,
    totalInvalid: 1,
    totalEntered: 5,
    reconStatus: 'matched',
    breakingBannerText: 'Uji banner',
    breakingBannerActive: true,
    theme: 'high-contrast',
    candidates: [
      { name: 'Budi Santoso', votes: 3, percentage: 75, rank: 1, isTiedLeader: false },
      { name: 'Slamet Widodo', votes: 1, percentage: 25, rank: 2, isTiedLeader: false },
    ],
    invalidCounts: {
      no_stamp_or_paraf: 1,
      blank_or_scribbled: 0,
      multiple_names: 0,
      tms_pasal4: 0,
      unreadable_or_ambiguous: 0,
      outside_runoff_finalists: 0,
    },
    lastPulseCandidate: 'Budi Santoso',
  });

  const summary = computeTallySummary(
    merged.ballots,
    {},
    merged.admin.dptTotal,
    merged.admin.dptPresent,
    merged.admin.physicalBallotsInBox
  );
  assert.equal(merged.currentRound, 2);
  assert.equal(merged.projector.isFrozen, true);
  assert.equal(merged.projector.breakingBannerActive, true);
  assert.equal(summary.reconciliation.totalValid, 4);
  assert.equal(summary.reconciliation.totalInvalid, 1);
  assert.equal(summary.reconciliation.status, 'matched');
  assert.equal(summary.candidates[0].name, 'Budi Santoso');
  assert.equal(summary.candidates[0].votes, 3);
});

