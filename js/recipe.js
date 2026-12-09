/* Страница рецепта: калькулятор порций, отметка ингредиентов, таймеры шагов
   со звуковым сигналом, режим готовки (модальное окно) и комментарии. */
(function () {
  "use strict";
  const recipe = document.querySelector(".recipe");
  if (!recipe) return;

  const id = recipe.dataset.recipe;
  const baseServings = Number(recipe.dataset.servings);
  const { store, toast, reduceMotion } = window.KK;

  /* ---------- Калькулятор порций ---------- */
  const servingsOut = document.getElementById("servings-value");
  const stepButtons = document.querySelectorAll(".stepper-btn");
  const quantities = document.querySelectorAll(".ing-qty[data-base]");
  let servings = baseServings;

  function formatQty(value, unit) {
    let v;
    if (unit === "г" || unit === "мл") {
      v = value >= 100 ? Math.round(value / 10) * 10 : Math.round(value / 5) * 5 || Math.round(value);
      return v.toLocaleString("ru-RU");
    }
    const step = ["шт", "головки", "зубчика"].includes(unit) ? 2 : 4; // штучное — до половинок, ложки — до четвертей
    v = Math.round(value * step) / step;
    if (v === 0) v = 1 / step;
    const whole = Math.floor(v);
    const frac = { 0.25: "¼", 0.5: "½", 0.75: "¾" }[v - whole] || "";
    return (whole || !frac ? String(whole) : "") + frac;
  }
  function renderServings(flash) {
    servingsOut.textContent = servings;
    quantities.forEach((q) => {
      const value = Number(q.dataset.base) * servings / baseServings;
      q.textContent = formatQty(value, q.dataset.unit) + " " + q.dataset.unit;
      if (flash && !reduceMotion) { q.classList.remove("flash"); void q.offsetWidth; q.classList.add("flash"); }
    });
    stepButtons[0].disabled = servings <= 1;
    stepButtons[1].disabled = servings >= 24;
  }
  stepButtons.forEach((btn) => btn.addEventListener("click", () => {
    servings = Math.min(24, Math.max(1, servings + Number(btn.dataset.step)));
    renderServings(true);
  }));
  renderServings(false);

  /* ---------- Отметка ингредиентов (сохраняется в браузере) ---------- */
  const checks = Array.from(document.querySelectorAll(".ingredients input[type=checkbox]"));
  const progress = document.getElementById("ing-progress");
  const CHECK_KEY = "kk-checked-" + id;
  const saved = store.get(CHECK_KEY, []);
  checks.forEach((c, i) => { c.checked = saved.includes(i); });
  function renderChecks() {
    const done = checks.filter((c) => c.checked).length;
    progress.textContent = done === checks.length ? "Всё готово — можно начинать!" : "Отмечено: " + done + " из " + checks.length;
    store.set(CHECK_KEY, checks.map((c, i) => (c.checked ? i : -1)).filter((i) => i >= 0));
  }
  checks.forEach((c) => c.addEventListener("change", renderChecks));
  renderChecks();

  /* ---------- Звуковой сигнал (Web Audio API) ---------- */
  let audioCtx;
  function beep() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35, 0.7].forEach((t) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, audioCtx.currentTime + t);
        gain.gain.exponentialRampToValueAtTime(0.25, audioCtx.currentTime + t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + t + 0.3);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + t);
        osc.stop(audioCtx.currentTime + t + 0.32);
      });
    } catch (e) { /* звук недоступен */ }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  function mmss(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  /* ---------- Таймер шага (плавающий виджет) ---------- */
  const widget = document.getElementById("timer-widget");
  const wLabel = document.getElementById("timer-label");
  const wTime = document.getElementById("timer-time");
  const wStop = document.getElementById("timer-stop");
  let widgetTimer = null, widgetEnd = 0, activeBtn = null;

  function stopWidget() {
    clearInterval(widgetTimer);
    widget.hidden = true;
    widget.classList.remove("is-done");
    if (activeBtn) { activeBtn.classList.remove("is-running"); activeBtn = null; }
  }
  function startWidget(minutes, label, btn) {
    stopWidget();
    activeBtn = btn;
    if (btn) btn.classList.add("is-running");
    widgetEnd = Date.now() + minutes * 60000;
    wLabel.textContent = label;
    widget.hidden = false;
    const tick = () => {
      const left = Math.max(0, Math.round((widgetEnd - Date.now()) / 1000));
      wTime.textContent = mmss(left);
      if (left === 0) {
        clearInterval(widgetTimer);
        widget.classList.add("is-done");
        wLabel.textContent = label + ": время вышло!";
        beep();
        if (activeBtn) activeBtn.classList.remove("is-running");
      }
    };
    tick();
    widgetTimer = setInterval(tick, 1000);
    toast("Таймер запущен: " + minutes + " мин");
  }
  document.querySelectorAll(".timer-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.classList.contains("is-running")) { stopWidget(); return; }
      startWidget(Number(btn.dataset.minutes), btn.dataset.label, btn);
    });
  });
  wStop.addEventListener("click", stopWidget);

  /* ---------- Режим готовки ---------- */
  const dialog = document.getElementById("cook-mode");
  const openBtn = document.getElementById("cook-mode-btn");
  const steps = JSON.parse(document.getElementById("steps-data").textContent);
  const numEl = dialog.querySelector(".cook-step-num");
  const textEl = dialog.querySelector(".cook-text");
  const bar = dialog.querySelector(".cook-progress span");
  const timerBox = dialog.querySelector(".cook-timer");
  const timeEl = dialog.querySelector(".cook-time");
  const ring = dialog.querySelector(".ring");
  const timerBtn = dialog.querySelector(".cook-timer-btn");
  const prevBtn = dialog.querySelector(".cook-prev");
  const nextBtn = dialog.querySelector(".cook-next");
  const CIRC = 2 * Math.PI * 52;
  let current = 0, cookTimer = null, left = 0, total = 0;

  function stopCookTimer() {
    clearInterval(cookTimer);
    cookTimer = null;
    timerBtn.textContent = "Запустить таймер";
  }
  function renderCookTimer() {
    timeEl.textContent = mmss(left);
    ring.style.strokeDashoffset = String(CIRC * (1 - left / total));
  }
  function showStep(i, dir) {
    stopCookTimer();
    current = Math.max(0, Math.min(steps.length - 1, i));
    const step = steps[current];
    numEl.textContent = "Шаг " + (current + 1) + " из " + steps.length;
    textEl.textContent = step.text;
    if (!reduceMotion) {
      textEl.style.setProperty("--dir", (dir || 1) * 30 + "px");
      textEl.classList.remove("is-changing"); void textEl.offsetWidth; textEl.classList.add("is-changing");
    }
    bar.style.width = ((current + 1) / steps.length * 100) + "%";
    timerBox.hidden = !step.timer;
    if (step.timer) {
      total = left = step.timer * 60;
      ring.style.strokeDasharray = String(CIRC);
      renderCookTimer();
    }
    prevBtn.disabled = current === 0;
    nextBtn.textContent = current === steps.length - 1 ? "Готово ✓" : "Далее →";
  }
  timerBtn.addEventListener("click", () => {
    if (cookTimer) { stopCookTimer(); timerBtn.textContent = "Продолжить"; return; }
    if (left === 0) left = total;
    timerBtn.textContent = "Пауза";
    cookTimer = setInterval(() => {
      left -= 1;
      renderCookTimer();
      if (left <= 0) { stopCookTimer(); timerBtn.textContent = "Ещё раз"; beep(); toast("Шаг " + (current + 1) + ": время вышло!"); }
    }, 1000);
  });
  prevBtn.addEventListener("click", () => showStep(current - 1, -1));
  nextBtn.addEventListener("click", () => {
    if (current === steps.length - 1) { dialog.close(); toast("Приятного аппетита!"); return; }
    showStep(current + 1, 1);
  });
  openBtn.addEventListener("click", () => { showStep(0, 1); dialog.showModal(); });
  dialog.querySelector(".cook-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", stopCookTimer);
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("keydown", (e) => {
    if (e.target.closest("button") && (e.key === "Enter" || e.key === " ")) return;
    if (e.key === "ArrowRight") showStep(current + 1, 1);
    if (e.key === "ArrowLeft") showStep(current - 1, -1);
  });
  let touchX = null;
  dialog.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  dialog.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) showStep(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    touchX = null;
  });

  /* ---------- Печать ---------- */
  document.getElementById("print-btn").addEventListener("click", () => window.print());

  /* ---------- Комментарии ---------- */
  const form = document.getElementById("comment-form");
  const list = document.getElementById("comment-list");
  const countEls = document.querySelectorAll("[data-comment-count]");
  const nameIn = document.getElementById("c-name");
  const textIn = document.getElementById("c-text");
  const counter = document.getElementById("c-count");
  const COMMENTS_KEY = "kk-comments-" + id;
  const months = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

  function addComment(c, isNew) {
    const li = document.createElement("li");
    li.className = "comment" + (isNew ? " is-new" : "");
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = c.name.charAt(0).toUpperCase();
    const body = document.createElement("div");
    body.className = "comment-body";
    const head = document.createElement("p");
    head.className = "comment-head";
    const strong = document.createElement("strong");
    strong.textContent = c.name;
    const time = document.createElement("time");
    const d = new Date(c.date);
    time.dateTime = c.date.slice(0, 10);
    time.textContent = d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear();
    head.append(strong, " ", time);
    const stars = document.createElement("p");
    stars.className = "stars";
    stars.innerHTML = '<span class="sr-only"></span><span aria-hidden="true"></span>';
    stars.firstChild.textContent = "Оценка " + c.rating + " из 5";
    stars.lastChild.textContent = "★".repeat(c.rating) + "☆".repeat(5 - c.rating);
    const text = document.createElement("p");
    text.textContent = c.text;
    body.append(head, stars, text);
    li.append(avatar, body);
    list.appendChild(li);
  }
  function updateCount() {
    const n = list.children.length;
    countEls.forEach((el) => { el.textContent = n; });
  }
  store.get(COMMENTS_KEY, []).forEach((c) => addComment(c, false));
  updateCount();

  function setError(input, errorId, message) {
    const err = document.getElementById(errorId);
    err.textContent = message;
    if (input) {
      input.classList.toggle("is-invalid", Boolean(message));
      input.setAttribute("aria-invalid", String(Boolean(message)));
    }
    return !message;
  }
  textIn.addEventListener("input", () => { counter.textContent = textIn.value.length; });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameIn.value.trim();
    const text = textIn.value.trim();
    const rating = form.querySelector("input[name=rating]:checked");
    const okName = setError(nameIn, "c-name-error", name.length < 2 ? "Введите имя — минимум 2 символа." : "");
    const okRating = setError(null, "c-rating-error", rating ? "" : "Поставьте оценку от 1 до 5 звёзд.");
    const okText = setError(textIn, "c-text-error", text.length < 10 ? "Комментарий должен быть не короче 10 символов." : "");
    if (!(okName && okRating && okText)) {
      (okName ? (okRating ? textIn : form.querySelector("input[name=rating]")) : nameIn).focus();
      return;
    }
    const comment = { name: name.slice(0, 40), text: text.slice(0, 500), rating: Number(rating.value), date: new Date().toISOString() };
    const all = store.get(COMMENTS_KEY, []);
    all.push(comment);
    store.set(COMMENTS_KEY, all);
    addComment(comment, true);
    updateCount();
    form.reset();
    counter.textContent = "0";
    toast("Спасибо! Комментарий добавлен");
  });
})();
