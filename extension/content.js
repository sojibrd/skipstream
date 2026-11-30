// Skipstream — content script
// Runs on https://www.youtube.com/* and https://music.youtube.com/* after
// skipper.js (see manifest.json). This file is the adapter around the
// Skipper: it decides *when* to check (player changes, navigation, timers)
// and handles the extension side (on/off setting, counting, restarts).
// Whether an ad can be skipped, and the skip itself, live in skipper.js.

(() => {
  'use strict';

  // background.js runs this file again in open tabs after an install or
  // update, so a tab can end up with two copies. The newest copy stops the
  // previous one before it starts.
  const STOP_KEY = '__ytAutoSkipStop';
  globalThis[STOP_KEY]?.();

  const BACKUP_CHECK_MS = 1000;
  // The Skip button fades in through CSS, which fires no DOM mutation, so
  // the check repeats this often while an ad is on screen.
  const AD_RECHECK_MS = 250;

  const contextAlive = () => Boolean(globalThis.chrome?.runtime?.id);

  // background.js does the counting, so skips in several tabs at the same
  // moment are all counted.
  async function reportSkip() {
    if (!contextAlive()) return;
    try {
      await chrome.runtime.sendMessage({ type: 'skipped' });
    } catch (err) {
      console.warn('[Skipstream] Could not update counter:', err);
    }
  }

  const { createSkipper, PLAYER_SELECTOR } = globalThis.SkipstreamSkipper ?? {};
  if (!createSkipper) {
    console.warn('[Skipstream] skipper.js did not load; nothing will be skipped.');
    return;
  }
  const skipper = createSkipper({
    root: document,
    now: Date.now,
    onSkip: () => { reportSkip(); },
  });

  let enabled = true;
  let observer = null;
  let observedPlayer = null;
  let checkQueued = false;
  let recheckTimer = 0;
  let stopped = false;
  // Set once the current ad has been reported as stuck, so it is reported once.
  let stuckReported = false;

  // YouTube shows the Skip button about 5 s into an ad. Past this point, an
  // ad still not skipped because of its button is worth one line in the
  // console: it names what was found, so a YouTube change can be fixed.
  const STUCK_AFTER_S = 6;

  function scheduleRecheck() {
    if (recheckTimer) return;
    recheckTimer = setTimeout(() => {
      recheckTimer = 0;
      queueCheck();
    }, AD_RECHECK_MS);
  }

  function runCheck() {
    checkQueued = false;
    if (stopped || !enabled || !contextAlive()) return;
    const result = skipper.check();
    // While an ad is on screen, keep checking: the Skip button may fade in,
    // or a second ad may follow the one just skipped.
    if (result !== 'idle') scheduleRecheck();
    if (result === 'waiting') reportIfStuck();
    else stuckReported = false;
  }

  function reportIfStuck() {
    if (stuckReported) return;
    const { reason, adTime, detail } = skipper.diagnose();
    if ((reason !== 'no-button' && reason !== 'button-hidden') || !(adTime > STUCK_AFTER_S)) return;
    stuckReported = true;
    const why = reason === 'no-button'
      ? 'no Skip button found (a non-skippable ad, or YouTube renamed the button)'
      : 'the Skip button is there but hidden';
    console.warn(`[Skipstream] Ad not skipped ${adTime}s in: ${why}. ${detail}`);
  }

  // Many mutations arrive in bursts; run at most one check per burst.
  function queueCheck() {
    if (checkQueued) return;
    checkQueued = true;
    queueMicrotask(runCheck);
  }

  // Watch the player. YouTube is a single-page app, so the player can be
  // replaced; the backup timer re-attaches the observer when that happens.
  function attachObserver() {
    if (stopped) return;
    const player = document.querySelector(PLAYER_SELECTOR);
    if (!player || player === observedPlayer) return;

    observer?.disconnect();
    observer = new MutationObserver(queueCheck);
    observer.observe(player, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class', 'style'],
    });
    observedPlayer = player;
    queueCheck();
  }

  function onNavigate() {
    attachObserver();
    queueCheck();
  }

  function onStorageChanged(changes, area) {
    if (area === 'local' && 'enabled' in changes) {
      enabled = changes.enabled.newValue !== false;
      if (enabled) queueCheck();
    }
  }

  function stop() {
    stopped = true;
    observer?.disconnect();
    observer = null;
    observedPlayer = null;
    clearInterval(backupTimer);
    clearTimeout(recheckTimer);
    window.removeEventListener('yt-navigate-finish', onNavigate);
    try { chrome.storage.onChanged.removeListener(onStorageChanged); } catch {}
    if (globalThis[STOP_KEY] === stop) delete globalThis[STOP_KEY];
  }

  function backupTick() {
    if (!contextAlive()) {
      // Extension was reloaded or removed; stop this old copy.
      stop();
      return;
    }
    attachObserver();
    runCheck();
  }

  async function init() {
    try {
      const { enabled: stored = true } = await chrome.storage.local.get('enabled');
      enabled = stored;
    } catch (err) {
      console.warn('[Skipstream] Could not read settings:', err);
    }
    if (stopped) return; // a newer copy took over while settings loaded

    chrome.storage.onChanged.addListener(onStorageChanged);

    // YouTube is a single-page app and fires custom navigation events.
    window.addEventListener('yt-navigate-finish', onNavigate);

    attachObserver();
  }

  // Background tabs throttle timers to ~1/s, which this interval tolerates.
  const backupTimer = setInterval(backupTick, BACKUP_CHECK_MS);
  globalThis[STOP_KEY] = stop;
  init();
})();
