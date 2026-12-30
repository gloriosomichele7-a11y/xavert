const trigger = document.querySelector("#header-search");
const dialog = document.createElement("dialog");
dialog.id = "universal-search";
dialog.setAttribute("aria-label", SiteConfig.labels.search);
dialog.innerHTML = `
  <div class="search-row">
    <input autofocus type="search" dir="auto" role="combobox" aria-expanded="false"
      aria-controls="header-results" aria-autocomplete="list" autocomplete="off"
      placeholder="Find a tool or task" aria-label="Find a tool or task">
    <button type="button" aria-label="Close" title="Close">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg>
    </button>
  </div>
  <div role="status"></div>
  <div id="header-results" role="listbox" aria-label="Results" hidden></div>`;
const input = dialog.querySelector("input");
const results = dialog.querySelector("#header-results");
const status = dialog.querySelector("[role=status]");
let engine, loading;
let workStarted = false;

// Track interaction only. Never copy editor contents into the search index.
if (location.pathname.startsWith("/tools/")) {
  document.addEventListener("click", event => {
    if (!workStarted || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.(".ws-nav a, .related-tools-grid a, #top a, .xavert-shell-actions a, #mobile-tabs a, #mobile-more a, #saved-tools a");
    if (!link || link.hash === "#search" || link.origin !== location.origin) return;
    if (!confirm("Leave this tool? Unsaved changes may be lost.")) event.preventDefault();
  });
  const markWork = event => {
    if ((event.type === "change" && !event.isTrusted && event.target.matches("select")) || dialog.contains(event.target) || event.target.closest?.("#top, .xavert-shell-actions, #mobile-tabs, #mobile-more, #saved-tools, .ws-nav")) return;
    if (event.type === "pointerdown" && !event.target.closest?.("canvas, [contenteditable], [draggable=true]")) return;
    if (event.type === "click" && !event.target.closest?.("main button")) return;
    workStarted = true;
  };
  for (const type of ["input", "change", "drop", "paste", "pointerdown", "click"])
    document.addEventListener(type, markWork, true);
}

function navigate(href) {
  const url = new URL(href, location.origin);
  if (url.origin !== location.origin || !url.pathname.startsWith("/tools/")) return;
  if (url.href === location.href) return dialog.close();
  if (workStarted && !confirm("Leave this tool? Unsaved changes may be lost.")) return;
  dialog.close();
  location.assign(url.href);
}

async function prepare() {
  status.textContent = "Loading tools…";
  try {
    // Read the same crawlable directory as home, including its offline shell copy.
    const [response] = await Promise.all([
      fetch("/"), import("./index.js"), window.xavertOperations || import("./toolkit-navigation.js")
    ]);
    if (!response.ok) throw Error("Directory unavailable");
    const template = document.createElement("template");
    template.innerHTML = await response.text();
    if (!template.content.querySelector("#directory .card-link")) throw Error("Missing directory");
    engine = window.xavertSearch(template.content, input, results, navigate);
    status.textContent = "";
    if (dialog.open) engine.renderResults();
  } catch {
    status.textContent = "Tools unavailable. Close search and try again.";
  } finally {
    loading = null;
  }
}

function openSearch(from) {
  if (document.querySelector("dialog[open]")) return;
  input.value = "";
  engine?.closeResults();
  AppShell.openDialog(dialog, from);
  if (!engine && !loading) loading = prepare();
}

trigger.onclick = () => openSearch(trigger);
document.addEventListener("click", event => {
  const tab = event.target.closest?.('#mobile-tabs a[href="/#search"]');
  if (!tab || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  openSearch(tab);
});
document.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.isComposing || event.altKey || document.querySelector("dialog[open]")) return;
  const typing = event.target.isContentEditable || event.target.matches?.("input,textarea,select");
  if ((!typing && event.key === "/") || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")) {
    event.preventDefault();
    openSearch(document.activeElement);
  }
});
dialog.querySelector("button").onclick = () => dialog.close();
dialog.onkeydown = event => {
  event.stopPropagation();
  if (event.key === "Escape" && !event.isComposing) {
    event.preventDefault();
    dialog.close();
  }
};
results.onclick = event => {
  const link = event.target.closest("a");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  navigate(link.href);
};
