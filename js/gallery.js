/* Галерея: фильтр по темам и просмотр в модальном окне (стрелки, клавиатура, свайп). */
(function () {
  "use strict";
  const grid = document.getElementById("gallery");
  const box = document.getElementById("lightbox");
  if (!grid || !box) return;

  const items = Array.from(grid.querySelectorAll(".g-item"));
  const chips = Array.from(document.querySelectorAll(".filter-chip"));
  const img = box.querySelector(".lb-img");
  const title = box.querySelector(".lb-title");
  const caption = box.querySelector(".lb-caption");
  const counter = box.querySelector(".lb-counter");
  let visible = items.slice();
  let index = 0;
  let opener = null;

  chips.forEach((chip) => chip.addEventListener("click", () => {
    const f = chip.dataset.filter;
    chips.forEach((c) => { c.classList.toggle("is-active", c === chip); c.setAttribute("aria-pressed", String(c === chip)); });
    items.forEach((it) => {
      const show = f === "all" || it.dataset.group === f;
      it.classList.toggle("is-hidden", !show);
      if (show && !window.KK.reduceMotion) { it.style.animation = "none"; void it.offsetWidth; it.style.animation = "cardIn .45s cubic-bezier(.22,.9,.3,1) both"; }
    });
    visible = items.filter((it) => !it.classList.contains("is-hidden"));
  }));

  function show(i) {
    index = (i + visible.length) % visible.length;
    const btn = visible[index].querySelector(".g-btn");
    img.src = btn.dataset.full;
    img.alt = btn.querySelector("img").alt;
    title.textContent = btn.dataset.title;
    caption.textContent = btn.dataset.caption;
    counter.textContent = (index + 1) + " / " + visible.length;
    if (!window.KK.reduceMotion) { img.classList.remove("is-changing"); void img.offsetWidth; img.classList.add("is-changing"); }
  }

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".g-btn");
    if (!btn) return;
    opener = btn;
    show(visible.indexOf(btn.closest(".g-item")));
    box.showModal();
  });
  box.querySelector(".lb-prev").addEventListener("click", () => show(index - 1));
  box.querySelector(".lb-next").addEventListener("click", () => show(index + 1));
  box.querySelector(".lb-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("close", () => { if (opener) opener.focus(); });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });
  let startX = null;
  box.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    startX = null;
  });
})();
