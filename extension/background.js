import { ALARM, allowedFrom, ensureScheduled, getSettings, itemOf, notify, pageOf, pickNext, schedule, toggleSaved } from "./core.js";

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "install") {
    await ensureScheduled();
    // The first one right away: it shows that the extension works, and whether the system lets it notify.
    await remind();
  } else if (reason === "update") await schedule(await getSettings(), { keep: true });
});
chrome.runtime.onStartup.addListener(() => void ensureScheduled());

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM) return;
  const s = await getSettings();
  await schedule(s);
  // An alarm missed while Chrome was closed comes at the next start, which may be a quiet hour.
  const now = Date.now();
  if (s.on && allowedFrom(s, now).getTime() <= now) await remind();
});

async function remind() {
  const s = await getSettings();
  await notify(await pickNext(s), s);
}

// The keyboard shortcut.
chrome.commands.onCommand.addListener((command) => void (command === "show-now" && remind()));

// A tap opens the ayah (or the adhkar) on the site.
chrome.notifications.onClicked.addListener(async (id) => {
  const item = await itemOf(id);
  await chrome.notifications.clear(id);
  if (item) await chrome.tabs.create({ url: pageOf(item) });
});
chrome.notifications.onButtonClicked.addListener(async (id, button) => {
  if (button === 0) return remind();
  const item = await itemOf(id);
  if (item) await toggleSaved(item.id);
  await chrome.notifications.clear(id);
});
