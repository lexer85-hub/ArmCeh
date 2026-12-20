// Мобильное меню
const menuButton = document.querySelector(".menu-button");
const navigation = document.querySelector(".nav");

function closeMenu() {
  menuButton?.classList.remove("is-open");
  navigation?.classList.remove("is-open");
  menuButton?.setAttribute("aria-expanded", "false");
  menuButton?.setAttribute("aria-label", "Открыть меню");
  document.body.classList.remove("menu-open");
}

menuButton?.addEventListener("click", () => {
  if (!navigation) return;
  const isOpen = navigation.classList.toggle("is-open");

  menuButton.classList.toggle("is-open", isOpen);
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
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
window.matchMedia("(min-width: 821px)").addEventListener("change", (event) => {
  if (event.matches) closeMenu();
});

document.querySelector(".header .logo")?.addEventListener("click", closeMenu);

function bindCatalogRequest() {
  const draft = document.querySelector("#request-draft");
  if (!draft) return;

  const intro = document.querySelector("#request-intro");
  const item = document.querySelector("#request-item");
  const details = document.querySelector("#request-details");
  const email = document.querySelector("#request-email");
  const copyStatus = document.querySelector("#request-copy-status");
  const copyText = document.querySelector("#request-copy-text");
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
    copyStatus.hidden = true;
    copyText.hidden = true;
    copyText.value = "";
  }

  function select(card, row) {
    // В заявку попадают только данные существующих карточек, без произвольного текста из URL.
    const rows = card?.querySelectorAll("tbody tr");
    const variant = /^[1-9]\d*$/.test(row) ? rows?.[Number(row) - 1] : null;
    const size = variant?.querySelector(".catalog-card__amount") ? variant.querySelector("th").textContent.trim() : "";
    const title = card?.querySelector("h3").textContent.trim() || "";
    item.textContent = [title, size].filter(Boolean).join(" · ");
    draftKey = "armceh:quote:" + (card?.id || "general") + ":" + size;
    let text = drafts.get(draftKey) || "";
    try { text = sessionStorage.getItem(draftKey) || ""; } catch {}
    details.value = text;
    draft.hidden = false;
    intro.hidden = Boolean(card);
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

  document.querySelector("#request-copy").addEventListener("click", async () => {
    const text = message();
    try {
      await navigator.clipboard.writeText(text);
      if (text !== message()) return;
      copyText.hidden = true;
      copyStatus.textContent = "Заявка скопирована. Вставьте её в чат в МАКС.";
      reachGoal("request_copy");
    } catch {
      if (text !== message()) return;
      copyText.value = text;
      copyText.hidden = false;
      copyText.focus();
      copyText.select();
      copyStatus.textContent = "Скопируйте выделенный текст и вставьте его в чат в МАКС.";
    }
    copyStatus.hidden = false;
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
// Уведомление в потоке страницы, чтобы не перекрывать кнопки на первом экране.
const firstSection = document.querySelector("main > section:first-child");
if (cookieBanner && firstSection) firstSection.insertAdjacentElement("afterend", cookieBanner);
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
  if (cookieBanner) button.after(cookieBanner);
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

if (analyticsAllowed) startAnalytics();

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
    document.querySelectorAll('a[href="#office"]').forEach(link => {
      link.addEventListener('click', () => selectDestination(office));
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
