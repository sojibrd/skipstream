// Smoke test: skipper.js and content.js loaded together, as the manifest
// loads them, with a fake chrome API. Checks the adapter wiring, not the
// skip rules (those are in skipper.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const { makePage, source } = require('./helpers');

function load({ enabled = true } = {}) {
  const page = makePage();
  const messages = [];
  page.window.chrome = {
    runtime: { id: 'test', sendMessage: async (m) => { messages.push(m); return { ok: true }; } },
    storage: {
      local: { get: async () => ({ enabled }) },
      onChanged: { addListener() {}, removeListener() {} },
    },
  };
  page.window.eval(source('content.js'));
  const done = () => { page.window.__ytAutoSkipStop?.(); page.window.close(); };
  return { ...page, messages, done };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

test('content.js skips an ad and reports it to the background', async () => {
  const t = load();
  await settle();
  t.done();
  assert.deepEqual(t.media.seeks, [30 - 0.25]);
  // The message object comes from the page's realm, so compare its fields.
  assert.deepEqual(t.messages.map((m) => m.type), ['skipped']);
});

test('content.js does nothing while Auto Skip is off', async () => {
  const t = load({ enabled: false });
  await settle();
  t.done();
  assert.deepEqual(t.media.seeks, []);
  assert.equal(t.messages.length, 0);
});

function loadWithWarnings(pageOptions) {
  const page = makePage(pageOptions);
  const warnings = [];
  page.window.chrome = {
    runtime: { id: 'test', sendMessage: async () => ({ ok: true }) },
    storage: { local: { get: async () => ({ enabled: true }) }, onChanged: { addListener() {}, removeListener() {} } },
  };
  page.window.console.warn = (...args) => warnings.push(args.join(' '));
  page.window.eval(source('content.js'));
  const done = () => { page.window.__ytAutoSkipStop?.(); page.window.close(); };
  return { ...page, warnings, done };
}

test('an ad stuck past 6 s without a Skip button is reported once, with the reason', async () => {
  const t = loadWithWarnings({ withButton: false, currentTime: 7 });
  await new Promise((resolve) => setTimeout(resolve, 700)); // several rechecks
  t.done();
  assert.equal(t.warnings.length, 1);
  assert.match(t.warnings[0], /\[Skipstream\] Ad not skipped 7s in: no Skip button found/);
});

test('an ad without a Skip button yet, under 6 s in, is not reported', async () => {
  const t = loadWithWarnings({ withButton: false, currentTime: 3 });
  await new Promise((resolve) => setTimeout(resolve, 400));
  t.done();
  assert.equal(t.warnings.length, 0);
});
