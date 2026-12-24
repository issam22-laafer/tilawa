/**
 * The website's Select (src/components/ui/Controls.tsx) for every <select> of the extension: Chrome draws the native open
 * list itself, so another one opens in its place. The <select> stays: it is the field, it keeps the value, it sends "change".
 */
import { t } from "./core.js";

/** From how many options on the list has a filter, as on the website. */
const MANY = 12;
const add = (parent, tag, props) => Object.assign(parent.appendChild(document.createElement(tag)), props);
/** Without what a hurried reader leaves out: vowels, hamzas, accents, and either kind of numbers. */
const plain = (s) =>
  s.normalize("NFD").replace(/[\p{M}\u0640]/gu, "").replace(/ٱ/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[’'`-]/g, "").toLowerCase();

const picker = document.createElement("div");
picker.id = "picker";
picker.popover = "manual";
const filter = add(add(picker, "div", { className: "filter" }), "input", { type: "text", autocomplete: "off", role: "combobox", ariaExpanded: "true" });
filter.setAttribute("aria-controls", "picker-list");
const list = add(picker, "ul", { id: "picker-list", role: "listbox", tabIndex: -1 });
/** The <select> whose list is open, the options shown and the one the keyboard is on. */
let field;
let fieldTop;
let shown = [];
let active = 0;
let typed = { text: "", at: 0 };

const focused = () => (filter.parentElement.hidden ? list : filter);
function goTo(i, block = "nearest") {
  active = Math.max(0, Math.min(shown.length - 1, i));
  for (const li of list.children) li.classList.toggle("active", li.dataset.i === String(active));
  const li = list.children[active];
  focused().setAttribute("aria-activedescendant", li?.id ?? "");
  if (block) li?.scrollIntoView({ block });
}
function draw() {
  const words = plain(filter.value.trim());
  shown = [...field.options].filter((o) => plain(o.text).includes(words));
  list.replaceChildren();
  for (const [i, o] of shown.entries()) {
    const li = add(list, "li", { id: `picker-${i}`, role: "option", textContent: o.text, ariaSelected: String(o.selected) });
    li.dataset.i = i;
  }
  if (!shown.length) add(list, "li", { className: "none", textContent: "—" });
}
/** Under the field, or over it where there is more room; as wide as the field, or as its words. */
function put() {
  const box = field.getBoundingClientRect();
  fieldTop = box.top;
  const [below, above] = [innerHeight - box.bottom - 12, box.top - 12];
  picker.style.minWidth = `${Math.min(innerWidth - 16, Math.max(box.width, 150))}px`;
  picker.style.maxHeight = "";
  const over = picker.offsetHeight > below && above > below;
  picker.style.maxHeight = `${Math.min(over ? above : below, 360)}px`;
  const { offsetWidth: width } = picker;
  const left = box.left + box.width / 2 < innerWidth / 2 ? box.left : box.right - width;
  picker.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, left))}px`;
  // Held by the edge next to the field: the filter makes the list shorter.
  picker.style.top = over ? "auto" : `${box.bottom + 4}px`;
  picker.style.bottom = over ? `${document.documentElement.clientHeight - box.top + 4}px` : "auto";
}
function open(select) {
  close();
  field = select;
  field.dataset.open = "";
  // In the top layer whatever the parent; inside it, the list keeps the field's place in the page.
  document.body.append(picker);
  const { fontFamily } = getComputedStyle(field);
  Object.assign(list, { lang: field.lang, ariaLabel: field.ariaLabel || field.labels[0]?.textContent || "" });
  list.style.fontFamily = fontFamily;
  filter.value = "";
  filter.placeholder = t("search");
  filter.ariaLabel = `${t("search")}: ${list.ariaLabel}`;
  filter.parentElement.hidden = field.options.length <= MANY;
  draw();
  picker.showPopover();
  put();
  focused().focus({ preventScroll: true });
  goTo(field.selectedIndex, "center");
}
function close({ back = false } = {}) {
  if (!field) return;
  const was = field;
  field = undefined;
  delete was.dataset.open;
  if (back) was.focus({ preventScroll: true });
  picker.hidePopover();
}
function pick(option) {
  if (!option) return;
  const select = field;
  close({ back: true });
  if (option.selected) return;
  select.value = option.value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

const isField = (el) => el instanceof HTMLSelectElement && !el.disabled;
document.addEventListener("mousedown", (e) => {
  if (e.button || !isField(e.target)) return;
  e.preventDefault(); // Chrome's own list
  if (field === e.target) close({ back: true });
  else open(e.target);
});
document.addEventListener("keydown", (e) => {
  if (!isField(e.target) || e.ctrlKey || e.metaKey || !["ArrowDown", "ArrowUp", "Enter", " ", "F4"].includes(e.key)) return;
  e.preventDefault();
  open(e.target);
});
picker.addEventListener("keydown", (e) => {
  const steps = { ArrowDown: active + 1, ArrowUp: active - 1, PageDown: active + 8, PageUp: active - 8 };
  const filtering = focused() === filter;
  if (!filtering) Object.assign(steps, { Home: 0, End: shown.length - 1 });
  if (e.key in steps) goTo(steps[e.key]);
  else if (e.key === "Enter" || (e.key === " " && !filtering)) pick(shown[active]);
  else if (e.key === "Escape") close({ back: true });
  else if (e.key === "Tab") return close({ back: true });
  else if (!filtering && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    // Typing goes to the first one that starts so.
    typed = { text: (e.timeStamp - typed.at < 1000 ? typed.text : "") + plain(e.key), at: e.timeStamp };
    const i = shown.findIndex((o) => plain(o.text).startsWith(typed.text));
    if (i >= 0) goTo(i);
  } else return;
  e.preventDefault();
  e.stopPropagation(); // Escape closes the list, not the panel around it
});
filter.addEventListener("input", () => {
  draw();
  goTo(0);
});
list.addEventListener("mousedown", (e) => e.preventDefault());
list.addEventListener("pointermove", (e) => e.target.dataset.i && Number(e.target.dataset.i) !== active && goTo(Number(e.target.dataset.i), null));
list.addEventListener("click", (e) => e.target.dataset.i && pick(shown[e.target.dataset.i]));
// A click elsewhere, another window, or the page moving under it.
picker.addEventListener("focusout", (e) => !picker.contains(e.relatedTarget) && close());
document.addEventListener("scroll", () => field && field.getBoundingClientRect().top !== fieldTop && close(), true);
addEventListener("resize", () => close());
