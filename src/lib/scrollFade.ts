/**
 * .tab-scroller fades its far edge while more is off-screen. This keeps data-end="true" on every scroller
 * that is scrolled to its end or has nothing to scroll, so the fade never dims a fully visible last item.
 */
function update(el: HTMLElement) {
  const max = el.scrollWidth - el.clientWidth;
  el.dataset.end = String(max <= 1 || Math.abs(el.scrollLeft) >= max - 1); // scrollLeft is negative in RTL
}

export function watchScrollFades() {
  const ro = new ResizeObserver((entries) => entries.forEach((e) => update(e.target as HTMLElement)));
  const watched = new WeakSet<HTMLElement>();
  let frame = 0;
  const scan = () => {
    frame = 0;
    document.querySelectorAll<HTMLElement>(".tab-scroller").forEach((el) => {
      if (!watched.has(el)) {
        watched.add(el);
        ro.observe(el);
      }
      update(el); // content may have changed without a resize
    });
  };
  document.addEventListener("scroll", (e) => e.target instanceof HTMLElement && e.target.classList.contains("tab-scroller") && update(e.target), true);
  new MutationObserver(() => (frame ||= requestAnimationFrame(scan))).observe(document.body, { childList: true, subtree: true });
  scan();
}
