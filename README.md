# Skipstream — Auto Ad Skipper

A Chrome extension that skips skippable ads on YouTube and YouTube Music as soon as YouTube shows the **Skip** button, so you don't have to click it yourself.

![Skipstream popup with the Auto Skip switch on and the skipped-ads counter, beside the key features](store-assets/skipstream-screenshot-1280x800.png)

## Features

- Skips a skippable ad as soon as its **Skip** button appears, usually in about a second.
- Works on `www.youtube.com` and `music.youtube.com`, including while YouTube Music plays from the bottom bar with the player page closed.
- Works with two ads in a row (ad pods) and with ads in the middle of long videos (mid-rolls). When the screen between two ads offers **Skip**, the second ad is skipped as soon as it starts, without waiting for its own button.
- Popup with an on/off switch, a count of skipped ads, and a reset button.
- No tracking: nothing leaves your browser.

## How it works

1. A content script watches the YouTube player (the same player on YouTube and YouTube Music) for an ad (the player gets the `ad-showing` class).
2. When the ad's **Skip** button becomes visible, the extension ends the ad — first by clicking the button, and if YouTube ignores that scripted click (as it normally does), by moving the ad video to just before its end.

The extension only acts once YouTube itself offers the **Skip** button, so it never touches ads that can't be skipped.

## Installation

The extension isn't on the Chrome Web Store, so you load it from the source folder.

### 1. Get the extension

Download `skipstream-v<version>.zip` from the [latest release](https://github.com/sojibrd/skipstream/releases/latest) and unzip it. It holds only the files Chrome needs.

Or clone the repository to get the full source:

```bash
git clone https://github.com/sojibrd/skipstream.git
```

### 2. Load it in Chrome

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top-right corner).
3. Click **Load unpacked** and select the unzipped folder, or the `extension` folder inside the cloned repository (either way, the folder that contains `manifest.json`).
4. Optional: click the puzzle icon in the toolbar and pin **Skipstream** so the popup is one click away.

## Usage

1. Watch YouTube or listen on YouTube Music as usual.
2. When a skippable ad plays, wait for the **Skip** button to appear. The extension skips the ad for you.
3. Click the extension icon to open the popup:
   - **Auto Skip: On / Off** turns skipping on or off. The change applies right away in every open YouTube and YouTube Music tab.
   - **Ads skipped** shows how many ads were skipped.
   - **Reset** sets the counter back to 0.

## Updating

