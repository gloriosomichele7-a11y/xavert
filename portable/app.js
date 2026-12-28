"use strict";
document.title = Project.brand;
AppShell.identify(document, Project);
const actions = AppShell.navigation(document.querySelector("header"), Project, "#", true);
const star = document.createElement("button");
star.textContent = "☆ Favorite";
document.querySelector("header").append(star);
const saved = AppShell.savedTools(actions, {
  catalog: new Map(Project.catalog.map(({id,title}) => [id, {title, href:"#"+encodeURIComponent(id)}])),
  favorites: Project.themeKey + "-favorites", recents: Project.themeKey + "-recent",
  star, current: location.hash.slice(1)
});
window.addEventListener("hashchange", () => saved.visit(location.hash.slice(1)));
const toggle = actions.querySelector(".theme-toggle");
toggle.id = "theme";
AppShell.theme(Project)(toggle);
actions.querySelector(".shell-search").onclick = () => search.focus();
const about = document.querySelector("#about");
about.onclick = () => AppShell.openDialog(document.querySelector("dialog"), about);

const search = document.querySelector("[type=search]");
const nav = document.querySelector("main nav");
function render() {
  const query = AppShell.normalizeSearch(search.value);
  nav.replaceChildren();
  for (const {title, id} of Project.catalog) {
    if (!AppShell.normalizeSearch(title).includes(query)) continue;
    const link = document.createElement("a");
    link.href = "#" + encodeURIComponent(id);
    link.textContent = title;
    nav.append(link);
  }
}
search.oninput = render;
render();

const picker = document.querySelector("[type=file]");
const save = document.querySelector("#save");
const message = document.querySelector("[role=status]");
const progress = AppFiles.progress(document.querySelector("div"), document.querySelector("span"), document.querySelector("progress"));
let current, revision = 0;
picker.onchange = async () => {
  const job = ++revision;
  current = null;
  save.disabled = true;
  message.textContent = "";
  progress.hideProgress();
  const file = picker.files[0];
  if (!file) return;
  if (!file.size || file.size > 1048576) {
    message.textContent = "Choose a non-empty file up to 1 MiB.";
    return;
  }
  progress.showProgress("Reading file");
  try {
    new TextDecoder("utf-8", {fatal:true}).decode(await file.arrayBuffer());
    if (job !== revision) return;
    current = file;
    message.textContent = AppFiles.formatBytes(file.size);
    save.disabled = false;
  } catch {
    if (job === revision) message.textContent = "Cannot read this UTF-8 file.";
  } finally {
    if (job === revision) progress.hideProgress();
  }
};
save.onclick = () => {
  if (!current) return;
  try { AppFiles.downloadBlob(current, "notes.txt"); }
  catch { message.textContent = "Download failed. Try again."; }
};
if ("serviceWorker" in navigator && ["127.0.0.1","localhost"].includes(location.hostname)) {
  navigator.serviceWorker.register("./sw.js", {updateViaCache:"none"})
    .catch(() => { message.textContent = "Offline mode unavailable."; });
}
