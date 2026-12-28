// Panels that open from the bottom on phones (`.sheet` in global.css) close when their heading is dragged down.
// They also have a close button, for people who cannot drag.
const phone = matchMedia("(max-width: 700px)");

// Tapping outside closes a panel, but the browser would also follow the link that was tapped: ignore that click.
let outside = false;
addEventListener(
  "pointerdown",
  (e) => {
    const open = phone.matches && document.querySelector(".sheet:popover-open");
    outside = !!open && !open.contains(e.target as Node);
  },
  true,
);
addEventListener(
  "click",
  (e) => {
    if (!outside) return;
    outside = false;
    e.preventDefault();
    e.stopPropagation();
  },
  true,
);

for (const sheet of document.querySelectorAll<HTMLElement>(".sheet")) {
  const head = sheet.querySelector<HTMLElement>(".sheet-head")!;
  let start: PointerEvent | undefined;

  // Safari hides a closed popover at once: keep it on screen while it slides out.
  if (!CSS.supports("overlay", "auto")) {
    sheet.addEventListener("beforetoggle", (e) => {
      sheet.style.display =
        phone.matches && e.newState === "closed" ? "flex" : "";
    });
    sheet.addEventListener("toggle", async (e) => {
      if (e.newState === "open") return;
      await Promise.allSettled(sheet.getAnimations().map((a) => a.finished));
      if (!sheet.matches(":popover-open")) sheet.style.display = "";
    });
  }

  head.addEventListener("pointerdown", (e) => {
    if (!phone.matches || !e.isPrimary || (e.target as Element).closest("button"))
      return;
    start = e;
    head.setPointerCapture(e.pointerId);
    sheet.style.transition = "none";
  });
  // Otherwise Safari selects the text behind the panel with a mouse, and Chrome ignores the next tap after a flick.
  for (const type of ["mousedown", "touchstart"])
    head.addEventListener(
      type,
      (e) => {
        if (start) e.preventDefault();
      },
      { passive: false },
    );
  head.addEventListener("pointermove", (e) => {
    if (start)
      sheet.style.translate = `0 ${Math.max(0, e.clientY - start.clientY)}px`;
  });
  const release = (e: PointerEvent) => {
    if (!start) return;
    const distance = e.clientY - start.clientY;
    const speed = distance / (e.timeStamp - start.timeStamp || 1);
    start = undefined;
    // Without these, the style sheet takes over from where the finger left it.
    sheet.style.transition = "";
    // A quarter of the panel, or a quick flick in px/ms.
    if (
      e.type === "pointerup" &&
      (distance > sheet.offsetHeight / 4 || (distance > 20 && speed > 0.4))
    )
      sheet.hidePopover();
    sheet.style.translate = "";
  };
  head.addEventListener("pointerup", release);
  head.addEventListener("pointercancel", release);
  head.addEventListener("lostpointercapture", release);
}
