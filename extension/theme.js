// Before the first paint: the chosen theme, from the copy popup.js keeps here (chrome.storage only answers later).
document.documentElement.dataset.theme = localStorage.getItem("theme") ?? "light";
for (const [name, color] of Object.entries(JSON.parse(localStorage.getItem("colors") ?? "{}"))) document.documentElement.style.setProperty(name, color); // look.js
// Opened from an adhkar notification, in a window of its own instead of the popup.
if (location.search) document.documentElement.dataset.window = "";
