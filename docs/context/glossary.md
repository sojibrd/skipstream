# Glossary

Words that mean one thing across the whole project — agreed with the developer
once, so nobody asks again. `/my-align-with-language` reads this first and adds to it.

**What goes here:** a term whose meaning holds for every task. A meaning agreed
for one task only stays in that chat. **Format:** `term` — meaning (source,
date). **Changing a meaning:** strike the old line through and add the new one
beside it, dated; never delete — why a meaning changed is worth keeping. Keep
the file under 50 lines; split by topic past that.

## Skipping ads

- `Skipper` — the module in `extension/skipper.js` that decides whether the ad on screen can be skipped right now, and skips it. It holds every rule that depends on how YouTube builds its player: the Skip button selectors, visibility, the cooldown and the seek. `extension/content.js` only decides *when* to ask it. (architecture review, 2026-11-29)
- `Skip button` — the button YouTube itself shows on a skippable ad, usually about 5 seconds in. The Skipper acts only once it is visible inside the player; ads without one are never touched. (architecture review, 2026-11-29)
- `Ad left to play` — the ad video still has a real part ahead of it: it has media, and it is more than half a second from its end. An ad about to end by itself is left to finish. (architecture review, 2026-11-29)
- ~~`Post-ad card` — the short screen YouTube sometimes shows after an ad, with its own Skip button but no video. The Skipper leaves it alone: only a real click gets past it, and YouTube removes it after a few seconds. (architecture review, 2026-11-29)~~
- `Post-ad card` — the short screen YouTube sometimes shows after an ad, with its own Skip button but no video (its media duration is unknown). The Skipper clicks its Skip button once (YouTube may ignore a scripted click), and takes that button as YouTube's offer to skip the next ad of the same break, skipping that ad as soon as it starts. Not: an ad near its end that still shows its own Skip button. (developer, 2026-11-30: the second ad of a pair kept playing because the card's Skip was never pressed)

## Project layout

- `repo root` — the folder git tracks, where `README.md` is. Not the extension root. (developer, 2026-11-29)
- `extension root` — the folder that holds `manifest.json`: the one Chrome loads with "Load unpacked" and whose contents form the store ZIP. Every path in the manifest is relative to it. Since 2026-11-29 it is `extension/`. (developer, 2026-11-29)
- `shipped files` — the files Chrome runs, the contents of the extension root: `manifest.json`, `skipper.js`, `content.js`, `background.js`, `popup/`, `icons/`. Not the tests, the packaging script, the docs or the store assets. (developer, 2026-11-29)
