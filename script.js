// Мобильное меню
const menuButton = document.querySelector(".menu-button");
const navigation = document.querySelector(".nav");
const header = document.querySelector(".header");

function closeMenu() {
  menuButton?.classList.remove("is-open");
  navigation?.classList.remove("is-open");
  menuButton?.setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-open");
}

menuButton?.addEventListener("click", () => {
  if (!navigation) return;
  const isOpen = navigation.classList.toggle("is-open");

  menuButton.classList.toggle("is-open", isOpen);
  menuButton.setAttribute("aria-expanded", String(isOpen));
  document.body.classList.toggle("menu-open", isOpen);
});

navigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeMenu);
});


// Закрытие мобильного меню по Escape
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton?.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuButton.focus();
  }
});

// При переходе к настольной навигации возвращаем прокрутку страницы.
window.matchMedia("(max-width: 970px)").addEventListener("change", (event) => {
  if (!event.matches) closeMenu();
});

// Затемнение за раскрытым меню принадлежит шапке.
header?.addEventListener("click", event => {
  if (event.target === header || event.target.closest(".logo, .header__contacts")) closeMenu();
});
header?.addEventListener("focusout", event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) closeMenu();
});

// На главной подсвечиваем раздел, который виден сразу под шапкой.
if (navigation && document.querySelector(".supply--home") && "IntersectionObserver" in window) {
  const sections = [...document.querySelectorAll("main > section")];
  const links = new Map([...navigation.querySelectorAll("a")].map(link => [link.hash, link]));
  const groups = { advantages: "about", partners: "about", warehouse: "contacts", requisites: "contacts" };
  const visible = new Set();
  let current;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    const id = sections.find(section => visible.has(section))?.id;
    const next = links.get("#" + (groups[id] || id));
    if (current === next) return;
    current?.removeAttribute("aria-current");
    next?.setAttribute("aria-current", "location");
    current = next;
  }, { rootMargin: "-100px 0px 0px" });
  sections.forEach(section => observer.observe(section));
}

function bindCatalogRequest() {
  const draft = document.querySelector("#request-draft");
  if (!draft) return;

  const item = document.querySelector("#request-item");
  const details = document.querySelector("#request-details");
  const generalExample = details.placeholder;
  const email = document.querySelector("#request-email");
  const emailAddress = email.getAttribute("href").split("?")[0];
  const clear = document.querySelector("#request-clear");
  const cards = new Map(Array.from(document.querySelectorAll(".catalog-card"), card => [card.id, card]));
  const drafts = new Map();
  let draftKey;

  function message() {
    const position = item.textContent;
    const notes = details.value.trim();
    return [
      "Здравствуйте! Прошу рассчитать стоимость.",
      "",
      ...(position ? [`Позиция: ${position}`] : []),
      ...(notes ? [`Детали заказа: ${notes}`] : []),
    ].join("\n");
  }

  function updateDraft() {
    const subject = encodeURIComponent(item.textContent ? `Запрос расчёта — ${item.textContent}` : "Заказ с сайта");
    const body = encodeURIComponent(message().replace(/\n/g, "\r\n"));
    email.href = `${emailAddress}?subject=${subject}&body=${body}`;
  }

  // Номер строки в ссылке «Рассчитать» на странице товара начинается с единицы.
  // В заявку подставляем только подписи из каталога, без текста из URL.
  const variants = {
    "catalog-rebar-a500c": ["Ø10 × 11,7 м", "Ø12 × 11,7 м", "Ø16 × 11,7 м"],
    "catalog-rebar-a240c": ["Ø6 × 6 м", "Ø8 × 6 м", "Ø10 × 6 м"],
    "catalog-wire-vr1": ["Ø4 × 3 м", "Ø4 × 6 м", "Моток Ø5"],
    "catalog-tie-wire": ["Моток Ø1,0", "Моток Ø1,2"],
    "catalog-welded-mesh": [
      "Ø4 · ячейка 50 × 50 · карта 500 × 2000 мм",
      "Ø4 · ячейка 50 × 50 · карта 2000 × 3000 мм",
      "Ø4 · ячейка 100 × 100 · карта 2000 × 3000 мм",
      "Ø5 · ячейка 50 × 50 · карта 500 × 2000 мм",
      "Ø5 · ячейка 100 × 100 · карта 2000 × 3000 мм",
      "Ø5 · ячейка 100 × 100 · карта 2000 × 6000 мм",
      "Ø6 · ячейка 100 × 100 · карта 2000 × 3000 мм",
      "Ø6 · ячейка 200 × 200 · карта 2000 × 6000 мм",
    ],
    "catalog-bent-rebar": [
      "Скоба А1 Ø8 мм, позиции 135–280 мм",
      "Подставка «лягушка» Ø8 мм, 250 × 130 × 250 × 130 × 250 мм",
    ],
    "catalog-wire-straightening": Array.from(
      document.querySelectorAll("#catalog-wire-straightening tbody th"), th => th.textContent.trim()
    ),
  };

  function select(card, row) {
    const size = card && /^[1-9]\d*$/.test(row) ? variants[card.id]?.[Number(row) - 1] || "" : "";
    const title = card?.querySelector("h3").textContent.trim() || "";
    item.textContent = [title, size].filter(Boolean).join(" · ");
    details.placeholder = card ? "Уточните объём, срок и условия получения заказа." : generalExample;
    draftKey = "armceh:quote:" + (card?.id || "general") + ":" + size;
    let text = drafts.get(draftKey) || "";
    try { text = sessionStorage.getItem(draftKey) || ""; } catch {}
    details.value = text;
    draft.hidden = false;
    item.parentElement.hidden = !card;
    updateDraft();
  }

  function clearSelection() {
    select(null);
    details.focus({preventScroll: true});
  }
  clear.addEventListener("click", clearSelection);

  document.querySelectorAll('a[href="#request"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const card = link.closest(".catalog-card");
      select(card);
      if (card) reachGoal("catalog_quote", {product: card.id});
    });
  });

  const url = new URL(location.href);
  if (url.hash === "#request") {
    const card = cards.get(url.searchParams.get("item"));
    select(card, url.searchParams.get("row"));
    if (url.searchParams.has("item") || url.searchParams.has("row")) {
      url.searchParams.delete("item");
      url.searchParams.delete("row");
      history.replaceState(history.state, "", url);
    }
  } else select(null);

  details.addEventListener("input", () => {
    drafts.set(draftKey, details.value);
    try {
      if (details.value) sessionStorage.setItem(draftKey, details.value);
      else sessionStorage.removeItem(draftKey);
    } catch {}
    updateDraft();
  });
}

