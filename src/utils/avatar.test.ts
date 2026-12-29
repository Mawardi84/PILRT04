import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCandidateInitials,
  getCandidatePalette,
  lookupCandidatePhoto,
  normalizePhotoKey,
} from './avatar.ts';

test('getCandidateInitials strips honorific titles and picks 1-2 uppercase letters', () => {
  assert.equal(getCandidateInitials('Budi Santoso'), 'BS');
  assert.equal(getCandidateInitials('H. Ahmad Dahlan'), 'AD');
  assert.equal(getCandidateInitials('Pak Joko'), 'JO');
  assert.equal(getCandidateInitials('Sutrisno'), 'SU');
  assert.equal(getCandidateInitials('   '), '?');
});

test('getCandidatePalette is deterministic and case/whitespace insensitive', () => {
  const a = getCandidatePalette('Budi Santoso');
  const b = getCandidatePalette('  budi   santoso ');
  assert.deepEqual(a, b);
  assert.equal(normalizePhotoKey('  Budi   Santoso '), 'budi santoso');
});

test('lookupCandidatePhoto returns safe image data URLs only', () => {
  const sample = 'data:image/jpeg;base64,AAAA';
  const photos = {
    'budi santoso': sample,
    'bad user': 'javascript:alert(1)',
  };
  assert.equal(lookupCandidatePhoto(photos, 'Budi Santoso'), sample);
  assert.equal(lookupCandidatePhoto(photos, 'Bad User'), null);
  assert.equal(lookupCandidatePhoto(photos, 'Tidak Ada'), null);
});
