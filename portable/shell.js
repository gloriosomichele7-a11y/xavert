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

  return Object.freeze({normalizeSearch, theme, openDialog, identify});
})();
