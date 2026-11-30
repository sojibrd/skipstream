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

test('diagnose: no Skip button names the skip-like elements it did find', () => {
  const t = setup({ withButton: false });
  const d = t.skipper.diagnose();
  assert.equal(d.reason, 'no-button');
  assert.equal(d.adTime, 6);
  assert.match(d.detail, /skip-like elements: none/);
});

test('diagnose: a hidden Skip button names the element hiding it', () => {
  const t = setup({ moduleStyle: 'display:none' });
  const d = t.skipper.diagnose();
  assert.equal(d.reason, 'button-hidden');
  assert.match(d.detail, /ytp-skip-ad-button/);
  assert.match(d.detail, /hidden by <div class="video-ads ytp-ad-module"> \(display:none\)/);
});

test('diagnose: ready when check() would skip, and changes nothing', () => {
  const t = setup();
  assert.equal(t.skipper.diagnose().reason, 'ready');
  assert.deepEqual(t.media.seeks, []);
  assert.equal(t.skips(), 0);
});

test('diagnose: cooldown right after a skip', () => {
  const t = setup();
  t.skipper.check();
  assert.equal(t.skipper.diagnose().reason, 'cooldown');
});

// Turns the page into the next ad of the same break: new media, no Skip button yet.
function startNextAd(t, { duration = 30 } = {}) {
  t.button?.remove();
  t.media.src = 'https://example.test/ad-2.mp4';
  t.media.duration = duration;
  t.media.currentTime = 0.2;
}

test('Post-ad card with a Skip button: the next ad is skipped as soon as it starts', () => {
  const t = setup({ duration: NaN, currentTime: 0 }); // the card: no media, Skip shown
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
  startNextAd(t);
  assert.equal(t.skipper.check(), 'skipped');
  assert.deepEqual(t.media.seeks, [PLAYOUT_END]);
  assert.equal(t.skips(), 1);
});

test('Post-ad card without a Skip button: the next ad waits for its own button', () => {
  const t = setup({ duration: NaN, currentTime: 0, withButton: false });
  assert.equal(t.skipper.check(), 'waiting');
  startNextAd(t);
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
});

test("A card's offer does not carry over to a later ad break", () => {
  const t = setup({ duration: NaN, currentTime: 0 });
  t.skipper.check(); // card offered Skip
  const player = t.document.querySelector('#movie_player');
  player.classList.remove('ad-showing'); // the break ends, the video plays
  assert.equal(t.skipper.check(), 'idle');
  player.classList.add('ad-showing'); // a later break
  startNextAd(t);
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
});

test('An ad ending by itself with its Skip button showing is not taken for a card', () => {
  const t = setup({ currentTime: 29.8 }); // finite media, about to end, button shown
  assert.equal(t.skipper.check(), 'waiting');
  startNextAd(t);
  assert.equal(t.skipper.check(), 'waiting');
  assert.deepEqual(t.media.seeks, []);
});

test("Post-ad card: its Skip button is clicked once, and the click isn't counted as a skip", () => {
  const t = setup({ duration: NaN, currentTime: 0 });
  let clicks = 0;
  t.button.addEventListener('click', () => { clicks += 1; });
  t.skipper.check();
  t.skipper.check();
  t.skipper.check();
  assert.equal(clicks, 1);
  assert.equal(t.skips(), 0);
});

test('Post-ad card: the next card in the same break is clicked again', () => {
  const t = setup({ duration: NaN, currentTime: 0 });
  let clicks = 0;
  t.button.addEventListener('click', () => { clicks += 1; });
  t.skipper.check(); // card 1, clicked
  t.media.duration = 30; t.media.currentTime = 0.2; t.media.src = 'https://example.test/ad-2.mp4';
  t.skipper.check(); // ad 2, skipped at once (button still shown, as YouTube reuses it)
  t.media.duration = NaN; t.media.currentTime = 0;
  t.skipper.check(); // card 2, same button element
  assert.equal(clicks, 2);
});
