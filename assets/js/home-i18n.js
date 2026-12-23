"use strict";
(() => {
  const themeButton = document.getElementById("homeTheme");
  function read(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch { /* preference is optional */ } }
  function setTheme(theme) {
    const dark = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.homeTheme = dark ? "dark" : "light";
    const copy = {themeLight:"Light theme", themeDark:"Dark theme"};
    const label = dark ? copy.themeLight : copy.themeDark;
    themeButton?.setAttribute("aria-pressed", String(dark));
    themeButton?.setAttribute("aria-label", copy.themeDark);
    themeButton?.setAttribute("title", label);
  }
  setTheme(read("xavert-home-theme-v1"));
  themeButton?.addEventListener("click", () => {
    const theme = document.documentElement.dataset.homeTheme === "dark" ? "light" : "dark";
    setTheme(theme);
    save("xavert-home-theme-v1", theme);
  });
})();
import("/assets/js/mobile.js");
