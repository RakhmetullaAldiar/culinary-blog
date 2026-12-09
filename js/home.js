/* Помощник «Что приготовить?»: маскот Казанчик подбирает рецепты по ответам. */
(function () {
  "use strict";
  const form = document.getElementById("helper-form");
  const dataEl = document.getElementById("recipes-data");
  if (!form || !dataEl) return;

  const recipes = JSON.parse(dataEl.textContent);
  const count = document.getElementById("helper-count");
  const list = document.getElementById("helper-results");
  const says = document.getElementById("mascot-says");
  const mascot = document.querySelector(".mascot");

  function plural(n) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return "рецепт";
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "рецепта";
    return "рецептов";
  }
  function timeText(min) {
    return min < 60 ? min + " мин" : Math.floor(min / 60) + " ч" + (min % 60 ? " " + (min % 60) + " мин" : "");
  }

  function update() {
    const time = Number(form.elements.time.value) || 0;
    const cat = form.elements.cat.value;
    const level = form.elements.level.value;
    const found = recipes.filter((r) =>
      (!time || r.time <= time) && (!cat || r.cat === cat) && (!level || r.level === level));

    count.textContent = "Подходит: " + found.length + " " + plural(found.length);
    list.innerHTML = "";
    found.slice(0, 3).forEach((r, i) => {
      const li = document.createElement("li");
      li.style.animationDelay = i * 0.08 + "s";
      const a = document.createElement("a");
      a.href = "recipe-" + r.id + ".html";
      const img = document.createElement("img");
      img.src = "images/" + r.image + "-480.webp";
      img.alt = "";
      img.width = 64;
      img.height = 48;
      const span = document.createElement("span");
      span.textContent = r.title;
      const small = document.createElement("small");
      small.textContent = r.catName + " · " + timeText(r.time);
      span.appendChild(small);
      a.append(img, span);
      li.appendChild(a);
      list.appendChild(li);
    });

    if (found.length === 0) {
      says.textContent = "Хм, такого сочетания у меня нет. Попробуйте выбрать «не важно» во времени.";
    } else if (time && time <= 30) {
      says.textContent = "Мало времени? «" + found[0].title + "» готовится всего " + timeText(found[0].time) + "!";
    } else if (found.length === 1) {
      says.textContent = "Есть идеальный вариант: «" + found[0].title + "». Открывайте и готовьте!";
    } else {
      says.textContent = "Нашёл " + found.length + " " + plural(found.length) + ". Начните с первого — он мой любимый!";
    }
    if (mascot && !window.KK.reduceMotion) {
      mascot.classList.remove("is-happy");
      void mascot.offsetWidth;
      mascot.classList.add("is-happy");
    }
  }

  form.addEventListener("change", update);
  update();
})();
