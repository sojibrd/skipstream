# Skipstream Privacy Policy

Effective date: 29 November 2026

Skipstream is a Chrome extension that skips skippable ads on YouTube and YouTube Music once YouTube shows the Skip button. This policy explains what the extension does with data.

## Summary

Skipstream does not collect, send, sell or share any personal data. Nothing leaves your browser.

## What the extension stores

Skipstream keeps two values in Chrome's local extension storage (`chrome.storage.local`) on your computer:

| Value | What it holds | Why |
|---|---|---|
| `enabled` | Whether Auto Skip is on or off | Remembers your choice from the popup |
| `skipCount` | How many ads have been skipped | Shows the count in the popup and on the toolbar badge |

These values are not synced to your Google account and are never sent anywhere. Removing the extension deletes them. The **Reset** button in the popup sets `skipCount` back to 0.

## What the extension reads

On `www.youtube.com` and `music.youtube.com`, Skipstream looks at the video player on the page to tell whether an ad is playing and whether YouTube is showing the Skip button. It does not read or record what you watch or listen to, your search history, your account, or anything outside the player. It runs on no other website.

## Network requests

Skipstream makes no network requests. It has no servers, analytics, telemetry, crash reporting, advertising or third-party code.

## Permissions

| Permission | Use |
|---|---|
| `storage` | Saves the two values above on your computer |
| `scripting` | Right after an install or update, starts the extension's own bundled script in YouTube and YouTube Music tabs that were already open, so they don't need a reload |
| `https://www.youtube.com/*`, `https://music.youtube.com/*` | Lets the extension run on those two sites, and nowhere else |

## Children

Skipstream does not knowingly collect data from anyone, including children, because it collects no data at all.

## Changes to this policy

If the extension ever starts handling data differently, this policy will be updated first and the effective date above will change. The history of this file is public in the repository.

## Contact

Questions about this policy can be asked by opening an issue at <https://github.com/sojibrd/skipstream/issues>.
