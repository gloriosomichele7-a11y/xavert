const small = matchMedia("(max-width: 768px), (pointer: coarse) and (max-height: 540px)");
const root = document.documentElement;
const find = selector => document.querySelector(selector);
const nav = document.createElement("nav");
nav.id = "mobile-tabs";
nav.setAttribute("aria-label", "App navigation");
const tabs = [
  ["Home", "/", "M3 10l9-7 9 7v11h-7v-7h-4v7H3z"],
  ["Search", "/#search", "M10 3a7 7 0 1 0 .01 0M15 15l6 6"],
  ["Saved", "/#saved", "M6 3h12v18l-6-4-6 4z"],
  ["More", "", "M4 6h16M4 12h16M4 18h16"]
];
for (const [label, href, path] of tabs) {
  const item = document.createElement(href ? "a" : "button");
  if (href) item.href = href;
  item.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>' + label;
  nav.append(item);
}
const more = document.createElement("dialog");
more.id = "mobile-more";
more.setAttribute("aria-label", "More");
more.innerHTML = `<form method="dialog"><strong>More</strong><button>Close</button></form>
  <a href="/work/">Work</a><a href="/ai/">AI</a>
  <details><summary>Settings</summary><button type="button">Switch theme</button></details>
  <a href="/privacy-policy.html">Privacy</a><a href="/terms-of-use.html">Terms</a>
  <a href="mailto:support@xavert.com">Contact</a>`;
nav.lastChild.setAttribute("aria-haspopup", "dialog");
nav.lastChild.onclick = () => more.showModal();
more.querySelector("details button").onclick = () => {
  find(".theme-toggle")?.click();
  more.close();
};

const saved = find("#xavert-my-tools");
const search = find("#toolSearch");
const marker = document.createComment("Saved tools");
const empty = document.createElement("p");
empty.textContent = "Open a tool to see it here. Tap Save tool to add a favorite.";
empty.id = "mobile-empty";
saved?.before(marker);

