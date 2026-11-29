// Skipstream — content script
// Runs on https://www.youtube.com/* and https://music.youtube.com/* (see
// manifest.json). Skips a skippable ad as soon as YouTube shows its Skip
// button. Both sites use the same HTML5 player (#movie_player), so the same
// selectors serve both.

(() => {
  'use strict';

  // background.js runs this file again in open tabs after an install or
  // update, so a tab can end up with two copies. The newest copy stops the
  // previous one before it starts.
  const STOP_KEY = '__ytAutoSkipStop';
  globalThis[STOP_KEY]?.();

  // YouTube renames these classes from time to time, so several are checked.
  const SKIP_SELECTORS = [
    '.ytp-skip-ad-button',
    '.ytp-ad-skip-button-modern',
    '.ytp-ad-skip-button',
    '.ytp-ad-skip-button-container button',
    '[class*="ytp-ad-skip-button"]',
    '.videoAdUiSkipButton',
  ];
  const PLAYER_SELECTOR = '#movie_player';
  const AD_SHOWING_CLASS = 'ad-showing';
  const BACKUP_CHECK_MS = 1000;
  // The Skip button fades in through CSS, which fires no DOM mutation, so
  // the check repeats this often while an ad is on screen.
  const AD_RECHECK_MS = 250;
  // Time for YouTube to move on after a skip, so whatever plays next is never
  // mistaken for the ad that was just skipped.
  const SKIP_COOLDOWN_MS = 2000;
  // An ad this close to its end is finishing by itself.
  const END_MARGIN_S = 0.5;
  // The ad is moved this close to its end and the rest plays out, so it ends
  // the way a fully watched ad does.
  const PLAYOUT_S = 0.25;

  let enabled = true;
  let observer = null;
  let observedPlayer = null;
  let checkQueued = false;
  let recheckTimer = 0;
  let lastSkipAt = 0;
  let skipping = false;
  let stopped = false;

  const contextAlive = () => Boolean(globalThis.chrome?.runtime?.id);

  // Visibility is judged inside the player only. On YouTube Music the whole
  // player is hidden while the player page is closed and the song plays from
  // the bottom bar, but the ad and its Skip button still run inside it.
  // Hidden states the player itself sets (the button fading in, a hidden
  // container) still count as not shown.
  const isVisible = (el, player) => {
    if (!el.isConnected) return false;
    for (let node = el; node && node !== player.parentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    }
    return true;
  };

  const findSkipButton = (player) => {
    for (const selector of SKIP_SELECTORS) {
      for (const el of player.querySelectorAll(selector)) {
        if (isVisible(el, player)) return el;
      }
    }
    return null;
  };

  // True while the ad video still has a real part left to play: not the card
  // YouTube shows after an ad (it has no media), and not an ad that is about
  // to end anyway. That card is left alone: YouTube ignores clicks made by a
  // script, and a real click needs the debugger API, whose "started
  // debugging this browser" bar was judged worse than the card. YouTube
  // removes the card by itself after a few seconds.
  const adLeftToPlay = (video) =>
    Boolean(video) && Number.isFinite(video.duration) && video.currentTime < video.duration - END_MARGIN_S;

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

  async function skip(video, button) {
    const src = video.currentSrc;

    // YouTube currently ignores clicks made by a script (event.isTrusted is
    // false), so this click normally does nothing. It stays in case YouTube
    // starts accepting it again; the seek below is what ends the ad.
    try { button.click(); } catch {}

    // The source check keeps the seek off whatever YouTube plays after the ad.
    if (adLeftToPlay(video) && video.currentSrc === src) {
      video.currentTime = video.duration - PLAYOUT_S;
      await reportSkip();
    }
  }

  function scheduleRecheck() {
    if (recheckTimer) return;
    recheckTimer = setTimeout(() => {
      recheckTimer = 0;
      queueCheck();
    }, AD_RECHECK_MS);
  }

  function trySkip() {
    checkQueued = false;
    if (stopped || !enabled || !contextAlive()) return;

    const player = document.querySelector(PLAYER_SELECTOR);
    if (!player || !player.classList.contains(AD_SHOWING_CLASS)) return;
    scheduleRecheck();

    if (skipping || Date.now() - lastSkipAt < SKIP_COOLDOWN_MS) return;
    const video = player.querySelector('video');
    if (!adLeftToPlay(video)) return;
    const button = findSkipButton(player);
    if (!button) return;

    skipping = true;
    (async () => {
      try {
        await skip(video, button);
      } finally {
        skipping = false;
        lastSkipAt = Date.now();
      }
    })();
  }

  // Many mutations arrive in bursts; run at most one check per burst.
  function queueCheck() {
    if (checkQueued) return;
    checkQueued = true;
    queueMicrotask(trySkip);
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

  function stop() {
    stopped = true;
    observer?.disconnect();
    observer = null;
    observedPlayer = null;
    clearInterval(backupTimer);
    clearTimeout(recheckTimer);
    window.removeEventListener('yt-navigate-finish', onNavigate);
    if (globalThis[STOP_KEY] === stop) delete globalThis[STOP_KEY];
  }

  function backupTick() {
    if (!contextAlive()) {
      // Extension was reloaded or removed; stop this old copy.
      stop();
      return;
    }
    attachObserver();
    trySkip();
  }

  async function init() {
    try {
      const { enabled: stored = true } = await chrome.storage.local.get('enabled');
      enabled = stored;
    } catch (err) {
      console.warn('[Skipstream] Could not read settings:', err);
    }
    if (stopped) return; // a newer copy took over while settings loaded

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && 'enabled' in changes) {
        enabled = changes.enabled.newValue !== false;
        if (enabled) queueCheck();
      }
    });

    // YouTube is a single-page app and fires custom navigation events.
    window.addEventListener('yt-navigate-finish', onNavigate);

    attachObserver();
  }

  // Background tabs throttle timers to ~1/s, which this interval tolerates.
  const backupTimer = setInterval(backupTick, BACKUP_CHECK_MS);
  globalThis[STOP_KEY] = stop;
  init();
})();
