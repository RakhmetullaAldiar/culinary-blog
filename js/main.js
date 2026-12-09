/* Общие скрипты: тема, меню, прокрутка, появление блоков, избранное,
   слайдер, помощник «Что приготовить?» и форма подписки. */
(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Хранилище (localStorage может быть недоступен) ---------- */
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* режим инкогнито */ }
    }
  };
  window.KK = { store, toast, reduceMotion };

  /* ---------- Всплывающее уведомление ---------- */
  const toastEl = document.querySelector(".toast");
  let toastTimer;
  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  }

  /* ---------- Светлая / тёмная тема ---------- */
  const themeBtn = document.querySelector(".theme-toggle");
  function currentTheme() {
    const saved = root.getAttribute("data-theme");
    if (saved) return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(theme === "dark"));
      themeBtn.querySelector(".sr-only").textContent = theme === "dark" ? "Светлая тема" : "Тёмная тема";
    }
  }
  applyTheme(currentTheme());
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = currentTheme() === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem("kk-theme", next); } catch (e) { /* ignore */ }
      toast(next === "dark" ? "Включена тёмная тема" : "Включена светлая тема");
    });
  }

  /* ---------- Мобильное меню и выпадающий список категорий ---------- */
  const burger = document.querySelector(".burger");
  const nav = document.getElementById("main-nav");
  if (burger && nav) {
    burger.addEventListener("click", () => {
      const open = burger.getAttribute("aria-expanded") !== "true";
      burger.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        burger.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        burger.focus();
      }
    });
  }
  document.querySelectorAll(".dropdown-toggle").forEach((btn) => {
    const item = btn.closest(".has-dropdown");
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      item.classList.toggle("is-open", open);
    });
    item.addEventListener("focusout", (e) => {
      if (!item.contains(e.relatedTarget)) {
        btn.setAttribute("aria-expanded", "false");
        item.classList.remove("is-open");
      }
    });
  });

  /* ---------- Эффекты при прокрутке: шапка, прогресс, кнопка «Наверх» ---------- */
  const header = document.querySelector(".site-header");
  const progress = document.querySelector(".scroll-progress span");
  const toTop = document.querySelector(".back-to-top");
  let ticking = false;
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle("is-scrolled", y > 10);
    if (progress) progress.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
    if (toTop) toTop.classList.toggle("is-visible", y > 600);
    ticking = false;
  }
  window.addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

  /* ---------- Плавное появление блоков при прокрутке ---------- */
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealItems.forEach((el) => {
      const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.classList.contains("reveal")) : [];
      const index = siblings.indexOf(el);
      if (index > 0) el.style.setProperty("--delay", Math.min(index, 6) * 0.08 + "s");
      io.observe(el);
    });
  } else {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Избранное ---------- */
  const FAV_KEY = "kk-favorites";
  const favCount = document.querySelectorAll("[data-fav-count]");
  function getFavs() { return store.get(FAV_KEY, []); }
  function renderFavs(bump) {
    const favs = getFavs();
    favCount.forEach((el) => {
      el.textContent = favs.length;
      if (bump) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
    });
    document.querySelectorAll("[data-fav]").forEach((btn) => {
      const on = favs.includes(btn.dataset.fav);
      btn.setAttribute("aria-pressed", String(on));
      const label = btn.querySelector(".fav-label");
      if (label) label.textContent = on ? "В избранном" : "В избранное";
      if (btn.classList.contains("fav-btn")) {
        const title = btn.closest(".recipe-card")?.dataset.title || "";
        btn.setAttribute("aria-label", (on ? "Убрать «" : "Добавить «") + title + (on ? "» из избранного" : "» в избранное"));
      }
    });
    document.dispatchEvent(new CustomEvent("favorites:change", { detail: favs }));
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-fav]");
    if (!btn) return;
    e.preventDefault();
    const id = btn.dataset.fav;
    let favs = getFavs();
    const adding = !favs.includes(id);
    favs = adding ? favs.concat(id) : favs.filter((f) => f !== id);
    store.set(FAV_KEY, favs);
    btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop");
    renderFavs(true);
    toast(adding ? "Рецепт добавлен в избранное" : "Рецепт убран из избранного");
  });
  renderFavs(false);
  window.KK.getFavs = getFavs;

  /* ---------- Слайдер «Рецепты недели» ---------- */
  const slider = document.querySelector(".slider");
  if (slider) {
    const track = slider.querySelector(".slider-track");
    const slides = Array.from(slider.querySelectorAll(".slide"));
    const dots = Array.from(slider.querySelectorAll(".slider-dot"));
    const pauseBtn = document.querySelector(".slider-pause");
    const SLIDE_TIME = 6000;
    let index = 0;
    let timer = null;
    let paused = reduceMotion;
    slider.style.setProperty("--slide-time", SLIDE_TIME / 1000 + "s");

    function go(i, user) {
      index = (i + slides.length) % slides.length;
      track.style.transform = "translateX(" + (-index * 100) + "%)";
      slides.forEach((s, n) => {
        s.classList.toggle("is-active", n === index);
        s.setAttribute("aria-hidden", String(n !== index));
        s.querySelectorAll("a, button").forEach((el) => { el.tabIndex = n === index ? 0 : -1; });
      });
      dots.forEach((d, n) => d.setAttribute("aria-current", String(n === index)));
      if (user) restart();
    }
    function restart() {
      clearTimeout(timer);
      slider.classList.remove("is-playing");
      if (paused) return;
      void slider.offsetWidth;
      slider.classList.add("is-playing");
      timer = setTimeout(() => go(index + 1, true), SLIDE_TIME);
    }
    slider.querySelector(".prev").addEventListener("click", () => go(index - 1, true));
    slider.querySelector(".next").addEventListener("click", () => go(index + 1, true));
    dots.forEach((d) => d.addEventListener("click", () => go(Number(d.dataset.slide), true)));
    slider.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") go(index - 1, true);
      if (e.key === "ArrowRight") go(index + 1, true);
    });
    slider.addEventListener("mouseenter", () => { clearTimeout(timer); slider.classList.remove("is-playing"); });
    slider.addEventListener("mouseleave", restart);
    slider.addEventListener("focusin", () => { clearTimeout(timer); slider.classList.remove("is-playing"); });
    let startX = null;
    slider.addEventListener("pointerdown", (e) => { startX = e.clientX; });
    slider.addEventListener("pointerup", (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1), true);
      startX = null;
    });
    if (pauseBtn) {
      pauseBtn.setAttribute("aria-pressed", String(paused));
      pauseBtn.textContent = paused ? "Автопрокрутка" : "Пауза";
      pauseBtn.addEventListener("click", () => {
        paused = !paused;
        pauseBtn.setAttribute("aria-pressed", String(paused));
        pauseBtn.textContent = paused ? "Автопрокрутка" : "Пауза";
        restart();
      });
    }
    go(0, false);
    restart();
  }

  /* ---------- Подписка ---------- */
  const subscribe = document.getElementById("subscribe-form");
  if (subscribe) {
    const input = subscribe.querySelector("input");
    const msg = document.getElementById("subscribe-message");
    subscribe.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = input.value.trim();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
      input.classList.toggle("is-invalid", !ok);
      input.setAttribute("aria-invalid", String(!ok));
      msg.className = "form-message " + (ok ? "is-success" : "is-error");
      msg.textContent = ok ? "Готово! Учебная подписка оформлена для " + value + "." : "Введите email в формате name@example.com.";
      if (ok) subscribe.reset(); else input.focus();
    });
  }
})();
