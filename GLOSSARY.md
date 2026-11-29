# Glossary

The terms the code, tests and docs use for Skipstream's domain. Use them as written.

**Skipper**: the module in `skipper.js` that decides whether the ad on screen can be skipped right now, and skips it. It holds every rule that depends on how YouTube builds its player: the Skip button selectors, visibility, the cooldown, and the seek. `content.js` only decides *when* to ask it.

**Skip button**: the button YouTube itself shows on a skippable ad, usually about 5 seconds in. The Skipper acts only once this button is visible inside the player. Ads without one are never touched.

**Ad left to play**: the ad video still has a real part ahead of it: it has media, and it is more than half a second from its end. An ad that is about to end by itself is left to finish.

**Post-ad card**: the short screen YouTube sometimes shows after an ad, with its own Skip button but no video. The Skipper leaves it alone, because only a real click gets past it; YouTube removes it after a few seconds.

## Project layout

**Repo root**: the folder git tracks, where `README.md` is. Not the extension root, even when the two are the same folder. (agreed with the developer, 2026-11-29)

**Extension root**: the folder that holds `manifest.json` — the one Chrome loads with "Load unpacked" and the one whose contents form the store ZIP. Every path in the manifest is relative to it. (agreed with the developer, 2026-11-29)

**Shipped files**: the files Chrome runs, the contents of the extension root: `manifest.json`, `skipper.js`, `content.js`, `background.js`, `popup/`, `icons/`. Not the tests, the build and packaging tools, the docs or the store assets. (agreed with the developer, 2026-11-29)
