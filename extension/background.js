import { ALARM, SITE, TIMES, adhkarStillFit, allowedFrom, dueAlert, ensureScheduled, getSettings, itemOf, notify, notifyAdhkar, notifyPrayer, pageOf, pickNext, schedule, scheduleTimes, toggleSaved } from "./core.js";

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "install") {
    await ensureScheduled();
    // The first one right away: it shows that the extension works, and whether the system lets it notify.
    await remind();
  } else if (reason === "update") {
    const s = await getSettings();
    await schedule(s, { keep: true });
    await scheduleTimes(s);
    const { reopen = [] } = await chrome.storage.local.get("reopen");
    await chrome.storage.local.remove(["reopen", "update"]);
    for (const id of reopen) await chrome.tabs.update(id, { url: "chrome://newtab/" }).catch(() => {});
  }
});
// Said on the new tab page and in the popup (offerUpdate in core.js).
chrome.runtime.onUpdateAvailable.addListener(({ version }) => void chrome.storage.local.set({ update: version }));
/** Installs the new version that waits. Chrome closes the extension's tabs then, and itself with the last one: they show Chrome's own page before, and come back after. */
async function install() {
  const reopen = [...new Set((await chrome.runtime.getContexts({ contextTypes: ["TAB"] })).map((c) => c.tabId))];
  await chrome.storage.local.set({ reopen });
  await Promise.allSettled(reopen.map((id) => chrome.tabs.update(id, { url: "chrome://new-tab-page/" })));
  // Until they have left.
  for (let i = 0; i < 20 && (await chrome.runtime.getContexts({ contextTypes: ["TAB"] })).length; i++) await new Promise((done) => setTimeout(done, 50));
  chrome.runtime.reload();
}
chrome.runtime.onMessage.addListener((message) => void (message === "update" && install()));
chrome.runtime.onStartup.addListener(() => void ensureScheduled());

chrome.alarms.onAlarm.addListener(async ({ name, scheduledTime }) => {
  const s = await getSettings();
  const now = Date.now();
  if (name === ALARM) {
    await schedule(s);
    // An alarm missed while Chrome was closed comes at the next start, which may be a quiet hour.
    if (s.on && allowedFrom(s, now).getTime() <= now) await remind();
  } else if (name in TIMES) {
    await TIMES[name](s);
    if (!s.on) return;
    if (name === "prayer") {
      const prayer = s.place && dueAlert(s, now);
      if (prayer) await notifyPrayer(prayer, s, now);
    } else {
      const which = name.split("-")[1];
      if (adhkarStillFit(s, which, scheduledTime, now)) await notifyAdhkar(which, s);
    }
  }
});

async function remind() {
  const s = await getSettings();
  await notify(await pickNext(s), s);
}

// The keyboard shortcut.
chrome.commands.onCommand.addListener((command) => void (command === "show-now" && remind()));

// A tap opens the ayah or the prayer times on the site, or the adhkar to read, in a small window that works offline.
chrome.notifications.onClicked.addListener(async (id) => {
  const [kind, which] = id.split("|");
  await chrome.notifications.clear(id);
  if (kind === "adhkar") return void (await chrome.windows.create({ url: `popup.html?tab=adhkar&which=${which}`, type: "popup", width: 420, height: 700 }));
  if (kind === "prayer") return void (await chrome.tabs.create({ url: `${SITE}/prayer-times` }));
  const item = await itemOf(id);
  if (item) await chrome.tabs.create({ url: pageOf(item) });
});
chrome.notifications.onButtonClicked.addListener(async (id, button) => {
  if (button === 0) return remind();
  const item = await itemOf(id);
  if (item) await toggleSaved(item.id);
  await chrome.notifications.clear(id);
});
