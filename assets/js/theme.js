(() => {
  const key = "xavert-home-theme-v1";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  let preference;
  let toggle;
  try { preference = localStorage.getItem(key); } catch { /* Session only */ }

  function apply() {
    const dark = preference ? preference === "dark" : system.matches;
    root.classList.add("changing-theme");
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("changing-theme")));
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
    toggle.textContent = root.lang === "it" ? "Tema scuro" : "Dark theme";
    toggle.addEventListener("click", () => {
      preference = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, preference); } catch { /* Session only */ }
      apply();
    });
    const back = document.querySelector(".back-link");
    if (back) back.after(toggle);
    else document.querySelector("main").prepend(toggle);
    apply();
  });
})();
