/// <reference lib="webworker" />
// Steady tick for adhan checks. Worker timers are throttled far less than page timers in background tabs.
setInterval(() => self.postMessage(Date.now()), 15_000);
