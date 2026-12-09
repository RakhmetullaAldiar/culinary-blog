/* Каталог: фильтр по категориям, поиск, время, сложность, сортировка и избранное.
   Параметры читаются из адреса (recipes.html?cat=main&time=30&fav=1). */
(function () {
  "use strict";
  const grid = document.getElementById("catalog");
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll(".recipe-card"));
  const chips = Array.from(document.querySelectorAll(".filter-chip"));
  const search = document.getElementById("search");
  const timeSel = document.getElementById("time-filter");
  const levelSel = document.getElementById("level-filter");
  const sortSel = document.getElementById("sort");
  const favOnly = document.getElementById("fav-only");
  const countEl = document.getElementById("results-count");
  const empty = document.getElementById("empty-state");
  const resetBtn = document.getElementById("reset-filters");

  const state = { cat: "all", q: "", time: "", level: "", sort: "default", fav: false };

  const params = new URLSearchParams(location.search);
  if (params.get("cat") && chips.some((c) => c.dataset.filter === params.get("cat"))) state.cat = params.get("cat");
  if (["30", "90"].includes(params.get("time"))) state.time = params.get("time");
  if (["easy", "medium"].includes(params.get("level"))) state.level = params.get("level");
  if (params.get("q")) state.q = params.get("q").slice(0, 40);
  state.fav = params.get("fav") === "1";

  search.value = state.q;
  timeSel.value = state.time;
  levelSel.value = state.level;
  favOnly.checked = state.fav;

  function plural(n) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return "рецепт";
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "рецепта";
    return "рецептов";
  }

  function syncUrl() {
    const p = new URLSearchParams();
    if (state.cat !== "all") p.set("cat", state.cat);
    if (state.time) p.set("time", state.time);
    if (state.level) p.set("level", state.level);
    if (state.q) p.set("q", state.q);
    if (state.fav) p.set("fav", "1");
    const qs = p.toString();
    history.replaceState(null, "", qs ? "?" + qs : location.pathname);
  }

  function apply(animate) {
    const favs = window.KK.getFavs();
    const q = state.q.trim().toLowerCase();
    let visible = cards.filter((card) => {
      const d = card.dataset;
      return (state.cat === "all" || d.category === state.cat) &&
        (!q || d.title.toLowerCase().includes(q) || card.querySelector(".card-text").textContent.toLowerCase().includes(q)) &&
        (!state.time || Number(d.time) <= Number(state.time)) &&
        (!state.level || d.level === state.level) &&
        (!state.fav || favs.includes(d.id));
    });

    const sorted = cards.slice();
    if (state.sort === "time") sorted.sort((a, b) => a.dataset.time - b.dataset.time);
    if (state.sort === "kcal") sorted.sort((a, b) => a.dataset.kcal - b.dataset.kcal);
    if (state.sort === "title") sorted.sort((a, b) => a.dataset.title.localeCompare(b.dataset.title, "ru"));
    sorted.forEach((c) => grid.appendChild(c));

    cards.forEach((card) => {
      const show = visible.includes(card);
      card.classList.toggle("is-hidden", !show);
      if (show) {
        card.classList.add("is-visible");
        if (animate && !window.KK.reduceMotion) {
          card.classList.remove("is-entering");
          void card.offsetWidth;
          card.classList.add("is-entering");
        }
      }
    });

    chips.forEach((c) => {
      const active = c.dataset.filter === state.cat;
      c.classList.toggle("is-active", active);
      c.setAttribute("aria-pressed", String(active));
    });
    countEl.textContent = "Найдено: " + visible.length + " " + plural(visible.length) + (state.fav ? " в избранном" : "");
    empty.hidden = visible.length > 0;
    syncUrl();
  }

  chips.forEach((c) => c.addEventListener("click", () => { state.cat = c.dataset.filter; apply(true); }));
  search.addEventListener("input", () => { state.q = search.value; apply(false); });
  timeSel.addEventListener("change", () => { state.time = timeSel.value; apply(true); });
  levelSel.addEventListener("change", () => { state.level = levelSel.value; apply(true); });
  sortSel.addEventListener("change", () => { state.sort = sortSel.value; apply(true); });
  favOnly.addEventListener("change", () => { state.fav = favOnly.checked; apply(true); });
  resetBtn.addEventListener("click", () => {
    Object.assign(state, { cat: "all", q: "", time: "", level: "", sort: "default", fav: false });
    search.value = ""; timeSel.value = ""; levelSel.value = ""; sortSel.value = "default"; favOnly.checked = false;
    apply(true);
  });
  document.addEventListener("favorites:change", () => { if (state.fav) apply(false); });

  apply(false);
})();
