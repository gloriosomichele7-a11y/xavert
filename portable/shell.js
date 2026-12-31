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
      .replace(/(?:->|→|⇒|⟶)/g, " to ")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/ß/g, "ss").replace(/ł/g, "l").replace(/ø/g, "o")
      .replace(/[\u200b-\u200f\u2060\ufeff]/g, "")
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
        <button type="button" class="shell-saved" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button>
        <button type="button" class="theme-toggle" aria-label="Dark theme">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/></svg>
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></svg>
        </button>
    `;
    const home = actions.firstElementChild;
    home.href = url;
    if (current) home.setAttribute("aria-current", "page");
    for (const [control, label] of [[home, config.labels.home], [home.nextElementSibling, config.labels.search],
      [actions.querySelector(".shell-saved"), config.labels.saved]]) {
      control.title = label;
      control.setAttribute("aria-label", label);
    }
    header.after(actions);
    return actions;
  }

  function savedTools(actions, {catalog, favorites, recents, star, current}) {
    const trigger = actions.querySelector(".shell-saved");
    const panel = document.createElement("dialog");
    panel.id = "saved-tools";
    panel.setAttribute("aria-labelledby", "saved-heading");
    panel.innerHTML = `
      <form method="dialog"><h2 id="saved-heading">Saved</h2><button autofocus>Close</button></form>
      <h3>Favorites</h3><div id="xsmart-favorites"></div>
      <h3>Recently used</h3><div id="xsmart-recents"></div>
      <button type="button" class="clear-recent">Clear recent tools</button>
      <p role="status">Stored only in this browser.</p>`;
    const list = panel.querySelector("#xsmart-favorites");
    const history = panel.querySelector("#xsmart-recents");
    const clear = panel.querySelector(".clear-recent");
    const close = panel.querySelector("form button");
    const status = panel.querySelector("[role=status]");
    function read(key) {
      try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? [...new Set(data.filter(id => catalog.has(id)))] : [];
      } catch {
        status.textContent = "Browser storage is unavailable.";
        return [];
      }
    }
    function write(key, data) {
      try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
      } catch {
        status.textContent = "Could not save changes in this browser.";
        return false;
      }
    }
    function toggle(id) {
      const ids = read(favorites);
      const remove = ids.includes(id);
      if (!write(favorites, remove ? ids.filter(item => item !== id) : [id, ...ids])) {
        if (!panel.open) open(star);
        return;
      }
      status.textContent = remove ? "Removed from favorites." : "Added to favorites.";
      refresh();
    }
    function render(target, ids, empty) {
      target.replaceChildren();
      if (!ids.length) target.textContent = empty;
      for (const [index, id] of ids.entries()) {
        const {href, title} = catalog.get(id);
        const row = document.createElement("div");
        const link = document.createElement("a");
        link.href = href;
        link.textContent = title;
        link.onclick = event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          if (id === current) event.preventDefault();
          if (id === current || href.startsWith("#")) panel.close();
        };
        row.append(link);
        if (target === list) {
          const remove = document.createElement("button");
          remove.type = "button";
          remove.textContent = "Remove";
          remove.title = "Remove " + title + " from favorites";
          remove.setAttribute("aria-label", remove.title);
          remove.onclick = () => {
            toggle(id);
            (list.children[index]?.lastChild || list.lastElementChild?.lastChild || close).focus();
          };
          row.append(remove);
        }
        target.append(row);
      }
    }
    function refresh() {
      const ids = read(favorites);
      if (star) {
        const active = ids.includes(current);
        star.setAttribute("aria-pressed", String(active));
        star.title = active ? "Remove from favorites" : "Add to favorites";
      }
      if (!panel.open) return;
      const recent = read(recents);
      render(list, ids, "Select the star on a tool to add it here.");
      render(history, recent, "Open a tool to see it here.");
      clear.hidden = !recent.length;
    }
    function open(origin) {
      if (document.querySelector("dialog[open]")) return;
      status.textContent = "Stored only in this browser.";
      openDialog(panel, origin);
      refresh();
      panel.scrollTop = 0;
    }
    panel.addEventListener("keydown", event => event.stopPropagation());
    trigger.onclick = () => open(trigger);
    clear.onclick = () => {
      if (write(recents, [])) {
        refresh();
        status.textContent = "Recent tools cleared.";
        close.focus();
      }
    };
    function visit(id) {
      current = id;
      if (star) star.hidden = !catalog.has(id);
      // Embedded previews do not count as visits.
      if (window.top === window && catalog.has(id)) write(recents, [id, ...read(recents).filter(item => item !== id)].slice(0, 12));
      refresh();
    }
    if (star) star.onclick = () => toggle(current);
    visit(current);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", event => {
      if (![null, favorites, recents].includes(event.key)) return;
      const restore = list.contains(document.activeElement) || history.contains(document.activeElement);
      refresh();
      if (restore) close.focus();
    });
    return {open, visit};
  }

  // Preserve form values, event listeners and focus when the viewport changes.
  function disclosure(node, label, ...rest) {
    const details = document.createElement("details");
    details.className = "workspace-options";
    const summary = document.createElement("summary");
    summary.textContent = label;
    node.before(details);
    details.append(summary, node, ...rest);
    details.addEventListener("invalid", () => { details.open = true; }, true);
    return details;
  }

  function backButton(home) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "shell-back";
    button.title = "Go back";
    button.setAttribute("aria-label", button.title);
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>';
    button.onclick = () => {
      // Navigation entries exclude other origins. A gap means an external visit.
      const nav = window.navigation;
      const previous = nav?.entries().find(entry => entry.index === nav.currentEntry.index - 1);
      const internal = nav?.currentEntry ? previous?.url :
        history.state?.operationStep || (history.length > 1 && document.referrer &&
          new URL(document.referrer).origin === location.origin);
      if (internal) history.back();
      else location.assign(home);
    };
    return button;
  }

  return Object.freeze({backButton, disclosure, savedTools, navigation, normalizeSearch, theme, openDialog, identify});
})();