bindCatalogRequest();

const meshFilter = document.getElementById("mesh-filter");
if (meshFilter) {
  const meshRows = document.querySelectorAll("#catalog-welded-mesh tbody tr");
  meshFilter.hidden = false;
  meshFilter.addEventListener("click", event => {
    const choice = event.target.closest("button[data-size]");
    if (!choice) return;
    for (const button of meshFilter.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button === choice));
    }
    for (const row of meshRows) {
      row.hidden = !row.cells[0].textContent.startsWith(choice.dataset.size);
    }
  });
}

// Автоматическая установка текущего года в подвале
const yearElement = document.querySelector("#current-year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

const COOKIE_KEY = "armceh-analytics-consent-v2";
const cookieBanner = document.querySelector("#cookie-banner");
// В одну колонку показываем выбор аналитики после кнопок, перед фотографией.
const firstSection = document.querySelector("main > section:first-child");
if (cookieBanner && firstSection) {
  const serviceMail = firstSection.querySelector(".service-mail");
  const singleColumn = window.matchMedia("(max-width: 820px)");
  function placeBanner() {
    if (cookieBanner.closest("footer")) return;
    const anchor = serviceMail && singleColumn.matches ? serviceMail : firstSection;
    anchor.after(cookieBanner);
  }
  placeBanner();
  if (serviceMail) singleColumn.addEventListener("change", placeBanner);
}
let analyticsAllowed = false;
let analyticsStarted = false;
try { analyticsAllowed = localStorage.getItem(COOKIE_KEY) === "accepted"; } catch {}

function saveConsent(allowed) {
  analyticsAllowed = allowed;
  try { localStorage.setItem(COOKIE_KEY, allowed ? "accepted" : "rejected"); } catch {}
  cookieBanner?.setAttribute("hidden", "");
  if (allowed) startAnalytics();
  else if (analyticsStarted) {
    window.ym?.(Number(YANDEX_METRIKA_ID), "destruct");
    analyticsStarted = false;
  }
}
document.querySelector("#cookie-accept")?.addEventListener("click", () => saveConsent(true));
document.querySelector("#cookie-reject")?.addEventListener("click", () => saveConsent(false));
document.querySelectorAll(".cookie-settings").forEach(button => button.addEventListener("click", () => {
  if (cookieBanner) (button.closest(".footer__bottom") || button).after(cookieBanner);
  cookieBanner?.removeAttribute("hidden");
  document.querySelector("#cookie-reject")?.focus();
}));
try {
  if (!["accepted", "rejected"].includes(localStorage.getItem(COOKIE_KEY))) cookieBanner?.removeAttribute("hidden");
} catch { cookieBanner?.removeAttribute("hidden"); }

const YANDEX_METRIKA_ID = "112493161";

function reachGoal(name, params) {
  if (!analyticsAllowed || !YANDEX_METRIKA_ID || typeof ym !== "function") return;
  ym(Number(YANDEX_METRIKA_ID), "reachGoal", name, params);
}

function startAnalytics() {
  if (!analyticsAllowed || analyticsStarted) return;
  analyticsStarted = true;
  (function (m, e, t, r, i, k, a) {
    m[i] =
      m[i] ||
      function () {
        (m[i].a = m[i].a || []).push(arguments);
      };
    m[i].l = 1 * new Date();
    for (var j = 0; j < document.scripts.length; j++) {
      if (document.scripts[j].src === r) {
        return;
      }
    }
    k = e.createElement(t);
    a = e.getElementsByTagName(t)[0];
    k.async = 1;
    k.src = r;
    a.parentNode.insertBefore(k, a);
  })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

  ym(Number(YANDEX_METRIKA_ID), "init", {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    webvisor: true,
  });
}

if (cookieBanner && analyticsAllowed) startAnalytics();

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link) return;

  const href = link.getAttribute("href") || "";
  if (href.startsWith("tel:")) reachGoal("tel");
  else if (href.startsWith("mailto:")) reachGoal("mailto");
  else if (href.includes("max.ru")) reachGoal("max");
  else if (link.id === "warehouse-route") {
    const office = document.querySelector("#office")?.getAttribute("aria-pressed") === "true";
    reachGoal("route_click", {destination: office ? "office" : "warehouse"});
  } else if (link.hash === "#request" && link.search) {
    const product = new URL(link.href).searchParams.get("item");
    if (product?.startsWith("catalog-")) reachGoal("catalog_quote", {product});
  }
});

