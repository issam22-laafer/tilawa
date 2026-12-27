/**
 * What is under the open screen, so Back can go up the app as phone apps do instead of replaying every address visited.
 * The browser only tells how many entries there are; this keeps, for each, its path and how it was opened. Imported
 * before the router, whose own entries (and those of the sheets) all pass through here.
 */
export interface Entry {
  path: string; // with its query
  /** Reached from the navigation bar: what is under it belongs to another section. */
  tab?: boolean;
}

const KEY = "back-stack";
type State = { pos?: number; usr?: { restorePath?: boolean } | null } | null;
const read = (): Entry[] => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};

let pos = (history.state as State)?.pos ?? 0;
let entries = (history.state as State)?.pos == null ? [] : read();

const record = (state: State) => {
  entries = entries.slice(0, pos + 1);
  entries[pos] = { path: location.pathname + location.search, tab: !!state?.usr?.restorePath || undefined };
  sessionStorage.setItem(KEY, JSON.stringify(entries));
};
const push = history.pushState.bind(history);
const replace = history.replaceState.bind(history);
history.pushState = (state, title, url) => {
  pos++;
  push({ ...state, pos }, title, url);
  record(state as State);
};
history.replaceState = (state, title, url) => {
  // Replacing the top of the stack keeps what the browser still has ahead of it, which nothing here goes to.
  replace({ ...state, pos }, title, url);
  record(state as State);
};
window.addEventListener("popstate", () => (pos = (history.state as State)?.pos ?? pos), true);
if (!entries[pos]) history.replaceState(history.state, "");

/** The entries under the open one, the nearest first. */
export const below = () => entries.slice(0, pos).reverse();
export const top = () => entries[pos] as Entry | undefined;
