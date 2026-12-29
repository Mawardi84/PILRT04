import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractLiveSessionCode,
  formatAuthErrorMessage,
  isAdminEmail,
  isLocalDevelopmentHost,
  isOperatorGateRequired,
} from './security';

test('isLocalDevelopmentHost accepts local dev hosts only', () => {
  assert.equal(isLocalDevelopmentHost('localhost'), true);
  assert.equal(isLocalDevelopmentHost('127.0.0.1'), true);
  assert.equal(isLocalDevelopmentHost('[::1]'), true);
  assert.equal(isLocalDevelopmentHost('pil-rt04.vercel.app'), false);
  assert.equal(isLocalDevelopmentHost('ais-pre-example.run.app'), false);
});

test('isOperatorGateRequired locks public hosts and ?gate=1 preview', () => {
  assert.equal(isOperatorGateRequired('localhost', ''), false);
  assert.equal(isOperatorGateRequired('localhost', '?gate=1'), true);
  assert.equal(isOperatorGateRequired('pil-rt04.vercel.app', ''), true);
  assert.equal(isOperatorGateRequired('example.com', ''), true);
});

test('isAdminEmail requires exact verified email', () => {
  assert.equal(isAdminEmail('fxmawardi@gmail.com', true), true);
  assert.equal(isAdminEmail('FXMAWARDI@GMAIL.COM', true), true);
  assert.equal(isAdminEmail('fxmawardi@gmail.com', false), false);
  assert.equal(isAdminEmail('other@gmail.com', true), false);
  assert.equal(isAdminEmail(null, true), false);
});

test('extractLiveSessionCode extracts valid IDs and rejects dangerous URLs', () => {
  assert.equal(extractLiveSessionCode('rt04_live_001'), 'rt04_live_001');
  assert.equal(
    extractLiveSessionCode('https://pil-rt04.vercel.app/?view=live&session=rt04_abc_123'),
    'rt04_abc_123'
  );
  assert.equal(extractLiveSessionCode('javascript:alert(1)'), null);
  assert.equal(extractLiveSessionCode('../bad$id!'), null);
  assert.equal(extractLiveSessionCode('abc'), null);
  assert.equal(extractLiveSessionCode(''), null);
});

test('formatAuthErrorMessage explains unauthorized domain clearly', () => {
  const msg = formatAuthErrorMessage(
    { code: 'auth/unauthorized-domain', message: 'Firebase: Error (auth/unauthorized-domain).' },
    'pil-rt04.vercel.app'
  );
  assert.ok(msg.includes('pil-rt04.vercel.app'));
  assert.ok(msg.includes('Authorized domains'));
  assert.equal(
    formatAuthErrorMessage({ code: 'auth/popup-closed-by-user' }, 'pil-rt04.vercel.app'),
    ''
  );
});
