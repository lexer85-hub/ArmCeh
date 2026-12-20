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

// Автоматическая установка текущего года в подвале
const yearElement = document.querySelector("#current-year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

const COOKIE_KEY = "armceh-analytics-consent-v2";
const cookieBanner = document.querySelector("#cookie-banner");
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
  cookieBanner?.removeAttribute("hidden");
  document.querySelector("#cookie-reject")?.focus();
}));
try {
  if (!["accepted", "rejected"].includes(localStorage.getItem(COOKIE_KEY))) cookieBanner?.removeAttribute("hidden");
} catch { cookieBanner?.removeAttribute("hidden"); }

const YANDEX_METRIKA_ID = "112493161";

function reachGoal(name) {
  if (!analyticsAllowed || !YANDEX_METRIKA_ID || typeof ym !== "function") return;
  ym(Number(YANDEX_METRIKA_ID), "reachGoal", name);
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
  else if (href.includes(".xlsx")) reachGoal("price_xlsx");
});

;(() => {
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
        map.inert = true;
        button.hidden = false;
      }
    }
    document.addEventListener('pointerdown', lockOutside);
    document.addEventListener('focusin', lockOutside);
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
