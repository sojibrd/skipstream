// An in-memory stand-in for the chrome.* APIs background.js uses: the second
// adapter at the `chrome` seam (the browser is the first). Storage calls are
// asynchronous with a small delay, as in the browser, so ordering bugs such
// as lost counts show up in tests.
const fs = require('node:fs');
const path = require('node:path');

const MANIFEST = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'extension', 'manifest.json'), 'utf8'));
const tick = () => new Promise((resolve) => setTimeout(resolve, 1));

function makeFakeChrome({ tabs = [] } = {}) {
  const store = {};
  const storageListeners = [];
  const messageListeners = [];
  const installedListeners = [];
  const record = { badgeText: [], queries: [], injected: [] };

  const chrome = {
    storage: {
      local: {
        async get(keys) {
          await tick();
          const list = typeof keys === 'string' ? [keys] : keys;
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
        },
        async set(items) {
          await tick();
          const changes = {};
          for (const [key, value] of Object.entries(items)) {
            changes[key] = { oldValue: store[key], newValue: value };
            store[key] = value;
          }
          for (const listener of storageListeners) listener(changes, 'local');
        },
      },
      onChanged: { addListener: (fn) => storageListeners.push(fn) },
    },
    action: {
      async setBadgeText({ text }) { record.badgeText.push(text); },
      async setBadgeBackgroundColor() {},
    },
    runtime: {
      getManifest: () => MANIFEST,
      onMessage: { addListener: (fn) => messageListeners.push(fn) },
      onInstalled: { addListener: (fn) => installedListeners.push(fn) },
      onStartup: { addListener() {} },
    },
    tabs: {
      async query(filter) { record.queries.push(filter); return tabs; },
    },
    scripting: {
      async executeScript({ target, files }) { record.injected.push({ tabId: target.tabId, files }); },
    },
  };

  // Sends a message the way a content script would, and resolves with the reply.
  function sendMessage(message, sender = { tab: { id: 1 } }) {
    return new Promise((resolve) => {
      let replied = false;
      for (const listener of messageListeners) {
        const keepOpen = listener(message, sender, (reply) => { replied = true; resolve(reply); });
        if (!keepOpen && !replied) resolve(undefined);
      }
    });
  }

  const install = (reason = 'install') => Promise.all(installedListeners.map((fn) => fn({ reason })));

  return { chrome, store, record, sendMessage, install, manifest: MANIFEST };
}

module.exports = { makeFakeChrome };
