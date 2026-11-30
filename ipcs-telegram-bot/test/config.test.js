'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { resolveConfig } = require('../src/config');

test('missing BOT_TOKEN throws a clear, actionable error', () => {
  assert.throws(
    () => resolveConfig({}),
    (err) => {
      assert.match(err.message, /BOT_TOKEN is not set/);
      assert.match(err.message, /environment variable/);
      return true;
    }
  );
});

test('malformed BOT_TOKEN (no colon) is rejected', () => {
  assert.throws(() => resolveConfig({ BOT_TOKEN: 'notatoken' }), /looks invalid/);
});

test('valid token resolves defaults (web app URL, bot username, port)', () => {
  const cfg = resolveConfig({ BOT_TOKEN: '123456:ABC-DEF' });
  assert.equal(cfg.webAppUrl, 'https://ipcs-com-lwmf.vercel.app');
  assert.equal(cfg.botUsername, 'IPCSPharmaCareBot');
  assert.equal(cfg.port, 10000);
  assert.equal(cfg.token, '123456:ABC-DEF');
});

test('WEBAPP_URL / BOT_USERNAME / PORT overrides are honoured', () => {
  const cfg = resolveConfig({
    BOT_TOKEN: '123456:ABC-DEF',
    WEBAPP_URL: 'https://example.test/app/',
    BOT_USERNAME: '@SomeBot',
    PORT: '3000',
  });
  assert.equal(cfg.webAppUrl, 'https://example.test/app');
  assert.equal(cfg.botUsername, 'SomeBot');
  assert.equal(cfg.port, 3000);
});
