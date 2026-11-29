# CHROMEWEBSTORE.md — Skipstream

Single source of truth for Chrome Web Store listing metadata, permissions justifications, privacy disclosures, version history, and publishing readiness.

---

## Extension Identity

| Field | Value |
|-------|-------|
| **Extension Name** | Skipstream — Auto Skip Ads for YouTube & YouTube Music |
| **Short Description (≤132 chars)** | Skips skippable ads on YouTube and YouTube Music as soon as the Skip button appears. No tracking. |
| **Detailed Description** | See [Detailed Description](#detailed-description) below. |
| **Version** | 1.4.0 |
| **Manifest Version** | 3 |
| **Last Updated** | 2026-11-29 |
| **Developer Name** | Sojib RD |
| **Developer Email** | (add your email) |
| **Website** | (add your website or GitHub repo) |
| **Privacy Policy URL** | (optional — not required, the extension uses no sensitive permissions) |
| **Support Email** | (add support email) |

---

## Detailed Description

**Skipstream** ends skippable ads on YouTube and YouTube Music the moment YouTube shows the "Skip" button, so you don't have to click it.

**What it does:**
- Detects when a skippable ad is playing on YouTube or YouTube Music
- Watches for the moment YouTube shows the "Skip" button (usually after 5 seconds)
- Ends the ad instantly the moment the button appears
- Counts each skipped ad so you can see how many you've saved
- Keeps working as you move from one video to the next, with no page reload
- Starts working in YouTube tabs you already have open, right after install or update

**What it doesn't do:**
- Does not block non-skippable ads (those play normally)
- Does not dismiss the short card YouTube sometimes shows after an ad; YouTube removes it after a few seconds
- Does not work on mobile YouTube or embedded videos
- Does not collect or transmit any data — everything stays in your browser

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
A privacy policy is **not required** — the extension requests no sensitive permissions (only `storage` and `scripting`, the latter limited to youtube.com and music.youtube.com), collects no personal data, and makes no network requests. If you publish one anyway, it should state that no personal data is collected, explain the two local storage values (`enabled`, `skipCount`), and confirm nothing is transmitted to any server.

---

## Version History

| Version | Date | Summary |
|---------|------|---------|
| 1.4.0 | 2026-11-29 | Renamed to Skipstream. Added YouTube Music (`music.youtube.com`) support, including while it plays from the bottom bar with the player page closed. |
| 1.3.0 | 2026-11-29 | Removed `chrome.debugger` and its permission entirely — no more "started debugging this browser" bar. Video ads are ended directly once the Skip button appears. The card YouTube sometimes shows after an ad is left for YouTube to remove (a few seconds). Toolbar badge with the skip count, SPA navigation detection. Skip counter no longer loses counts when several tabs skip at once. Open YouTube tabs start working right after install/update without a reload (new `scripting` permission). Includes the unreleased 1.2.0 work. |
| 1.0.0 | 2026-11-17 | Initial release: core ad-skipping logic, popup UI, debugger-based trusted click |

---

## Assets Checklist

| Asset | Status | Notes |
|-------|--------|-------|
| Icon 16×16 | ✅ Exists | `icons/icon-16.png` |
| Icon 48×48 | ✅ Exists | `icons/icon-48.png` |
| Icon 128×128 | ✅ Exists | `icons/icon-128.png` |
| Screenshot 1 (1280×800 or 640×400) | ✅ Exists | `store-assets/skipstream-screenshot-1280x800.png`: popup with the on/off switch and counter, beside the key points (the count shown is an example) |
| Screenshot 2 (optional) | ❌ Needed | Show counter incrementing after skip |
| Promo tile 440×280 (optional) | — | Not required but recommended |
| Marquee 1400×560 (optional) | — | Not required but recommended |

**Screenshots must be created before submission.**

---

## Pre-Publish Checklist

Run through this list before every submission:

- [ ] **Manifest V3** — `manifest_version: 3`, no V2 APIs
- [ ] **Icons** — All referenced icon files exist at correct dimensions (16, 48, 128)
- [ ] **Permissions justified** — Every permission and host_permission has a specific plain-English reason above
- [ ] **Privacy practices form** — Filled in to match the Privacy & Data Use section (privacy policy URL optional, see above)
- [ ] **Screenshots** — At least one at 1280×800 or 640×400
- [ ] **ZIP contents** — Built with `.\package-extension.ps1`, which packs only `manifest.json`, `background.js`, `content.js`, `popup/`, `icons/`. Excludes `.git/`, `.claude/`, `node_modules/`, `.env`, `README.md`, `CHROMEWEBSTORE.md`
- [ ] **Version bump** — `manifest.json` version matches this document
- [ ] **Description** — Detailed description leads with function, not feeling
- [ ] **No implementation details in store copy** — "MutationObserver", "service worker", "debugger" removed from user-facing text

---

## Known Review Risks

| Risk | Mitigation |
|------|------------|
| "Skips ads" language may be flagged as ad-blocking | Description clarifies: only skips **skippable** ads **after** YouTube shows the Skip button. Does not block non-skippable ads. |
| `scripting` permission may draw a closer look | Justification states it runs only the extension's bundled script, only on youtube.com tabs, only on install/update. |
| `https://www.youtube.com/*` and `https://music.youtube.com/*` host permissions | Justified precisely: the content script only detects ads and locates the Skip button, and the extension does nothing on any other site. |

---

## Store Listing Copy (Ready to Copy-Paste)

### Short Description (≤132 chars)
Skips skippable ads on YouTube and YouTube Music as soon as the Skip button appears. No tracking.

### Detailed Description
Skipstream ends skippable ads on YouTube and YouTube Music the moment YouTube shows the "Skip" button, so you don't have to click it.

**What it does:**
- Detects when a skippable ad is playing on YouTube or YouTube Music
- Watches for the moment YouTube shows the "Skip" button (usually after 5 seconds)
- Ends the ad instantly the moment the button appears
- Counts each skipped ad so you can see how many you've saved
- Keeps working as you move from one video to the next, with no page reload
- Starts working in YouTube tabs you already have open, right after install or update

**What it doesn't do:**
- Does not block non-skippable ads (those play normally)
- Does not work on mobile YouTube or embedded videos
- Does not collect or transmit any data — everything stays in your browser

**Permissions explained:**
- **Storage** — Remembers your on/off setting and skipped-ad count locally
- **YouTube access** — Runs only on youtube.com and music.youtube.com
- **Scripting** — Starts the extension in YouTube and YouTube Music tabs that were already open when you install or update it

No tracking. No accounts. No data leaves your browser.

---

## Post-Publish Notes

- After publishing, update the OAuth client (if using Google sign-in) with the store-assigned extension ID
- Monitor the "Reviews" tab in Chrome Developer Dashboard for user feedback
- Keep this file updated with each release