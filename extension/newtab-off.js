// Chrome can't be told to stop using this page while the extension is on. When the user turned it off, it gives the tab
// back to Chrome's own page, before anything shows. (The choice is copied here from chrome.storage, which answers later.)
function leave() {
  document.documentElement.hidden = true;
  chrome.tabs.getCurrent((tab) => chrome.tabs.update(tab.id, { url: "chrome://new-tab-page/" }).catch(() => (document.documentElement.hidden = false)));
}
if (localStorage.getItem("newtab") === "off") leave();
