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
//   An ad is skipped once its own Skip button shows, or as soon as it starts
//   when the post-ad card before it, in the same ad break, offered Skip.
//   diagnose() explains, without acting, why check() would not skip now.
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
  // Returns the element inside the player that hides `el`, and how, or null
  // when `el` is shown.
  const hiddenBy = (el, player) => {
    if (!el.isConnected) return { node: el, how: 'not in the page' };
    for (let node = el; node && node !== player.parentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none') return { node, how: 'display:none' };
      if (style.visibility === 'hidden') return { node, how: 'visibility:hidden' };
      if (style.opacity === '0') return { node, how: 'opacity:0' };
    }
    return null;
  };
  const isVisible = (el, player) => hiddenBy(el, player) === null;

  const describe = (el) =>
    `<${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className ? ` class="${el.className.trim().slice(0, 80)}"` : ''}>`;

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
  const adLeftToPlay = (video) =>
    Boolean(video) && Number.isFinite(video.duration) && video.currentTime < video.duration - END_MARGIN_S;

  // The post-ad card: the screen between ads, with no media behind it.
  const isPostAdCard = (video) => !video || !Number.isFinite(video.duration);

  function createSkipper({ root, now, onSkip }) {
    let lastSkipAt = -Infinity;
    // Set when a post-ad card offered a Skip button. Pressing it would skip
    // the next ad of the same break. YouTube may ignore the click below (it
    // ignores scripted clicks on an ad's own Skip button), and a real click
    // needs the debugger API, whose "started debugging this browser" bar was
    // judged worse. So the card's button is also taken as YouTube's offer,
    // and the next ad is skipped as soon as it starts, without waiting for
    // its own Skip button. Cleared when the ad break ends.
    let nextAdOffered = false;
    // The card button already clicked, so each card is clicked once.
    let clickedCardButton = null;

    function check() {
      const player = root.querySelector(PLAYER_SELECTOR);
      if (!player || !player.classList.contains(AD_SHOWING_CLASS)) {
        nextAdOffered = false;
        clickedCardButton = null;
        return 'idle';
      }
      const video = player.querySelector('video');
      if (isPostAdCard(video)) {
        const button = findSkipButton(player);
        if (button) {
          nextAdOffered = true;
          // Try to close the card. If YouTube accepts the scripted click,
          // the card ends at once; if not, nothing changes.
          if (button !== clickedCardButton) {
            clickedCardButton = button;
            try { button.click(); } catch {}
          }
        }
        return 'waiting';
      }
      clickedCardButton = null;
      if (now() - lastSkipAt < SKIP_COOLDOWN_MS) return 'waiting';
      if (!adLeftToPlay(video)) return 'waiting';

      if (nextAdOffered) {
        // A new ad after a card that offered Skip: skip it now.
        nextAdOffered = false;
        lastSkipAt = now();
        video.currentTime = video.duration - PLAYOUT_S;
        onSkip();
        return 'skipped';
      }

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

    // Explains, without changing anything, why check() would not skip right
    // now: { reason, adTime, detail }. reason is one of 'no-ad', 'cooldown',
    // 'no-media' (post-ad card or ad ending), 'no-button', 'button-hidden' or
    // 'ready'. For the two button reasons, detail says what was found, so a
    // YouTube change to the Skip button can be pinned down from one log line.
    function diagnose() {
      const player = root.querySelector(PLAYER_SELECTOR);
      if (!player || !player.classList.contains(AD_SHOWING_CLASS)) return { reason: 'no-ad' };
      const video = player.querySelector('video');
      const adTime = video ? Number(video.currentTime.toFixed(1)) : null;
      const duration = video ? video.duration : NaN;
      if (now() - lastSkipAt < SKIP_COOLDOWN_MS) return { reason: 'cooldown', adTime };
      if (!adLeftToPlay(video)) return { reason: 'no-media', adTime, detail: `duration ${duration}` };

      const candidates = SKIP_SELECTORS.flatMap((s) => [...player.querySelectorAll(s)]);
      if (!candidates.length) {
        const skipLike = [...player.querySelectorAll('[class*="skip" i], [id*="skip" i]')].map(describe);
        return { reason: 'no-button', adTime, detail: `duration ${duration}; skip-like elements: ${skipLike.join(' ') || 'none'}` };
      }
      if (findSkipButton(player)) return { reason: 'ready', adTime };
      const hidden = hiddenBy(candidates[0], player);
      return {
        reason: 'button-hidden',
        adTime,
        detail: `${describe(candidates[0])} hidden by ${describe(hidden.node)} (${hidden.how}); duration ${duration}`,
      };
    }

    return { check, diagnose };
  }

  globalThis.SkipstreamSkipper = { createSkipper, PLAYER_SELECTOR };
})();
