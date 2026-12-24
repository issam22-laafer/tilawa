/** The user's own shortcuts on the new tab page: names beside the logo, and a window to add, rename, move and remove them. */
import { siteOf, t } from "./core.js";

const MOST = 8;
const $ = (id) => document.getElementById(id);
const add = (parent, tag, props) => Object.assign(parent.appendChild(document.createElement(tag)), props);
const name = (el, words) => Object.assign(el, { ariaLabel: words, title: words });

const read = async () => (await chrome.storage.local.get("sites")).sites ?? [];
const save = (sites) => chrome.storage.local.set({ sites });

/** Names where they fit, else their first letters. */
export function placeShortcuts() {
  const nav = $("shortcuts");
  nav.classList.remove("letters");
  nav.classList.toggle("letters", nav.scrollWidth > nav.clientWidth);
}
export async function showShortcuts(settings) {
  const nav = $("shortcuts");
  nav.hidden = !settings.shortcuts;
  if (nav.hidden) return;
  const sites = await read();
  nav.ariaLabel = t("shortcuts");
  nav.replaceChildren();
  for (const site of sites) {
    const a = add(nav, "a", { href: site.url, title: `${site.name}\n${site.url}`, ariaLabel: site.name });
    add(a, "span", { textContent: site.name });
    add(a, "b", { textContent: [...site.name][0] });
  }
  const edit = name(add(nav, "button", { type: "button", id: "sites-open", className: "plus", onclick: open }), t(sites.length ? "shortcutsEdit" : "shortcutsAdd"));
  if (!sites.length) add(edit, "span", { textContent: t("shortcutsAdd") });
  placeShortcuts();
}

function say(key) {
  $("sites-note").textContent = key ? t(key) : "";
}
async function open() {
  say();
  $("site-form").reset();
  await showList();
  $("sites").showModal();
  $("site-address").focus();
}
async function showList() {
  const sites = await read();
  const list = $("site-list");
  list.replaceChildren();
  for (const [i, site] of sites.entries()) {
    const li = add(list, "li");
    const change = (key) => async (e) => {
      const next = siteOf(key === "url" ? e.target.value : site.url, key === "name" ? e.target.value : site.name);
      say(next ? "" : "shortcutsWrong");
      if (next) {
        sites[i] = next;
        await save(sites);
      }
      e.target.value = (next ?? site)[key];
    };
    name(add(li, "input", { type: "text", value: site.name, maxLength: 40, onchange: change("name") }), t("shortcutName"));
    name(add(li, "input", { type: "text", dir: "ltr", value: site.url, spellcheck: false, onchange: change("url") }), t("shortcutAddress"));
    const redo = async (next, at) => {
      await save(next);
      await showList();
      (list.children[Math.min(at, next.length - 1)]?.querySelector("button:not(:disabled)") ?? $("site-address")).focus();
    };
    const up = name(add(li, "button", { type: "button", className: "icon up", disabled: !i }), t("shortcutUp"));
    up.onclick = () => redo(sites.with(i - 1, sites[i]).with(i, sites[i - 1]), i - 1);
    name(add(li, "button", { type: "button", className: "icon bin" }), `${t("remove")}: ${site.name}`).onclick = () => redo(sites.toSpliced(i, 1), i);
  }
  $("site-form").hidden = sites.length >= MOST;
}

$("site-form").onsubmit = async (e) => {
  e.preventDefault();
  const site = siteOf($("site-address").value, $("site-name").value);
  say(site ? "" : "shortcutsWrong");
  if (!site) return $("site-address").focus();
  await save([...(await read()), site]);
  e.target.reset();
  await showList();
  $("site-address").focus();
};
