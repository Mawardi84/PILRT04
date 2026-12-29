import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkPasal4Eligibility,
  computeTallySummary,
  mergeCandidateNames,
  removeLastValidBallotForCandidate,
} from './tally';
import type { BallotEntry, VoterRef } from '../types/election';

test('computeTallySummary handles empty initial state without NaN or false mismatch', () => {
  const summary = computeTallySummary([], {}, '', '', '');
  assert.equal(summary.candidates.length, 0);
  assert.equal(summary.isTiedAtTop, false);
  assert.equal(summary.reconciliation.dptTotal, null);
  assert.equal(summary.reconciliation.remainingDpt, null);
  assert.equal(summary.reconciliation.turnoutPercent, null);
  assert.equal(summary.reconciliation.status, 'unfilled');
  assert.equal(summary.reconciliation.statusLabel, 'Belum Diisi');
});

test('computeTallySummary detects top tie and marks all tied leaders', () => {
  const ballots: BallotEntry[] = [
    { id: '1', round: 1, type: 'valid', candidateName: 'Bambang', timestamp: 100 },
    { id: '2', round: 1, type: 'valid', candidateName: 'Hendra', timestamp: 200 },
    { id: '3', round: 1, type: 'valid', candidateName: 'bambang', timestamp: 300 },
    { id: '4', round: 1, type: 'valid', candidateName: 'Hendra', timestamp: 400 },
    { id: '5', round: 1, type: 'valid', candidateName: 'Agus', timestamp: 500 },
    { id: '6', round: 1, type: 'invalid', candidateName: '', invalidCategoryId: 'blank_or_scribbled', timestamp: 600 },
  ];
  const summary = computeTallySummary(ballots, { Agus: 2 }, '10', '6', '6');

  assert.equal(summary.isTiedAtTop, true);
  assert.deepEqual(summary.tiedLeaders, ['Bambang', 'Hendra']);
  assert.equal(summary.candidates[0].rank, 1);
  assert.equal(summary.candidates[0].isTiedLeader, true);
  assert.equal(summary.candidates[1].rank, 1);
  assert.equal(summary.candidates[1].isTiedLeader, true);
  assert.equal(summary.candidates[2].rank, 3);
  assert.equal(summary.candidates[2].rankDelta, 'down');
  assert.equal(summary.duel.isTie, true);
  assert.equal(summary.reconciliation.status, 'matched');
  assert.equal(summary.reconciliation.remainingDpt, 4);
});

test('computeTallySummary computes head-to-head 50% threshold and reconciliation mismatch', () => {
  const ballots: BallotEntry[] = [
    { id: '1', round: 1, type: 'valid', candidateName: 'Bambang', timestamp: 100 },
    { id: '2', round: 1, type: 'valid', candidateName: 'Bambang', timestamp: 200 },
    { id: '3', round: 1, type: 'valid', candidateName: 'Bambang', timestamp: 300 },
    { id: '4', round: 1, type: 'valid', candidateName: 'Hendra', timestamp: 400 },
  ];
  const summary = computeTallySummary(ballots, {}, '10', '5', '4');

  assert.equal(summary.isTiedAtTop, false);
  assert.equal(summary.duel.first?.name, 'Bambang');
  assert.equal(summary.duel.firstReachedFiftyPercent, true);
  assert.equal(summary.duel.majorityThresholdVotes, 3);
  assert.equal(summary.duel.margin, 2);
  assert.equal(summary.reconciliation.status, 'mismatch');
});

test('checkPasal4Eligibility distinguishes consecutive vs cumulative period rules', () => {
  const refs: VoterRef[] = [
    {
      id: 'r1',
      name: 'Pak Budi',
      address: 'RT 04',
      status: 'eligible',
      periodsServed: '2',
      consecutivePeriods: '1',
      note: '',
    },
    {
      id: 'r2',
      name: 'Pak Rudi',
      address: 'RT 04',
      status: 'tms_contract',
      periodsServed: '0',
      consecutivePeriods: '0',
      note: '',
    },
  ];

  const consecutiveCheck = checkPasal4Eligibility('Pak Budi', refs, 'consecutive');
  assert.equal(consecutiveCheck.hasWarning, false);

  const cumulativeCheck = checkPasal4Eligibility('Pak Budi', refs, 'cumulative');
  assert.equal(cumulativeCheck.hasWarning, true);

  const contractCheck = checkPasal4Eligibility('pak rudi', refs, 'consecutive');
  assert.equal(contractCheck.hasWarning, true);
});

test('mergeCandidateNames consolidates misspelled candidate entries', () => {
  const ballots: BallotEntry[] = [
    { id: '1', round: 1, type: 'valid', candidateName: 'Pak Bambang', timestamp: 100 },
    { id: '2', round: 1, type: 'valid', candidateName: 'Bambang S.', timestamp: 200 },
    { id: '3', round: 1, type: 'invalid', candidateName: '', invalidCategoryId: 'multiple_names', timestamp: 300 },
  ];

  const merged = mergeCandidateNames(ballots, 'Pak Bambang', 'Bambang S.');
  assert.equal(merged[0].candidateName, 'Bambang S.');
  assert.equal(merged[1].candidateName, 'Bambang S.');
  assert.equal(merged[2].type, 'invalid');
});

test('removeLastValidBallotForCandidate removes only the latest valid ballot for the target candidate in current round', () => {
  const ballots: BallotEntry[] = [
    { id: 'r1-a', round: 1, type: 'valid', candidateName: 'Budi', timestamp: 100 },
    { id: 'r2-a', round: 2, type: 'valid', candidateName: 'Budi', timestamp: 200 },
    { id: 'r2-b', round: 2, type: 'valid', candidateName: 'Slamet', timestamp: 300 },
    { id: 'r2-c', round: 2, type: 'valid', candidateName: 'budi', timestamp: 400 },
  ];

  const firstRemoval = removeLastValidBallotForCandidate(ballots, 2, 'Budi');
  assert.equal(firstRemoval.removed, true);
  assert.deepEqual(
    firstRemoval.ballots.map((b) => b.id),
    ['r1-a', 'r2-a', 'r2-b']
  );

  const noMatch = removeLastValidBallotForCandidate(firstRemoval.ballots, 2, 'Tidak Ada');
  assert.equal(noMatch.removed, false);
  assert.equal(noMatch.ballots.length, 3);
});

