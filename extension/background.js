// Skipstream — background service worker
// Owns the skipped-ad counter and the toolbar badge, and starts the content
// script in YouTube and YouTube Music tabs that were already open when the extension was
// installed or updated.

async function updateBadge(count) {
  try {
    const text = count > 0 ? (count > 999 ? '999+' : String(count)) : '';
    await chrome.action.setBadgeText({ text });
    await chrome.action.setBadgeBackgroundColor({ color: '#0d9488' });
  } catch (err) {
    console.warn('[Skipstream] Could not update badge:', err);
  }
}

async function refreshBadge() {
  try {
    const { skipCount = 0 } = await chrome.storage.local.get('skipCount');
    await updateBadge(skipCount);
  } catch (err) {
    console.warn('[Skipstream] Could not read counter:', err);
  }
}

// Every YouTube tab reports its skips here, and the increments run one after
// another. A read-then-write done in each tab loses a count when two tabs
// skip at the same moment. The chain holds only work in flight, so losing it
// when the worker stops loses nothing.
let counterQueue = Promise.resolve();

function countSkip() {
  const previous = counterQueue;
  counterQueue = (async () => {
    await previous; // never rejects: each step catches its own error
    try {
      const { skipCount = 0 } = await chrome.storage.local.get('skipCount');
      await chrome.storage.local.set({ skipCount: skipCount + 1 });
    } catch (err) {
      console.warn('[Skipstream] Could not update counter:', err);
    }
  })();
  return counterQueue;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'skipped' || !sender.tab) return false;
  (async () => {
    await countSkip();
    sendResponse({ ok: true });
  })();
  return true; // reply comes asynchronously
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && 'skipCount' in changes) {
    updateBadge(changes.skipCount.newValue ?? 0);
  }
});

// Tabs open before an install or update have no working content script: on
// update the old copy stops itself. Start the current one in each of them.
// The sites and the script files come from the manifest's content script
// entry, so adding a site or a script is done in manifest.json alone.
async function injectIntoOpenTabs() {
  const { matches, js } = chrome.runtime.getManifest().content_scripts[0];
  let tabs = [];
  try {
    tabs = await chrome.tabs.query({ url: matches });
  } catch (err) {
    console.warn('[Skipstream] Could not list YouTube tabs:', err);
    return;
  }
  await Promise.all(tabs.map(async (tab) => {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: js });
    } catch {
      // Discarded, still loading, or showing an error page: the manifest
      // content script runs there once the page loads.
    }
  }));
}

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await refreshBadge();
  if (reason === 'install' || reason === 'update') await injectIntoOpenTabs();
});

chrome.runtime.onStartup.addListener(refreshBadge);
