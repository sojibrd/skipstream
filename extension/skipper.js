// Skipstream — Skipper
// Decides whether a skippable ad can be skipped right now, and skips it.
// Everything that depends on how YouTube builds its player lives here, so a
// YouTube change is fixed in this one file. Loaded before content.js (see
// manifest.json), which calls check() whenever the player may have changed.
//
// Interface:
//   SkipstreamSkipper.createSkipper({ root, now, onSkip }) -> { check() }
//     root    the document to look for the player in
//     now     returns the current time in ms (Date.now in the extension)
//     onSkip  called once after each skip; must not throw
//   check() returns
//     'idle'     no ad is showing
//     'waiting'  an ad is showing but cannot be skipped yet (no Skip button,
//                cooldown, or the post-ad card); call check() again soon,
//                because the Skip button fades in without a DOM change
//     'skipped'  the ad was moved to its end and onSkip() was called
//   SkipstreamSkipper.PLAYER_SELECTOR is the player the caller should observe.

(() => {
  'use strict';

  // YouTube renames these classes from time to time, so several are checked.
  // YouTube Music's button matches '[class*="ytp-ad-skip-button"]'
  // (ytp-ad-skip-button-slot).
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
  // Time for YouTube to move on after a skip, so whatever plays next is never
  // mistaken for the ad that was just skipped.
  const SKIP_COOLDOWN_MS = 2000;
  // An ad this close to its end is finishing by itself.
  const END_MARGIN_S = 0.5;
  // The ad is moved this close to its end and the rest plays out, so it ends
  // the way a fully watched ad does.
  const PLAYOUT_S = 0.25;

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

  // True while the ad video still has a real part left to play: not the
  // post-ad card (it has no media), and not an ad that is about to end anyway.
  // The card is left alone: YouTube ignores clicks made by a script, and a
  // real click needs the debugger API, whose "started debugging this browser"
  // bar was judged worse than the card. YouTube removes the card by itself
  // after a few seconds.
  const adLeftToPlay = (video) =>
    Boolean(video) && Number.isFinite(video.duration) && video.currentTime < video.duration - END_MARGIN_S;

  function createSkipper({ root, now, onSkip }) {
    let lastSkipAt = -Infinity;

    function check() {
      const player = root.querySelector(PLAYER_SELECTOR);
      if (!player || !player.classList.contains(AD_SHOWING_CLASS)) return 'idle';
      if (now() - lastSkipAt < SKIP_COOLDOWN_MS) return 'waiting';

      const video = player.querySelector('video');
      if (!adLeftToPlay(video)) return 'waiting';
      const button = findSkipButton(player);
      if (!button) return 'waiting';

      const src = video.currentSrc;
      // YouTube currently ignores clicks made by a script (event.isTrusted is
      // false), so this click normally does nothing. It stays in case YouTube
      // starts accepting it again; the seek below is what ends the ad.
      try { button.click(); } catch {}
      // The cooldown starts with the attempt, whether or not the seek below
      // happens, so YouTube gets time to move on either way.
      lastSkipAt = now();

      // The source check keeps the seek off whatever YouTube plays after the
      // ad, in case the click did end it.
      if (!adLeftToPlay(video) || video.currentSrc !== src) return 'waiting';
      video.currentTime = video.duration - PLAYOUT_S;
      onSkip();
      return 'skipped';
    }

    return { check };
  }

  globalThis.SkipstreamSkipper = { createSkipper, PLAYER_SELECTOR };
})();
