const AppShell = (() => {
  "use strict";
  function theme(config, onChange = () => {}) {
    const root = document.documentElement;
    const system = matchMedia("(prefers-color-scheme: dark)");
    const key = config.themeKey;
    let preference, button, revision = 0;
    try { preference = localStorage.getItem(key); } catch { /* Session only */ }
    function apply() {
      const dark = preference === "dark" || (preference !== "light" && system.matches);
      const current = ++revision;
      root.classList.add("changing-theme");
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (current === revision) root.classList.remove("changing-theme");
      }));
      root.dataset.theme = dark ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? config.dark : config.light);
      if (button) {
        button.title = dark ? config.labels.light : config.labels.dark;
        button.setAttribute("aria-label", config.labels.dark);
        button.setAttribute("aria-pressed", String(dark));
      }
      onChange(dark);
    }
    apply();
    system.addEventListener("change", apply);
    window.addEventListener("storage", event => {
      if (event.key !== key && event.key !== null) return;
      preference = event.newValue;
      apply();
    });
    return function bind(toggle) {
      button = toggle;
      button.addEventListener("click", () => {
        preference = root.dataset.theme === "dark" ? "light" : "dark";
        try { localStorage.setItem(key, preference); } catch { /* Session only */ }
        apply();
      });
      apply();
    };
  }

  function openDialog(dialog, origin) {
    if (dialog.open) return;
    if (!dialog.isConnected) document.body.append(dialog);
    dialog.showModal();
    dialog.addEventListener("close", () => {
      if (!dialog.open && origin?.isConnected) origin.focus({preventScroll:true});
    }, {once:true});
  }

  function identify(scope, config) {
    for (const node of scope.querySelectorAll("[data-site-brand]")) {
      node.textContent = config.brand;
      node.translate = false;
    }
    for (const link of scope.querySelectorAll("[data-site-contact]")) {
      link.href = "mailto:" + config.email;
      link.textContent = config.labels.contact;
    }
  }
  function normalizeSearch(value) {
    return String(value || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function navigation(header, config, url, current) {
    const actions = document.createElement("nav");
    actions.className = "shell-actions";
    actions.setAttribute("aria-label", "Main");
    actions.innerHTML = `
        <a href="/" title="Home" aria-label="Home"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 10l9-7 9 7v11h-7v-7h-4v7H3z"/></svg></a>
        <button type="button" class="shell-search" title="Search" aria-label="Search"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button>
        <button type="button" class="theme-toggle" aria-label="Dark theme">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/></svg>
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></svg>
        </button>
    `;
    const home = actions.firstElementChild;
    home.href = url;
    if (current) home.setAttribute("aria-current", "page");
    for (const [control, label] of [[home, config.labels.home], [home.nextElementSibling, config.labels.search]]) {
      control.title = label;
      control.setAttribute("aria-label", label);
    }
    header.after(actions);
    return actions;
  }

  return Object.freeze({navigation, normalizeSearch, theme, openDialog, identify});
})();
