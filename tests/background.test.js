// Tests for the Skip counter and the open-tab start-up in background.js,
// through its interface only: messages and install events in; the stored
// count, the badge and the injected scripts out. background.js runs as is,
// with the fake chrome as its `chrome` global.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { source } = require('./helpers');
const { makeFakeChrome } = require('./fake-chrome');

function loadBackground(options) {
  const fake = makeFakeChrome(options);
  vm.runInNewContext(source('background.js'), { chrome: fake.chrome, console, setTimeout, Promise });
  return fake;
}

test('one skipped message counts one and shows it on the badge', async () => {
  const bg = loadBackground();
  const reply = await bg.sendMessage({ type: 'skipped' });
  assert.equal(reply.ok, true);
  assert.equal(bg.store.skipCount, 1);
  assert.equal(bg.record.badgeText.at(-1), '1');
});

test('skips from several tabs at the same moment are all counted', async () => {
  const bg = loadBackground();
  await Promise.all([1, 2, 3, 4, 5].map((tabId) => bg.sendMessage({ type: 'skipped' }, { tab: { id: tabId } })));
  assert.equal(bg.store.skipCount, 5);
  assert.equal(bg.record.badgeText.at(-1), '5');
});

test('messages that do not come from a tab are not counted', async () => {
  const bg = loadBackground();
  const reply = await bg.sendMessage({ type: 'skipped' }, {});
  assert.equal(reply, undefined);
  assert.equal(bg.store.skipCount, undefined);
});

test('on install, open YouTube and YouTube Music tabs get the manifest content scripts', async () => {
  const bg = loadBackground({ tabs: [{ id: 7 }, { id: 8 }] });
  await bg.install('install');
  const { matches, js } = bg.manifest.content_scripts[0];
  assert.deepEqual(bg.record.queries.map((q) => [...q.url]), [matches]);
  assert.deepEqual(bg.record.injected.map((i) => [i.tabId, [...i.files]]), [[7, js], [8, js]]);
});