function route() {
  if (!small.matches || !search) return;
  const section = location.hash === "#saved" ? 2 : location.hash === "#search" ? 1 : 0;
  [...nav.children].forEach((item, index) => {
    if (section === index) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  root.classList.toggle("show-saved", section === 2);
  if (section === 1) search.focus({preventScroll:true});
  else if (document.activeElement === search) search.blur();
  if (section) window.scrollTo(0, 0);
}
if (search) {
  nav.children[1].onclick = () => search.focus();
  window.addEventListener("hashchange", route);
  window.addEventListener("pageshow", route);
}

function operations(menu) {
  const grids = [...menu.querySelectorAll(".op-grid")];
  const cards = [...menu.querySelectorAll(".op-card")];
  const wrappers = [];
  for (const grid of grids) {
    const heading = grid.previousElementSibling;
    if (!heading?.matches(".op-group")) continue;
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = heading.textContent;
    heading.after(details);
    details.append(summary, grid);
    details.open = true;
    heading.hidden = true;
    wrappers.push({heading, details, grid});
  }
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = "Find an operation";
  input.setAttribute("aria-label", input.placeholder);
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  if (cards.length >= 5) menu.firstElementChild.after(input, status);
  input.oninput = () => {
    const terms = input.value.toLowerCase().trim().split(/\s+/);
    for (const card of cards) {
      const text = [...card.children].map(node => node.textContent).join(" ");
      card.hidden = !terms.every(term => text.toLowerCase().includes(term));
    }
    for (const {details, grid} of wrappers) {
      details.hidden = !grid.querySelector(".op-card:not([hidden])");
      if (!details.hidden) details.open = true;
    }
    status.textContent = cards.every(card => card.hidden) ? "No matches. Try another word." : "";
  };
  return () => {
    input.remove();
    status.remove();
    for (const card of cards) card.hidden = false;
    for (const {heading, details, grid} of wrappers) {
      details.replaceWith(grid);
      heading.hidden = false;
    }
  };
}

const shortcuts = find("#quick-start-title");
const rail = document.createElement("div");
rail.className = "shortcut-rail";
if (shortcuts) {
  function arrow(direction, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-controls", shortcuts.id);
    button.textContent = direction < 0 ? "\u2039" : "\u203a";
    button.onclick = () => shortcuts.scrollBy({left: direction * shortcuts.clientWidth * .85});
    return button;
  }
  const prev = arrow(-1, "Previous shortcuts");
  const next = arrow(1, "Next shortcuts");
  rail.append(prev, next);
  function edges() {
    if (!rail.isConnected || !rail.clientWidth) return;
    const end = shortcuts.scrollWidth - shortcuts.clientWidth;
    prev.disabled = shortcuts.scrollLeft <= 1;
    next.disabled = shortcuts.scrollLeft >= end - 1;
    rail.classList.toggle("fits", shortcuts.scrollWidth <= rail.clientWidth + 1);
  }
  shortcuts.addEventListener("scroll", edges, {passive:true});
  // Changing arrow visibility also changes the available space for links.
  new ResizeObserver(() => requestAnimationFrame(edges)).observe(rail);
}

function adjustViewport() {
  const view = window.visualViewport;
  const field = document.activeElement;
  const typing = field.matches("textarea,input,[contenteditable=true]") && !field.readOnly;
  const raised = small.matches && typing && view && view.scale === 1 &&
    root.clientHeight - view.height > 100;
  root.classList.toggle("keyboard-open", Boolean(raised));
  if (raised) {
    const rect = field.getBoundingClientRect();
    if (rect.bottom > view.offsetTop + view.height || rect.top < view.offsetTop)
      field.scrollIntoView({block:"center", behavior:"instant"});
  }
}
window.visualViewport?.addEventListener("resize", adjustViewport);
document.addEventListener("focusin", event => {
  adjustViewport();
  const control = event.target;
  if (!small.matches || !control.closest("main") || !control.matches("input,textarea,select,button,a,summary")) return;
  requestAnimationFrame(() => {
    if (control !== document.activeElement || !nav.offsetHeight) return;
    const rect = control.getBoundingClientRect();
    const bottom = nav.getBoundingClientRect().top;
    if (rect.height < bottom - 24 && rect.bottom > bottom - 8)
      control.scrollIntoView({block:"center", behavior:"instant"});
  });
});
document.addEventListener("focusout", () => requestAnimationFrame(adjustViewport));

function toolLayout(main) {
  const undo = [];
  function moveBefore(node, target) {
    if (!node || !target) return;
    const marker = document.createComment("Original tool position");
    node.before(marker);
    target.before(node);
    undo.push(() => marker.replaceWith(node));
  }
  const category = main.querySelector(":scope > .category-return");
  const actions = find(".xavert-site-header .xavert-shell-actions");
  moveBefore(category, actions);
  moveBefore(main.querySelector(".tool-hero .route-guide"), main.querySelector(".about-card, .info[aria-labelledby=related-tools-title]"));
  for (const result of main.querySelectorAll(".form-group:has(> #jsonOutput, > #escapeOutput)")) {
    moveBefore(result, result.closest(".tool-card-body").querySelector(".json-result-actions"));
  }
  moveBefore(main.querySelector(".css-editor-panel:has(#outputCss)"), main.querySelector("#css-message"));

  // Keep the original controls, event listeners and form values across rotations.
  function disclosure(node, label, ...rest) {
    const details = document.createElement("details");
    details.className = "mobile-options";
    const summary = document.createElement("summary");
    summary.textContent = label;
    node.before(details);
    details.append(summary, node, ...rest);
    details.addEventListener("invalid", () => { details.open = true; }, true);
    undo.push(() => details.replaceWith(node, ...rest));
  }
  const optionalBrief = [...main.querySelectorAll(".brief-grid > .form-group:has(#briefContext), .brief-grid > .form-group:has(#briefContext) ~ .form-group")];
  if (optionalBrief.length) {
    const [context, ...fields] = optionalBrief;
    disclosure(context, "Context, sources and preferences", ...fields);
  }
  const groups = [
    [".form-group:has(> .password-checkbox-row)", "Character options"],
    [".css-options, .diff-options, .sql-settings, .regex-options-grid", "Advanced settings"],
    [".jsfm-top-grid > aside.jsfm-panel:has(#operationSelect)", "Processing settings"],
    [".form-group:has(> #downloadFormat)", "Export format"],
    [".fav-settings-grid, .bg-settings, .palette-settings", "Image settings"],
    [".ocr-settings-grid", "Language and recognition settings"],
    [".xw-intro", "How PDF Workspace works"]
  ];
  for (const [selector, label] of groups) {
    for (const group of main.querySelectorAll(selector)) {
      if (!group.closest("details") && !group.querySelector("input[type=file],[required]"))
        disclosure(group, label);
    }
  }
  for (const description of main.querySelectorAll(".tool-card-header > .tool-card-description")) {
    if (description.textContent.trim().length > 105 && !description.children.length)
      disclosure(description, "How it works");
  }
  const title = main.querySelector("h1");
  for (const heading of main.querySelectorAll(".tool-card-title")) {
    if (heading.textContent.trim() !== title?.textContent.trim()) continue;
    heading.classList.add("mobile-duplicate");
    undo.push(() => heading.classList.remove("mobile-duplicate"));
  }
  return () => undo.reverse().forEach(fn => fn());
}

const themeMarker = document.createComment("Theme control");
let restoreTool;
let restore;
let editorSave;
function layout() {
  if (!small.matches) {
    if (!root.classList.contains('mobile-app')) return;
    if (editorSave) find('.xavert-shell-actions').append(editorSave);
    more.close();
    restoreTool?.();
    restoreTool = null;
    if (rail.isConnected) rail.replaceWith(shortcuts);
    if (themeMarker.isConnected) themeMarker.replaceWith(find(".theme-toggle"));
    root.classList.remove("keyboard-open");
    find('#mobile-style')?.remove();
    nav.remove();
    more.remove();
    empty.remove();
    if (saved) marker.after(saved);
    root.classList.remove("mobile-app", "show-saved");
    restore?.();
    restore = null;
    return;
  }
  if (!find("#mobile-style")) {
    const link = document.createElement("link");
    link.id = "mobile-style";
    link.rel = "stylesheet";
    link.href = "/assets/css/mobile.css";
    document.head.append(link);
  }
  root.classList.add("mobile-app");
  document.body.append(nav, more);
  if (shortcuts) {
    shortcuts.before(rail);
    rail.lastChild.before(shortcuts);
  }
  const toggle = find(".theme-toggle");
  const actions = find(".xavert-shell-actions, .agenda-header");
  if (actions && toggle && !find(".xe-header")) {
    toggle.before(themeMarker);
    actions.append(toggle);
  }
  editorSave = find('.xavert-shell-actions .xavert-save-tool');
  if (editorSave) find('.xe-header')?.append(editorSave);
  if (saved) find("#toolSearchCombobox").after(saved, empty);
  if (find(".op-menu")) restore = operations(find(".op-menu"));
  const main = find("main:has(.tool-hero)");
  if (main) restoreTool = toolLayout(main);
  route();
  adjustViewport();
}
small.addEventListener("change", layout);
// Deferred tool scripts build their controls during DOMContentLoaded.
if (document.readyState === "complete") layout();
else window.addEventListener("load", layout, {once:true});
