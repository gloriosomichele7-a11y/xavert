// =====================================
// XAVERT Global JavaScript
// =====================================

"use strict";

(function () {
  function clearPersistentSuccess() {
    if (typeof window.clearPersistentSuccessMessages === "function") {
      window.clearPersistentSuccessMessages();
      return;
    }

    const message = document.getElementById("message");

    if (!message) {
      return;
    }

    const isSuccess =
      message.classList.contains("message-success") ||
      message.classList.contains("success");

    if (!isSuccess) {
      return;
    }

    message.textContent = "";
    message.classList.remove("message-success", "success");
  }

  function setSampleFieldValue(element, value) {
    if (
      element instanceof HTMLInputElement &&
      (element.type === "checkbox" || element.type === "radio")
    ) {
      element.checked = Boolean(value);
    } else {
      element.value =
        value === null || value === undefined ? "" : String(value);
    }

    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function loadDeclaredSample(key) {
    const configElement = document.getElementById(`xavert-sample-${key}`);

    if (!configElement) {
      throw new Error(`Sample configuration "${key}" was not found.`);
    }

    let config;

    try {
      config = JSON.parse(configElement.textContent);
    } catch {
      throw new Error(`Sample configuration "${key}" contains invalid JSON.`);
    }

    if (
      !config ||
      typeof config !== "object" ||
      Array.isArray(config) ||
      !config.fields ||
      typeof config.fields !== "object" ||
      Array.isArray(config.fields)
    ) {
      throw new Error(`Sample configuration "${key}" is invalid.`);
    }

    const entries = Object.entries(config.fields);

    if (!entries.length) {
      throw new Error(`Sample configuration "${key}" has no fields.`);
    }

    const resolved = entries.map(([fieldId, value]) => {
      const element = document.getElementById(fieldId);

      if (
        !(
          element instanceof HTMLInputElement ||
          element instanceof HTMLTextAreaElement ||
          element instanceof HTMLSelectElement
        )
      ) {
        throw new Error(`Sample field "${fieldId}" was not found.`);
      }

      return { element, value };
    });

    resolved.forEach(({ element, value }) => {
      setSampleFieldValue(element, value);
    });

    /*
     * Optional immediate processing.
     * Add: "action": "buttonId"
     * to a sample JSON configuration when Load Sample should also
     * generate/process the example immediately.
     */
    if (typeof config.action === "string" && config.action) {
      const action = document.getElementById(config.action);

      if (action instanceof HTMLButtonElement && !action.disabled) {
        action.click();
      }
    }

    if (typeof config.focus === "string" && config.focus) {
      document.getElementById(config.focus)?.focus();
    }

    if (typeof window.showSampleSuccess === "function") {
      window.showSampleSuccess();
    } else if (typeof window.showMessage === "function") {
      window.showMessage("Sample loaded successfully.", "success");
    }
  }

  function isAvailableActionButton(element) {
    return (
      element instanceof HTMLButtonElement &&
      !element.disabled &&
      !element.closest("[hidden]")
    );
  }

  function getPrimaryActionButton() {
    const explicitButtons = Array.from(
      document.querySelectorAll("[data-primary-action]:not(:disabled)"),
    );

    const explicit = explicitButtons.find(isAvailableActionButton);

    if (explicit) {
      return explicit;
    }

    const visiblePanels = Array.from(
      document.querySelectorAll(
        ".tool-card:not([hidden]), .pdf-tool-panel:not([hidden]), .password-tool-panel:not([hidden])",
      ),
    ).filter((panel) => !panel.closest("[hidden]"));

    for (const panel of visiblePanels) {
      const buttons = Array.from(
        panel.querySelectorAll(".btn:not(.btn-secondary):not(:disabled)"),
      );

      const button = buttons.find(isAvailableActionButton);

      if (button) {
        return button;
      }
    }

    const fallbackButtons = Array.from(
      document.querySelectorAll(
        ".btn:not(.btn-secondary):not(:disabled)",
      ),
    );

    return fallbackButtons.find(isAvailableActionButton) ?? null;
  }

  function handleGlobalClearFeedback() {
    if (typeof window.showClearSuccess === "function") {
      window.showClearSuccess();
      return;
    }

    if (typeof window.clearMessage === "function") {
      window.clearMessage();
    }

    if (typeof window.showToast === "function") {
      window.showToast("Cleared.", "success");
    }
  }

  const shellCopy = {
    en: { tools: "Tools", work: "Work", ai: "AI", home: "Home", skip: "Skip to main content", kicker: "XAVERT / BROWSER TOOL", privacy: "Privacy", terms: "Terms", support: "Support" },
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function buildSiteChrome() {
    if (document.querySelector(".xavert-site-header")) return;

    const header = element("header", "xavert-site-header");
    const brand = element("a", "xavert-shell-brand");
    brand.href = "../";
    brand.setAttribute("aria-label", "XAVERT home");
    const brandIcon = document.createElement("img");
    brandIcon.src = "../favicon.svg";
    brandIcon.alt = "";
    brandIcon.width = 34;
    brandIcon.height = 34;
    brand.append(brandIcon, element("span", "", "XAVERT"));

    const nav = element("nav", "xavert-shell-nav");
    nav.setAttribute("aria-label", "XAVERT");
    const navItems = [
      ["../#services", "tools"],
      ["../work/", "work"],
      ["../ai/", "ai"],
    ];
    navItems.forEach(([href, key]) => {
      const link = element("a", "", shellCopy.en[key]);
      link.href = href;
      link.dataset.shellKey = key;
      if (new URL(link.href).pathname === window.location.pathname) {
        link.setAttribute("aria-current", "page");
      }
      nav.appendChild(link);
    });

    const actions = element("div", "xavert-shell-actions");
    const home = element("a", "xavert-shell-home", "Home");
    home.href = "../";
    home.dataset.shellKey = "home";
    actions.append(home);
    header.append(brand, nav, actions);

    const main = document.querySelector("main");
    if (main) {
      main.id ||= "xavert-main-content";
      main.tabIndex = -1;
      if (!document.querySelector(".xavert-skip-link, .skip-link, .hub-skip-link")) {
        const skipLink = element("a", "xavert-skip-link", shellCopy.en.skip);
        skipLink.href = `#${main.id}`;
        skipLink.dataset.shellKey = "skip";
        document.body.insertBefore(skipLink, main);
      }
    }
    document.body.insertBefore(header, main || document.body.firstChild);

    const hero = document.querySelector(".tool-hero");
    const title = hero?.querySelector(".tool-title, h1");
    if (hero && title && !hero.querySelector(".tool-kicker")) {
      const kicker = element("p", "tool-kicker", shellCopy.en.kicker);
      kicker.dataset.shellKey = "kicker";
      hero.insertBefore(kicker, title);
    }

    const footer = document.querySelector(".xavert-footer-note");
    if (footer) {
      footer.textContent = "";
      footer.appendChild(element("span", "xavert-footer-brand", "XAVERT"));
      const links = element("span", "xavert-footer-links");
      const privacy = element("a", "", shellCopy.en.privacy);
      privacy.href = "../privacy-policy.html";
      privacy.dataset.shellKey = "privacy";
      const terms = element("a", "", shellCopy.en.terms);
      terms.href = "../terms-of-use.html";
      terms.dataset.shellKey = "terms";
      links.append(privacy, terms);
      const support = element("a", "xavert-footer-support", "support@xavert.com");
      support.href = "mailto:support@xavert.com";
      support.setAttribute("aria-label", "Email XAVERT support");
      footer.append(links, support);
    }

    // A browser can disable storage without disabling the tool itself.
    try {
      localStorage.removeItem("xavert-language");
    } catch {
      // Removing the old language preference is optional.
    }
    document.documentElement.lang = "en";
  }

  document.addEventListener(
    "click",
    (event) => {
      const target = event.target;

      if (!(target instanceof Element)) {
        return;
      }

      const sampleButton = target.closest("[data-sample-loader]");

      if (sampleButton instanceof HTMLButtonElement) {
        const key = sampleButton.dataset.sampleLoader;

        /*
         * Empty data-sample-loader attributes are intentionally handled
         * by the tool-specific JavaScript.
         */
        if (key) {
          event.preventDefault();

          try {
            loadDeclaredSample(key);
          } catch (error) {
            console.error("XAVERT Sample Loader:", error);

            if (typeof window.showMessage === "function") {
              window.showMessage(
                error instanceof Error
                  ? error.message
                  : "Unable to load sample.",
                "error",
              );
            }
          }
        }

        return;
      }

      const clearButton = target.closest("[data-clear-action]");

      if (clearButton instanceof HTMLButtonElement) {
        /*
         * Tool-specific JavaScript performs the reset.
         * Shared Core owns only the standard Clear feedback.
         */
        window.setTimeout(handleGlobalClearFeedback, 0);
      }
    },
    true,
  );

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Enter" || event.isComposing) {
        return;
      }

      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      /*
       * XAVERT keyboard standard:
       *
       * Enter         -> run the primary action
       * Shift + Enter -> insert a new line in a textarea
       */
      if (
        target instanceof HTMLTextAreaElement &&
        event.shiftKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
        return;
      }

      if (
        target instanceof HTMLButtonElement ||
        target instanceof HTMLAnchorElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }

      const editable =
        (target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement) &&
        !target.readOnly &&
        !target.disabled;

      if (!editable) {
        return;
      }

      // Compose applies number edits on change. Enter commits the field
      // without downloading the previous layout or starting an export.
      if (target instanceof HTMLInputElement && target.closest("#composeControls")) {
        if (target.type === "number") {
          event.preventDefault();
          target.blur();
          target.focus({preventScroll: true});
        }
        return;
      }

      const button = getPrimaryActionButton();

      if (!button) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      button.click();
    },
    true,
  );

  // Shared local tool history and bookmarking. No document or file data is stored.
  function initSavedTool() {
    const found = /^\/tools\/([a-z0-9-]+\.html)$/i.exec(window.location.pathname);
    if (!found) return;
    const href = `tools/${found[1].toLowerCase()}`;
    const keyFavs = "xavert-favs-v1";
    const keyRecents = "xavert-recent-v1";
    const valid = (value) => typeof value === "string" && /^tools\/[a-z0-9-]+\.html$/.test(value);
    function read(key) {
      try {
        const value = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(value) ? [...new Set(value.filter(valid))].slice(0, 20) : [];
      } catch { return []; }
    }
    function write(key, items) {
      try { localStorage.setItem(key, JSON.stringify(items)); return true; }
      catch { return false; }
    }
    try {
      const testKey = "xavert-storage-probe";
      localStorage.setItem(testKey, "1");
      localStorage.removeItem(testKey);
    } catch { return; }
    write(keyRecents, [href, ...read(keyRecents).filter((entry) => entry !== href)].slice(0, 12));
    const actions = document.querySelector(".xavert-shell-actions");
    if (!actions || actions.querySelector(".xavert-save-tool")) return;
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "../assets/css/xavert-smart.css";
    document.head.appendChild(stylesheet);
    const save = document.createElement("button");
    save.className = "xavert-save-tool";
    save.type = "button";
    function refresh() {
      const active = read(keyFavs).includes(href);
      save.setAttribute("aria-pressed", String(active));
      save.textContent = active ? "\u2605 Saved" : "\u2606 Save tool";
      save.title = active ? "Remove from favorites" : "Add to favorites";
    }
    save.addEventListener("click", () => {
      const favorites = read(keyFavs);
      const updated = favorites.includes(href)
        ? favorites.filter((entry) => entry !== href)
        : [href, ...favorites].slice(0, 20);
      if (write(keyFavs, updated)) refresh();
    });
    actions.appendChild(save);
    refresh();
  }

  document.addEventListener("input", clearPersistentSuccess, true);
  document.addEventListener("change", clearPersistentSuccess, true);

  document.addEventListener(
    "DOMContentLoaded",
    () => {
      buildSiteChrome();
      initSavedTool();
      document.body.classList.add("xavert-ready");
    },
    { once: true },
  );
})();