;(() => {
  function lockMap(map, button) {
    map.inert = true;
    button.hidden = false;
  }

  function protectMap(container, map) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'map-activate';
    const hint = document.createElement('span');
    hint.textContent = 'Нажмите для управления картой';
    button.append(hint);
    button.setAttribute('aria-label', hint.textContent + ' — ' + (map.title || map.dataset.place));
    container.classList.add('map-gate');
    container.append(button);
    map.inert = true;
    button.addEventListener('click', () => {
      button.hidden = true;
      map.inert = false;
      map.focus({preventScroll: true});
    });
    function lockOutside(event) {
      if (button.hidden && !container.contains(event.target)) {
        lockMap(map, button);
      }
    }
    document.addEventListener('pointerdown', lockOutside);
    document.addEventListener('focusin', lockOutside);
  }

  const mapRegion = document.querySelector('#warehouse-map');
  if (mapRegion) {
    const map = mapRegion.querySelector('iframe');
    const route = document.querySelector('#warehouse-route');
    const destinations = [...document.querySelectorAll('.warehouse__destination')];
    const office = document.querySelector('#office');

    function selectDestination(destination) {
      const { mapSrc, mapTitle, point } = destination.dataset;
      if (map.dataset.mapSrc === mapSrc) return;

      destinations.forEach(place => {
        place.setAttribute('aria-pressed', String(place === destination));
      });
      map.title = mapTitle;
      map.dataset.mapSrc = mapSrc;
      mapRegion.setAttribute('aria-label', mapTitle);
      route.href = 'https://yandex.ru/maps/?' + new URLSearchParams({rtext: '~' + point, rtt: 'auto'});
      route.setAttribute('aria-label', 'Построить маршрут — ' + mapTitle);

      const activate = mapRegion.querySelector('.map-activate');
      if (activate) {
        activate.setAttribute('aria-label', activate.textContent + ' — ' + mapTitle);
        lockMap(map, activate);
        map.src = mapSrc;
      }
    }

    destinations.forEach(place => {
      place.addEventListener('click', () => selectDestination(place));
    });
    // Уже открытый якорь не вызывает hashchange после ручной смены адреса.
    document.querySelectorAll('a[href="#office"], a[href="#warehouse"]').forEach(link => {
      link.addEventListener('click', () => selectDestination(link.hash === '#office' ? office : destinations[0]));
    });
    window.addEventListener('hashchange', () => {
      if (location.hash === '#office') selectDestination(office);
      if (location.hash === '#warehouse') selectDestination(destinations[0]);
    });
    selectDestination(location.hash === '#office' ? office : destinations[0]);
  }

  const nearby = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      nearby.unobserve(target);
      target.src = target.dataset.mapSrc;
      protectMap(target.parentElement, target);
    }
  }, {rootMargin: '650px 0px'});
  document.querySelectorAll('iframe[data-map-src]').forEach(frame => nearby.observe(frame));
})();
