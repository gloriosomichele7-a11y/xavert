(() => {
  const key = "xavert-home-theme-v1";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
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
    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "theme-toggle";
    toggle.textContent = "Dark theme";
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
    const back = document.querySelector(".back-link");
    if (back) back.after(toggle);
    else document.querySelector("main").prepend(toggle);
    apply();
  });
})();
import("/assets/js/mobile.js");
