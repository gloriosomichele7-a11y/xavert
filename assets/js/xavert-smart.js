"use strict";
(() => {
  const saved = document.getElementById("xavert-my-tools");
  const favList = document.getElementById("xsmart-favorites");
  const recentList = document.getElementById("xsmart-recents");
  const favArea = document.getElementById("xsmart-fav-area");
  const recentArea = document.getElementById("xsmart-recent-area");
  const clearRecent = document.getElementById("xsmart-clear-recent");
  if (![saved, favList, recentList, favArea, recentArea, clearRecent].every(Boolean)) return;

  const keyFavorites = "xavert-favs-v1";
  const keyRecents = "xavert-recent-v1";
  const toolMap = new Map(
    Array.from(document.querySelectorAll("#services a.card-link[href^='tools/']"))
      .map((link) => [link.getAttribute("href"), link.querySelector("h3")?.textContent?.trim() || "Tool"]),
  );
  toolMap.set("tools/file-toolkit.html?tool=zip","ZIP file tools");
  function readList(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value)
        ? [...new Set(value.filter((url) => typeof url === "string" && toolMap.has(url)))].slice(0, 20)
        : [];
    } catch { return []; }
  }
  function setList(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); return true; }
    catch { return false; }
  }

  function toolLink(url) {
    if (!toolMap.has(url)) return null;
    const link = document.createElement("a");
    link.className = "xsmart-saved-link";
    link.href = url;
    link.textContent = toolMap.get(url);
    return link;
  }

  function renderSaved() {
    favList.replaceChildren();
    recentList.replaceChildren();
    const favorites = readList(keyFavorites);
    const recents = readList(keyRecents).slice(0, 6);
    for (const url of favorites) {
      const row = document.createElement("div");
      row.className = "xsmart-saved-item";
      row.appendChild(toolLink(url));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "xsmart-remove";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${toolMap.get(url)} from favorites`);
      remove.addEventListener("click", () => {
        setList(keyFavorites, readList(keyFavorites).filter((entry) => entry !== url));
        renderSaved();
      });
      row.appendChild(remove);
      favList.appendChild(row);
    }
    for (const url of recents) recentList.appendChild(toolLink(url));
    favArea.hidden = !favorites.length;
    recentArea.hidden = !recents.length;
    saved.hidden = !favorites.length && !recents.length;
  }
  clearRecent.addEventListener("click", () => {
    setList(keyRecents, []);
    renderSaved();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === keyFavorites || event.key === keyRecents) renderSaved();
  });
  window.addEventListener("pageshow", renderSaved);
  renderSaved();
})();
