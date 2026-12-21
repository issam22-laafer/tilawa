import { ALARM, ensureScheduled, getSettings, isQuiet, notify, pageOf, pickNext } from "./core.js";

chrome.runtime.onInstalled.addListener(({ reason }) => {
  void ensureScheduled();
  // The first one right away: it shows that the extension works, and whether the system lets it notify.
  if (reason === "install") void remind();
});
chrome.runtime.onStartup.addListener(() => void ensureScheduled());

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM) return;
  const s = await getSettings();
  if (s.on && !isQuiet(s)) await remind();
});

async function remind() {
  const s = await getSettings();
  await notify(await pickNext(s.kind), s.sticky);
}

// A tap opens the ayah (or the adhkar) on the site.
chrome.notifications.onClicked.addListener(async (id) => {
  const { last } = await chrome.storage.local.get("last");
  await chrome.notifications.clear(id);
  await chrome.tabs.create({ url: pageOf(last) });
});
