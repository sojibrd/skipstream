# CHROMEWEBSTORE.md — Skipstream

Single source of truth for Chrome Web Store listing metadata, permissions justifications, privacy disclosures, version history, and publishing readiness.

---

## Extension Identity

| Field | Value |
|-------|-------|
| **Extension Name** | Skipstream — Auto Ad Skipper |
| **Short Description (≤132 chars)** | Skips skippable ads on YouTube and YouTube Music as soon as the Skip button appears. No tracking. |
| **Detailed Description** | See [Store Listing Copy](#store-listing-copy-ready-to-copy-paste) below. |
| **Version** | 1.4.3 |
| **Manifest Version** | 3 |
| **Last Updated** | 2026-11-29 |
| **Developer Name** | Sojib RD |
| **Developer Email** | Set in the Developer Dashboard (kept out of this public repo) |
| **Website** | https://github.com/sojibrd/skipstream |
| **Privacy Policy URL** | https://github.com/sojibrd/skipstream/blob/master/PRIVACY.md |
| **Support URL** | https://github.com/sojibrd/skipstream/issues |

---

## Single Purpose

Ends skippable ads on YouTube and YouTube Music as soon as YouTube shows the Skip button.

---

## Permissions Justification

Every permission and host permission must have a specific, plain-English reason the review team can understand. **"Needed for the extension to work" is not acceptable.**

### Permissions

| Permission | Justification |
|------------|---------------|
| `storage` | Stores two values locally: (1) whether auto-skip is enabled (`enabled` boolean), and (2) a counter of how many ads have been skipped (`skipCount` integer). Data never leaves the browser. |
| `scripting` | Used only right after the extension is installed or updated, to start the extension's own bundled script in YouTube tabs that were already open, so the user doesn't have to reload them. It never runs code from outside the extension, and only on `https://www.youtube.com/*` and `https://music.youtube.com/*` tabs. |

### Host Permissions

| Host Permission | Justification |
|-----------------|---------------|
| `https://www.youtube.com/*` | The content script runs on YouTube pages to detect ads and locate the Skip button. |
| `https://music.youtube.com/*` | The same content script runs on YouTube Music, which uses the same player and the same Skip button. The extension has no functionality on any other site. |

---

## Privacy & Data Use

### Data Collected
| Data | Where Stored | Purpose | Transmitted? |
|------|--------------|---------|--------------|
| `enabled` (boolean) | `chrome.storage.local` | Remembers user's on/off preference across sessions | No |
| `skipCount` (integer) | `chrome.storage.local` | Shows user how many ads were skipped | No |

### Data Not Collected
- No personal identifiers (email, name, IP)
- No browsing history
- No video titles, URLs, or watch history
- No analytics, telemetry, or crash reports
- No third-party requests of any kind

### Privacy Policy
Published as [`PRIVACY.md`](PRIVACY.md) at https://github.com/sojibrd/skipstream/blob/master/PRIVACY.md. Paste that URL into the dashboard's privacy policy field. It states that no personal data is collected, explains the two local storage values (`enabled`, `skipCount`), and confirms nothing is transmitted to any server. Keep it in step with the Privacy & Data Use section above.

---

## Version History

| Version | Date | Summary |
|---------|------|---------|
| 1.4.3 | 2026-11-30 | When two ads play in a row, the second is skipped as soon as it starts if the screen between them offered Skip, instead of playing until its own Skip button appears (about 5 s). The Skip button on that card is now clicked once too, so the card can close at once where YouTube accepts the click. A new console line explains why an ad was not skipped 6 s in, to pin down YouTube changes. |
| 1.4.2 | 2026-11-29 | Internal change, nothing visible to users: the skip rules moved from `content.js` into a new `skipper.js`, now covered by automated tests (`npm test`). The content script also stops listening for setting changes when a newer copy replaces it after an update. `background.js` now reads the sites and script files to start in open tabs from the manifest, so they are listed in one place, and the skip counter is covered by tests, including the case where several tabs skip at once. `package-extension.ps1` no longer picks up same-named files from `node_modules/`. The repository was rearranged: everything Chrome runs moved into `extension/`, the packaging script into `scripts/` (it now zips `extension/` whole, into `dist/`), and the glossary to `docs/context/glossary.md`. The ZIP contents are unchanged. |
| 1.4.1 | 2026-11-29 | Renamed to "Skipstream — Auto Ad Skipper" so the name carries no third-party trademark. New teal icon and accent colour in place of red, so nothing suggests a link to YouTube. No change to how ads are skipped. |
| 1.4.0 | 2026-11-29 | Renamed to Skipstream. Added YouTube Music (`music.youtube.com`) support, including while it plays from the bottom bar with the player page closed. |
| 1.3.0 | 2026-11-29 | Removed `chrome.debugger` and its permission entirely — no more "started debugging this browser" bar. Video ads are ended directly once the Skip button appears. The card YouTube sometimes shows after an ad is left for YouTube to remove (a few seconds). Toolbar badge with the skip count, SPA navigation detection. Skip counter no longer loses counts when several tabs skip at once. Open YouTube tabs start working right after install/update without a reload (new `scripting` permission). Includes the unreleased 1.2.0 work. |
| 1.0.0 | 2026-11-17 | Initial release: core ad-skipping logic, popup UI, debugger-based trusted click |

---

## Assets Checklist

| Asset | Status | Notes |
|-------|--------|-------|
| Icon 16×16 | ✅ Exists | `extension/icons/icon-16.png` |
| Icon 48×48 | ✅ Exists | `extension/icons/icon-48.png` |
| Icon 128×128 | ✅ Exists | `extension/icons/icon-128.png` |
| Screenshot 1 (1280×800 or 640×400) | ✅ Exists | `store-assets/skipstream-screenshot-1280x800.png`: popup with the on/off switch and counter, beside the key points (the count shown is an example) |
| Screenshot 2 (optional) | — | Not required |
| Promo tile 440×280 (optional) | ✅ Exists | `store-assets/skipstream-promo-440x280.png` |
| Marquee 1400×560 (optional) | — | Not required |

The store assets are rendered from HTML in `store-assets/src/` with headless Chrome; see the comment at the top of each file.

---

## Pre-Publish Checklist

Run through this list before every submission:

- [ ] **Manifest V3** — `manifest_version: 3`, no V2 APIs
- [ ] **Icons** — All referenced icon files exist at correct dimensions (16, 48, 128)
- [ ] **Permissions justified** — Every permission and host_permission has a specific plain-English reason above
- [ ] **Privacy practices form** — Filled in to match the Privacy & Data Use section, with the privacy policy URL above
- [ ] **Developer email** — Set and verified in the Developer Dashboard (not stored in this repo)
- [ ] **Screenshots** — At least one at 1280×800 or 640×400
- [ ] **ZIP contents** — Built with `.\scripts\package-extension.ps1`, which zips the contents of `extension/` (the extension root) into `dist/`, with `manifest.json` at the top of the ZIP. Nothing outside `extension/` can end up in it: tests, tools, docs and store assets live outside.
- [ ] **Version bump** — `manifest.json` version matches this document
- [ ] **Name** — `manifest.json` name matches the Extension Name above
- [ ] **Description** — Detailed description leads with function, not feeling, and is plain text (the store shows markdown symbols literally)
- [ ] **No implementation details in store copy** — "MutationObserver", "service worker", "debugger" removed from user-facing text

---

## Known Review Risks

| Risk | Mitigation |
|------|------------|
| "Skips ads" language may be flagged as ad-blocking | Description clarifies: only skips **skippable** ads **after** YouTube shows the Skip button. Does not block non-skippable ads. |
| Use of the YouTube trademark | The extension name carries no third-party name. "YouTube" and "YouTube Music" appear only in the descriptions, to say which sites it works on. The icon is teal, not YouTube red, and uses a generic skip symbol. |
| `scripting` permission may draw a closer look | Justification states it runs only the extension's bundled script, only on youtube.com tabs, only on install/update. |
| `https://www.youtube.com/*` and `https://music.youtube.com/*` host permissions | Justified precisely: the content script only detects ads and locates the Skip button, and the extension does nothing on any other site. |

---

## Store Listing Copy (Ready to Copy-Paste)

The Chrome Web Store shows the description as plain text: `**bold**` and `- ` bullets would appear literally. Copy the block below as is.

### Short Description (≤132 chars)

```text
Skips skippable ads on YouTube and YouTube Music as soon as the Skip button appears. No tracking.
```

### Detailed Description

```text
Skipstream ends skippable ads on YouTube and YouTube Music the moment YouTube shows the Skip button, so you don't have to click it.

WHAT IT DOES
• Ends a skippable ad as soon as its Skip button appears
• Works on YouTube and YouTube Music, including while music plays from the bottom bar
• Handles two ads in a row: when the screen between them offers Skip, the second ad is skipped as soon as it starts
• Keeps working as you move from one video or song to the next
• Starts working in tabs you already have open, right after install or update
• Counts the ads it skipped, shown in the popup and on the toolbar icon

WHAT IT DOESN'T DO
• It does not block ads. Ads that YouTube does not let you skip play as usual.
• It does not close the short card YouTube sometimes shows after an ad; it stays a few seconds. An ad that follows it is skipped right away.
• It does not work on mobile YouTube or on videos embedded in other websites.

HOW TO USE
1. Install the extension and open YouTube or YouTube Music.
2. Watch or listen as usual. When a skippable ad's Skip button appears, the ad ends.
3. Click the toolbar icon to turn Auto Skip on or off, see the count, or reset it.

PRIVACY
Skipstream collects no data and makes no network requests. It stores only your on/off setting and the skip count, on your computer. Privacy policy: https://github.com/sojibrd/skipstream/blob/master/PRIVACY.md

PERMISSIONS
• Read and change your data on youtube.com and music.youtube.com: needed to see when an ad is playing and when its Skip button appears. The extension runs on no other site.
• Storage: remembers your on/off setting and the skip count.

SUPPORT
Found a problem or have a suggestion? Open an issue at https://github.com/sojibrd/skipstream/issues

Skipstream is not affiliated with or endorsed by YouTube or Google.
```

---

## Post-Publish Notes

- Monitor the "Reviews" tab in Chrome Developer Dashboard for user feedback
- Replace the GitHub homepage link (currently the latest release) with the store listing URL
- Keep this file updated with each release
