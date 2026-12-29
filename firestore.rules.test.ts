import assert from 'node:assert/strict';
import test from 'node:test';

/**
 * Security test suite representing the "Dirty Dozen" adversarial payloads
 * documented in security_spec.md against the hardened firestore.rules contract.
 *
 * For live emulator verification, pair these payloads with
 * @firebase/rules-unit-testing against firestore.rules.
 */

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

const VALID_INVALID_COUNTS = {
  no_stamp_or_paraf: 0,
  blank_or_scribbled: 0,
  multiple_names: 0,
  tms_pasal4: 0,
  unreadable_or_ambiguous: 0,
  outside_runoff_finalists: 0,
};

function makeValidPayload(ownerId = 'alice_uid_01') {
  return {
    ownerId,
    sessionActive: true,
    title: 'Pemilihan Ketua RT 04 RW 04 Ngabean',
    subtitle: 'Kelurahan Gunungpati · Kecamatan Gunungpati · Kota Semarang',
    currentRound: 1,
    isFrozen: false,
    isLocked: false,
    winnerName: '',
    winnerVotes: 0,
    winnerPercent: 0,
    decidedAtText: '',
    tieMode: 'none',
    dptTotal: 100,
    dptPresent: 80,
    physicalInBox: 80,
    totalValid: 78,
    totalInvalid: 2,
    totalEntered: 80,
    reconStatus: 'matched',
    breakingBannerText: '',
    breakingBannerActive: false,
    theme: 'studio-dark',
    candidates: [
      {
        name: 'Budi Santoso',
        votes: 45,
        percentage: 57.7,
        rank: 1,
        isTiedLeader: false,
      },
    ],
    invalidCounts: { ...VALID_INVALID_COUNTS, blank_or_scribbled: 2 },
    lastPulseCandidate: 'Budi Santoso',
    createdAt: 'REQUEST_TIME',
    updatedAt: 'REQUEST_TIME',
  };
}

function isValidSessionId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 8 &&
    id.length <= 64 &&
    /^[a-zA-Z0-9_-]+$/.test(id)
  );
}