1. Get the new version: download the ZIP from the [latest release](https://github.com/sojibrd/skipstream/releases/latest) and replace the folder's files, or run `git pull` in a cloned folder.
2. Open `chrome://extensions` and click the reload icon (↻) on the **Skipstream** card.
YouTube and YouTube Music tabs that are already open pick up the new version on their own; there is no need to reload them.

## Permissions

| Permission | Why it is needed |
|---|---|
| `storage` | Remembers the on/off setting and the skipped-ads count. |
| `scripting` | Starts the extension in YouTube tabs that were already open when it was installed or updated, so they don't need a reload. |
| `https://www.youtube.com/*` | Runs the extension on YouTube. |
| `https://music.youtube.com/*` | Runs the extension on YouTube Music. It runs on no other site. |

## Privacy

The extension sends no data anywhere. It stores only two values in Chrome's local extension storage: whether skipping is on (`enabled`) and the number of skipped ads (`skipCount`). See the full [privacy policy](PRIVACY.md).

## Limitations

- Only skippable ads are skipped, and only once the **Skip** button appears. Non-skippable ads play as usual.
- After some ads YouTube shows a card (for example "Sign up") with its own **Skip** button and no video. The extension clicks its **Skip** once; if YouTube ignores that click (it ignores scripted clicks on an ad's own Skip button), the card stays a few seconds, because a guaranteed click would make Chrome show a "started debugging this browser" bar. You can always click **Skip** on it yourself. If another ad follows the card, that ad is skipped as soon as it starts.
- Works on `www.youtube.com` and `music.youtube.com` only, not on `m.youtube.com` or YouTube videos embedded on other websites.
- Many YouTube Music ads are audio ads with no **Skip** button; those play as usual.
- Built for desktop Google Chrome.
- YouTube changes its player from time to time. If skipping stops working, the **Skip** button may have a new class name. Check `SKIP_SELECTORS` at the top of `extension/skipper.js`.

## Troubleshooting

| Problem | What to do |
|---|---|
| Ads aren't skipped right after installing or updating | Open tabs are picked up automatically, but a tab Chrome had put to sleep (discarded) starts the extension only when you go back to it. If a tab still doesn't skip, reload it. |
| Nothing happens at all | Open the popup and check that **Auto Skip** is **On**. |
| The **Skip** button stays on screen | On the YouTube tab, open DevTools (`F12`) → **Console** and look for lines starting with `[Skipstream]`. Also check whether the extension card in `chrome://extensions` shows an **Errors** button. |
| The counter doesn't go up | The counter only increases for ads that were actually skipped. The card YouTube shows after an ad isn't counted again. |

If the problem stays, open an issue and include the `[Skipstream]` console lines and any errors from the extension card.

## Project structure

```text
skipstream/
├── extension/            The extension root: what Chrome loads and what the store ZIP holds
│   ├── manifest.json     Extension manifest (Manifest V3): permissions, scripts, popup
│   ├── skipper.js        The Skipper: decides whether an ad can be skipped and skips it (all YouTube-specific rules)
│   ├── content.js        Runs on YouTube and YouTube Music: calls the Skipper when the player changes, handles on/off and counting
│   ├── background.js     Service worker: counts skips, updates the badge, starts the extension in open tabs
│   ├── popup/
│   │   ├── popup.html    Popup layout
│   │   ├── popup.css     Popup styles, including dark mode
│   │   └── popup.js      On/off switch, counter, and reset
│   └── icons/            Toolbar and store icons (16, 48, 128 px)
├── tests/                Tests run with `npm test`
├── scripts/
│   └── package-extension.ps1   Builds the store ZIP from extension/
├── store-assets/         Store screenshot, promo tile and their HTML sources in src/
├── docs/context/
│   └── glossary.md       The terms used in the code and docs
└── dist/                 Built ZIPs (not in git)
```

Everything Chrome runs lives in `extension/`, and only there. Tests, tools, docs and store images stay outside it, so they can never end up in the extension or the ZIP.

## Publishing

Run `.\scripts\package-extension.ps1` in PowerShell. It zips the contents of `extension/` into `dist/skipstream-v<version>.zip`, with `manifest.json` at the top as the store requires. Store listing text, permission reasons and the pre-publish checklist are in `CHROMEWEBSTORE.md`.

## Development

There is no build step. Edit the files in `extension/` directly, then:

1. Run the tests: `npm install` once, then `npm test`. They load `skipper.js` and `content.js` into a simulated YouTube player, and `background.js` with a stand-in for the `chrome` APIs, so they need no browser. GitHub Actions also runs them on every push and pull request (`.github/workflows/test.yml`).
2. Click the reload icon (↻) on the extension card in `chrome://extensions`.
3. Reload the YouTube or YouTube Music tab.

Useful places:

- **Skip rules, selectors and timings** are in `extension/skipper.js` (`SKIP_SELECTORS`, `SKIP_COOLDOWN_MS`, `PLAYOUT_S`, `END_MARGIN_S`). When YouTube changes its player, this is the file to fix, and `tests/skipper.test.js` is where to add a case for the change.
- **When checks run** (player changes, navigation, the 250 ms recheck while an ad shows) is in `extension/content.js` (`AD_RECHECK_MS`, `BACKUP_CHECK_MS`).
- **Terms** such as Skipper, Skip button and post-ad card are defined in `docs/context/glossary.md`.
- **Content script logs** show up in the YouTube tab's DevTools console, prefixed with `[Skipstream]`.
- **Service worker logs** are available from the **service worker** link on the extension card in `chrome://extensions`.

## License

[MIT](LICENSE)
