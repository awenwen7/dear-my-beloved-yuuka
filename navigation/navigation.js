const navColor = document.body.dataset.navColor || "#806B5A";

const navWidth = document.body.dataset.navWidth || "680px";

document.documentElement.style.setProperty("--nav-bg", navColor);

document.documentElement.style.setProperty("--nav-width", navWidth);

// 首頁卡片是分類名稱及連結的來源。其他分頁使用導覽列的靜態連結。
for (const card of document.querySelectorAll(".memory-card")) {
  const link = document.querySelector(
    '.menu-link[data-collection="' + CSS.escape(card.dataset.collection) + '"]',
  );
  if (!link) continue;
  link.setAttribute("href", card.getAttribute("href"));
  link.textContent = card.dataset.menuLabel + "｜" + card.querySelector(".memory-name").textContent;
}
if (document.body.dataset.section) {
  for (const link of document.querySelectorAll('.menu-link[href^="#"]')) {
    if (link.hash !== "#about-website") link.setAttribute("href", "./" + link.hash);
  }
}
/* =====================================
       ELEMENTS
    ===================================== */

const menuToggle = document.getElementById("menu-toggle");

const menuClose = document.getElementById("menu-close");

const sideMenu = document.getElementById("side-menu");

const menuOverlay = document.getElementById("menu-overlay");

const languageToggle = document.getElementById("language-toggle");

const languageMenu = document.getElementById("language-menu");

/* =====================================
       SIDE MENU
    ===================================== */

function openSideMenu() {
  updateCurrentLink();
  sideMenu.classList.add("active");
  menuOverlay.classList.add("active");

  sideMenu.setAttribute("aria-hidden", "false");
  menuToggle.setAttribute("aria-expanded", "true");

  document.body.style.overflow = "hidden";
}

function closeSideMenu() {
  sideMenu.classList.remove("active");
  menuOverlay.classList.remove("active");

  sideMenu.setAttribute("aria-hidden", "true");
  menuToggle.setAttribute("aria-expanded", "false");

  document.body.style.overflow = "";
}

menuToggle.addEventListener("click", openSideMenu);
menuClose.addEventListener("click", closeSideMenu);
menuOverlay.addEventListener("click", closeSideMenu);

/* =====================================
       LANGUAGE MENU
    ===================================== */

let currentLanguage = "ja";

function updateLanguageCheck() {
  document.querySelectorAll(".language-option").forEach((option) => {
    const check = option.querySelector(".language-check");

    check.textContent = option.dataset.language === currentLanguage ? "✓" : "";
  });
}

languageToggle.addEventListener("click", (event) => {
  event.stopPropagation();

  languageMenu.hidden = !languageMenu.hidden;

  languageToggle.setAttribute("aria-expanded", String(!languageMenu.hidden));
});

document.querySelectorAll(".language-option").forEach((option) => {
  option.addEventListener("click", () => {
    currentLanguage = option.dataset.language;

    updateLanguageCheck();

    languageMenu.hidden = true;

    languageToggle.setAttribute("aria-expanded", "false");
  });
});

document.addEventListener("click", (event) => {
  if (!languageMenu.contains(event.target) && !languageToggle.contains(event.target)) {
    languageMenu.hidden = true;

    languageToggle.setAttribute("aria-expanded", "false");
  }
});

updateLanguageCheck();

/* =====================================
   ACTIVE MENU LINK
===================================== */

const menuLinks = [...sideMenu.querySelectorAll(".menu-link")];

function updateCurrentLink() {
  const { pathname, hash } = window.location;
  const file = pathname.split("/").pop();
  const home = !file || file === "index.html";
  const section = file.replace(/^records-/, "").replace(/\.html$/, "");
  const current = home
    ? menuLinks.find((link) => hash && link.hash === hash) ||
      menuLinks.find((link) => link.hash === "#home")
    : menuLinks.find((link) => link.dataset.collection === section) ||
      menuLinks.find((link) => link.dataset.collection === document.body.dataset.section);

  for (const link of menuLinks) {
    link.classList.toggle("active", link === current);
    if (link === current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

updateCurrentLink();
window.addEventListener("hashchange", updateCurrentLink);
window.addEventListener("popstate", updateCurrentLink);
window.addEventListener("pageshow", updateCurrentLink);

menuLinks.forEach((link) => {
  const linkURL = new URL(link.href, window.location.href);

  link.addEventListener("click", (event) => {
    if (link.dataset.collection) {
      closeSideMenu();
      return;
    }
    // 開啟介紹視窗
    if (linkURL.hash === "#about-website" && document.getElementById("aboutModal")) {
      event.preventDefault();
      closeSideMenu();

      const aboutModal = document.getElementById("aboutModal");

      if (aboutModal) {
        aboutModal.hidden = false;
        aboutModal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
      }

      return;
    }

    // 判斷是否為目前頁面的錨點
    if (linkURL.pathname === window.location.pathname && linkURL.hash) {
      event.preventDefault();
      closeSideMenu();

      const target = document.querySelector(linkURL.hash);

      if (!target) return;

      history.pushState(null, "", linkURL.hash);
      updateCurrentLink();

      const offset = linkURL.hash === "#osaka-weather" ? 125 : 66;

      const top = target.getBoundingClientRect().top + window.scrollY - offset;

      window.scrollTo({
        top: Math.max(0, top),
        behavior: "smooth",
      });

      return;
    }

    // 其他頁面連結照常跳轉
    closeSideMenu();
  });
});

/* =====================================
       ESCAPE KEY
    ===================================== */

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSideMenu();

    languageMenu.hidden = true;

    languageToggle.setAttribute("aria-expanded", "false");
  }
});