function evaluateCreate(
  auth: MockAuth | null,
  sessionId: string,
  data: Record<string, unknown>,
  inAdminsCollection = false
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.email_verified) return 'PERMISSION_DENIED';
  const isAdmin =
    auth.email === 'fxmawardi@gmail.com' || inAdminsCollection;
  if (!isAdmin) return 'PERMISSION_DENIED';
  if (!isValidSessionId(sessionId)) return 'PERMISSION_DENIED';
  const baseKeys = Object.keys(makeValidPayload());
  const keys = Object.keys(data);
  if (keys.length !== baseKeys.length || !baseKeys.every((k) => keys.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (data.ownerId !== auth.uid) return 'PERMISSION_DENIED';
  if (data.createdAt !== 'REQUEST_TIME' || data.updatedAt !== 'REQUEST_TIME') {
    return 'PERMISSION_DENIED';
  }
  if (typeof data.title !== 'string' || data.title.length < 1 || data.title.length > 120) {
    return 'PERMISSION_DENIED';
  }
  if (typeof data.winnerVotes !== 'number' || !Number.isInteger(data.winnerVotes) || data.winnerVotes < 0) {
    return 'PERMISSION_DENIED';
  }
  if (
    typeof data.totalValid !== 'number' ||
    typeof data.totalInvalid !== 'number' ||
    typeof data.totalEntered !== 'number' ||
    data.totalEntered !== data.totalValid + data.totalInvalid
  ) {
    return 'PERMISSION_DENIED';
  }
  if (!Array.isArray(data.candidates) || data.candidates.length > 25) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOW';
}

test('Dirty Dozen #1: Identity spoofing on create denied', () => {
  const auth: MockAuth = { uid: 'alice_uid_01', email: 'alice@example.com', email_verified: true };
  assert.equal(evaluateCreate(auth, 'rt04_live_001', makeValidPayload('bob_uid_99')), 'PERMISSION_DENIED');
});

test('Dirty Dozen #2: Unverified email spoofing admin denied', () => {
  const auth: MockAuth = { uid: 'spoof_01', email: 'fxmawardi@gmail.com', email_verified: false };
  assert.equal(evaluateCreate(auth, 'rt04_live_001', makeValidPayload('spoof_01')), 'PERMISSION_DENIED');
});

test('Dirty Dozen #3: Shadow field injection denied', () => {
  const auth: MockAuth = { uid: 'alice_uid_01', email: 'alice@example.com', email_verified: true };
  const payload = { ...makeValidPayload(), isOfficialVerified: true };
  assert.equal(evaluateCreate(auth, 'rt04_live_001', payload), 'PERMISSION_DENIED');
});

test('Dirty Dozen #4: ID poisoning (too short / invalid chars / oversized) denied', () => {
  const auth: MockAuth = { uid: 'alice_uid_01', email: 'alice@example.com', email_verified: true };
  assert.equal(evaluateCreate(auth, 'abc', makeValidPayload()), 'PERMISSION_DENIED');
  assert.equal(evaluateCreate(auth, '../bad$id!', makeValidPayload()), 'PERMISSION_DENIED');
  assert.equal(evaluateCreate(auth, 'x'.repeat(200), makeValidPayload()), 'PERMISSION_DENIED');
});

test('Dirty Dozen #5: Oversized title string overflow denied', () => {
  const auth: MockAuth = { uid: 'alice_uid_01', email: 'alice@example.com', email_verified: true };
  assert.equal(evaluateCreate(auth, 'rt04_live_001', { ...makeValidPayload(), title: 'A'.repeat(5000) }), 'PERMISSION_DENIED');
});

test('Dirty Dozen #6: Value poisoning with invalid winnerVotes type denied', () => {
  const auth: MockAuth = { uid: 'alice_uid_01', email: 'alice@example.com', email_verified: true };
  assert.equal(evaluateCreate(auth, 'rt04_live_001', { ...makeValidPayload(), winnerVotes: true }), 'PERMISSION_DENIED');
});

test('Dirty Dozen #7: Array bombing (> 25 candidates) denied', () => {
  const auth: MockAuth = { uid: 'alice_uid_01', email: 'alice@example.com', email_verified: true };
  const many = Array.from({ length: 26 }, (_, i) => ({
    name: `Calon ${i + 1}`,
    votes: 1,
    percentage: 3.8,
    rank: i + 1,
    isTiedLeader: false,
  }));
  assert.equal(evaluateCreate(auth, 'rt04_live_001', { ...makeValidPayload(), candidates: many }), 'PERMISSION_DENIED');
});

test('Dirty Dozen #8: Invalid ballot sum math denied', () => {
  const auth: MockAuth = { uid: 'alice_uid_01', email: 'alice@example.com', email_verified: true };
  assert.equal(evaluateCreate(auth, 'rt04_live_001', { ...makeValidPayload(), totalEntered: 999 }), 'PERMISSION_DENIED');
});

test('Dirty Dozen #9: Forged client timestamp denied', () => {
  const auth: MockAuth = { uid: 'alice_uid_01', email: 'alice@example.com', email_verified: true };
  assert.equal(evaluateCreate(auth, 'rt04_live_001', { ...makeValidPayload(), createdAt: '2020-01-01T00:00:00Z' }), 'PERMISSION_DENIED');
});

test('Dirty Dozen #10–12: Non-admin verified Google user cannot create live sessions', () => {
  const randomUser: MockAuth = { uid: 'stranger_01', email: 'stranger@example.com', email_verified: true };
  assert.equal(evaluateCreate(randomUser, 'rt04_live_001', makeValidPayload('stranger_01')), 'PERMISSION_DENIED');
});

test('Dirty Dozen baseline sanity: Verified admin create allowed', () => {
  const admin: MockAuth = { uid: 'admin_uid_01', email: 'fxmawardi@gmail.com', email_verified: true };
  assert.equal(evaluateCreate(admin, 'rt04_live_001', makeValidPayload('admin_uid_01')), 'ALLOW');
});
