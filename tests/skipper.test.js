// Tests for the Skipper (skipper.js), through its interface only:
// createSkipper({ root, now, onSkip }) -> { check() }.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makePage, makeClock } = require('./helpers');

const PLAYOUT_END = 30 - 0.25; // a 30 s ad is moved to 0.25 s before its end

function setup(pageOptions) {
  const page = makePage(pageOptions);
  const clock = makeClock();
  let skips = 0;
  const skipper = page.window.SkipstreamSkipper.createSkipper({
    root: page.document,
    now: clock.now,
    onSkip: () => { skips += 1; },
  });
  return { ...page, clock, skipper, skips: () => skips };
}

test('YouTube: a visible Skip button gets the ad skipped', () => {
  const t = setup();
  assert.equal(t.skipper.check(), 'skipped');
  assert.deepEqual(t.media.seeks, [PLAYOUT_END]);
  assert.equal(t.skips(), 1);
});

test('YouTube Music with the player page open: skipped', () => {
  const t = setup({ wrapper: 'ytmusic-player-page' });
  assert.equal(t.skipper.check(), 'skipped');
  assert.deepEqual(t.media.seeks, [PLAYOUT_END]);
});

test('YouTube Music with the player page closed (hidden above the player): still skipped', () => {
  const t = setup({ wrapper: 'ytmusic-player-page', wrapperStyle: 'display:none' });
  assert.equal(t.skipper.check(), 'skipped');
  assert.deepEqual(t.media.seeks, [PLAYOUT_END]);
});

test('Skip button still fading in: waits', () => {
  const t = setup({ buttonStyle: 'opacity:0' });
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
  assert.equal(t.skips(), 0);
});

test('Ad module hidden by the player: waits', () => {
  const t = setup({ moduleStyle: 'display:none' });
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
});

test('No Skip button yet: waits', () => {
  const t = setup({ withButton: false });
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
});

test('No ad playing: idle', () => {
  const t = setup({ adShowing: false });
  assert.equal(t.skipper.check(), 'idle');
  assert.deepEqual(t.media.seeks, []);
});

test('Ad about to end by itself: waits, no seek', () => {
  const t = setup({ currentTime: 29.8 });
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
});

test('Post-ad card (no media): left alone', () => {
  const t = setup({ duration: NaN, currentTime: 0 });
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
  assert.equal(t.skips(), 0);
});

test('Cooldown: the next ad right after a skip is not touched', () => {
  const t = setup();
  assert.equal(t.skipper.check(), 'skipped');
  // YouTube starts a second ad at once, already showing its Skip button.
  t.media.src = 'https://example.test/ad-2.mp4';
  t.media.currentTime = 6;
  t.clock.advance(1000);
  assert.equal(t.skipper.check(), 'waiting');
  assert.equal(t.media.seeks.length, 1);
  assert.equal(t.skips(), 1);
});

test('Cooldown over: the next ad is skipped too', () => {
  const t = setup();
  assert.equal(t.skipper.check(), 'skipped');
  t.media.src = 'https://example.test/ad-2.mp4';
  t.media.currentTime = 6;
  t.clock.advance(2000);
  assert.equal(t.skipper.check(), 'skipped');
  assert.equal(t.media.seeks.length, 2);
  assert.equal(t.skips(), 2);
});

test('Ad replaced while skipping (the click worked): no seek on what plays next', () => {
  const t = setup();
  // If YouTube ever accepts the scripted click, the next video starts at once.
  t.button.addEventListener('click', () => { t.media.src = 'https://example.test/song.mp4'; });
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
  assert.equal(t.skips(), 0);
});
