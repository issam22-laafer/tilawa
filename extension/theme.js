// Before the first paint: the chosen theme, from the copy popup.js keeps here (chrome.storage only answers later).
document.documentElement.dataset.theme = localStorage.getItem("theme") ?? "auto";
