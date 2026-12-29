import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeCsvCell,
  exportBallotsToCsv,
  importStateFromJson,
  sanitizeElectionState,
} from './storage';
import { createInitialElectionState } from '../constants/electionRules';

test('escapeCsvCell protects against formula injection and doubles quotes', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(escapeCsvCell('+123'), `"'+123"`);
  assert.equal(escapeCsvCell('-cmd'), `"'-cmd"`);
  assert.equal(escapeCsvCell('@evil'), `"'@evil"`);
  assert.equal(escapeCsvCell('Nama "Pak RT"'), `"Nama ""Pak RT"""`);
});

test('sanitizeElectionState safely recovers from malformed or partial inputs', () => {
  const fallback = sanitizeElectionState('invalid-json-shape');
  assert.equal(fallback.currentRound, 1);
  assert.equal(fallback.admin.dptTotal, '');
  assert.equal(fallback.ballots.length, 0);

  const importedNull = importStateFromJson('{bad json');
  assert.equal(importedNull, null);
});

test('exportBallotsToCsv outputs BOM and escaped rows', () => {
  const state = createInitialElectionState();
  state.ballots.push({
    id: 'b1',
    round: 1,
    type: 'valid',
    candidateName: '=Hendra',
    timestamp: 1700000000000,
  });
  const csv = exportBallotsToCsv(state);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes(`"'=Hendra"`));
});
