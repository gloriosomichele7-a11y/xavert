(() => {
  const key = "xavert-home-theme-v1";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/assets/css/site-header.css";
  document.head.append(css);
  let preference;
  let toggle;
  let themeChange = 0;
  try { preference = localStorage.getItem(key); } catch { /* Session only */ }

  function apply() {
    const dark = preference ? preference === "dark" : system.matches;
    root.classList.add("changing-theme");
    const revision = ++themeChange;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (revision === themeChange) root.classList.remove("changing-theme");
    }));
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.homeTheme = root.dataset.theme;
    if (toggle) toggle.title = dark ? "Light theme" : "Dark theme";
    toggle?.setAttribute("aria-pressed", String(dark));
    document.querySelector("#composeTool")?.classList.toggle("cp-dark", dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#101827" : "#f7f8fb");
  }
  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", event => {
    if (event.key !== key) return;
    preference = event.newValue;
    apply();
  });
  document.addEventListener("DOMContentLoaded", () => {
    const home = location.pathname === "/" || location.pathname === "/index.html";
    const header = document.querySelector("header#top") || document.createElement("header");
    header.id = "top";
    header.className = "site-header";
    header.innerHTML = `<nav aria-label="Main">
      <a class="brand" translate="no" href="/"><img src="/favicon.svg" width="36" height="36" alt="">XAVERT</a>
      <div class="xavert-shell-actions">
        ${home ? "" : '<a href="/" title="Home" aria-label="Home"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 10l9-7 9 7v11h-7v-7h-4v7H3z"/></svg></a>'}
        ${home ? "" : '<button type="button" id="header-search" title="Search" aria-label="Search" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button>'}
        <button type="button" class="theme-toggle" aria-label="Dark theme">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/></svg>
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></svg>
        </button>
      </div></nav>`;
    if (!header.isConnected) {
      const skip = document.querySelector(".skip-link, .hub-skip-link, .xavert-skip-link");
      if (skip) skip.after(header);
      else document.body.prepend(header);
    }
    toggle = header.querySelector(".theme-toggle");
    if (!home) import("/assets/js/header-search.js");
    toggle.addEventListener("click", () => {
      preference = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, preference); } catch { /* Session only */ }
      apply();
    });
    const category = document.querySelector(".category-return");
    if (category && document.referrer) {
      const from = new URL(document.referrer);
      const group = from.pathname.match(/^\/categorie\/([a-z]+)\.html$/)?.[1];
      if (from.origin === location.origin && group && category.hasAttribute("data-" + group)) {
        category.href = from.pathname;
        category.textContent = "\u2190 " + category.dataset[group];
      }
    }
    const about = document.querySelector(".about-card");
    const heading = about?.querySelector("h2");
    if (heading && !about.querySelector("details, input, button")) {
      const details = document.createElement("details");
      const summary = document.createElement("summary");
      heading.replaceWith(details);
      summary.append(heading);
      details.append(summary);
      while (details.nextSibling) details.append(details.nextSibling);
      details.open = Boolean(location.hash && about.contains(document.getElementById(location.hash.slice(1))));
    }
    apply();
  });
})();
import("/assets/js/contact.js");
import("/assets/js/mobile.js");
