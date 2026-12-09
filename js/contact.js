/* Форма обратной связи: проверка полей с понятными сообщениями,
   маска телефона, условное поле «Рецепт», счётчик символов и модальное окно. */
(function () {
  "use strict";
  const form = document.getElementById("contact-form");
  if (!form) return;
  form.noValidate = true; // без JS работает встроенная проверка браузера

  const f = {
    name: document.getElementById("f-name"),
    email: document.getElementById("f-email"),
    phone: document.getElementById("f-phone"),
    topic: document.getElementById("f-topic"),
    message: document.getElementById("f-message"),
    agree: document.getElementById("f-agree")
  };
  const recipeField = document.getElementById("recipe-field");
  const count = document.getElementById("f-count");
  const modal = document.getElementById("success-modal");
  const modalText = document.getElementById("success-text");

  const rules = {
    name(v) {
      if (!v) return "Введите имя.";
      if (v.length < 2) return "Имя слишком короткое — минимум 2 буквы.";
      if (!/^[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі \-]+$/.test(v)) return "Используйте только буквы, пробел и дефис.";
      return "";
    },
    email(v) {
      if (!v) return "Введите email.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Проверьте адрес: он должен выглядеть как name@example.com.";
      return "";
    },
    phone(v) {
      if (!v) return "";
      if (!/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/.test(v)) return "Введите номер полностью: +7 (700) 000-00-00.";
      return "";
    },
    topic(v) { return v ? "" : "Выберите тему сообщения."; },
    message(v) {
      if (!v) return "Напишите сообщение.";
      if (v.length < 20) return "Сообщение слишком короткое: ещё " + (20 - v.length) + " симв.";
      return "";
    },
    agree(_, el) { return el.checked ? "" : "Подтвердите согласие, чтобы отправить форму."; }
  };

  function check(key, showValid) {
    const el = f[key];
    const value = el.type === "checkbox" ? "" : el.value.trim();
    const msg = rules[key](value, el);
    const err = document.getElementById("f-" + key + "-error");
    err.textContent = msg;
    el.classList.toggle("is-invalid", Boolean(msg));
    el.classList.toggle("is-valid", !msg && showValid && el.type !== "checkbox" && value !== "");
    el.setAttribute("aria-invalid", String(Boolean(msg)));
    return !msg;
  }

  Object.keys(f).forEach((key) => {
    const el = f[key];
    el.addEventListener("blur", () => { if (el.value || el.classList.contains("is-invalid")) check(key, true); });
    el.addEventListener(el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input", () => {
      if (el.classList.contains("is-invalid") || el.classList.contains("is-valid")) check(key, true);
    });
  });

  // Маска телефона: +7 (XXX) XXX-XX-XX
  f.phone.addEventListener("input", () => {
    let digits = f.phone.value.replace(/\D/g, "");
    if (digits.startsWith("8") || digits.startsWith("7")) digits = digits.slice(1);
    digits = digits.slice(0, 10);
    if (!digits) { f.phone.value = ""; return; }
    let out = "+7 (" + digits.slice(0, 3);
    if (digits.length >= 3) out += ") " + digits.slice(3, 6);
    if (digits.length >= 6) out += "-" + digits.slice(6, 8);
    if (digits.length >= 8) out += "-" + digits.slice(8, 10);
    f.phone.value = out;
  });

  f.topic.addEventListener("change", () => { recipeField.hidden = f.topic.value !== "question"; });
  f.message.addEventListener("input", () => { count.textContent = f.message.value.length; });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const results = Object.keys(f).map((key) => [key, check(key, true)]);
    const firstBad = results.find(([, ok]) => !ok);
    if (firstBad) {
      const el = f[firstBad[0]];
      el.focus();
      const field = el.closest(".field");
      if (!window.KK.reduceMotion) { field.classList.remove("field-shake"); void field.offsetWidth; field.classList.add("field-shake"); }
      window.KK.toast("Исправьте выделенные поля");
      return;
    }
    const topic = f.topic.options[f.topic.selectedIndex].text;
    modalText.textContent = "Спасибо, " + f.name.value.trim() + "! Сообщение на тему «" + topic + "» прошло проверку. В учебной версии оно никуда не отправляется.";
    modal.showModal();
    form.reset();
    recipeField.hidden = true;
    count.textContent = "0";
    Object.values(f).forEach((el) => el.classList.remove("is-valid", "is-invalid"));
  });

  form.addEventListener("reset", () => {
    form.querySelectorAll(".field-error").forEach((el) => { el.textContent = ""; });
    Object.values(f).forEach((el) => { el.classList.remove("is-valid", "is-invalid"); el.removeAttribute("aria-invalid"); });
    recipeField.hidden = true;
    count.textContent = "0";
  });
})();
