/* Конвертер мер: стаканы и ложки → граммы. */
(function () {
  "use strict";
  const form = document.getElementById("converter");
  if (!form) return;
  const data = JSON.parse(document.getElementById("measures-data").textContent);
  const product = document.getElementById("conv-product");
  const amount = document.getElementById("conv-amount");
  const unit = document.getElementById("conv-unit");
  const out = document.getElementById("conv-result");

  function convert() {
    const item = data[Number(product.value)];
    const n = Math.min(20, Math.max(0, Number(amount.value.replace(",", ".")) || 0));
    const grams = item[unit.value];
    if (!grams) {
      out.textContent = "Для этой меры нет данных";
    } else {
      out.textContent = "≈ " + Math.round(n * grams).toLocaleString("ru-RU") + " г";
    }
    if (!window.KK.reduceMotion) { out.classList.remove("flash"); void out.offsetWidth; out.classList.add("flash"); }
  }
  form.addEventListener("input", convert);
  form.addEventListener("change", convert);
  form.addEventListener("submit", (e) => { e.preventDefault(); convert(); });
  convert();
})();
