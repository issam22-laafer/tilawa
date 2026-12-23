// Before the first paint: the chosen theme, from the copy popup.js keeps here (chrome.storage only answers later).
document.documentElement.dataset.theme = localStorage.getItem("theme") ?? "light";
// Opened from an adhkar notification, in a window of its own instead of the popup.
if (location.search) document.documentElement.dataset.window = "";
