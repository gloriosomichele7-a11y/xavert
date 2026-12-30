const small = matchMedia("(max-width: 768px), (pointer: coarse) and (max-height: 540px)");
const root = document.documentElement;
const find = selector => document.querySelector(selector);
const nav = document.createElement("nav");
nav.id = "mobile-tabs";
nav.setAttribute("aria-label", "App navigation");
// Labels can grow under translation or text scaling. Always reserve the real dock height.
new ResizeObserver(() => requestAnimationFrame(() => {
  const height = nav.offsetHeight;
  if (height && root.style.getPropertyValue("--measured-dock") !== height + "px")
    root.style.setProperty("--measured-dock", height + "px");
})).observe(nav);
for (const token of document.querySelectorAll(".brand, .xavert-shell-brand span, code, kbd, samp")) {
  token.translate = false;
}
for (const field of document.querySelectorAll("textarea:not([dir]), input[type=search]:not([dir])")) {
  field.dir = "auto";
}
const {labels} = SiteConfig;
const tabs = [
  [labels.home, "/", "M3 10l9-7 9 7v11h-7v-7h-4v7H3z"],
  [labels.search, "/#search", "M10 3a7 7 0 1 0 .01 0M15 15l6 6"],
  [labels.saved, "/#saved", "M6 3h12v18l-6-4-6 4z"],
  [labels.more, "", "M4 6h16M4 12h16M4 18h16"]
];
for (const [label, href, path] of tabs) {
  const item = document.createElement(href ? "a" : "button");
  if (href) item.href = href;
  item.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
  item.append(label);
  nav.append(item);
}
const more = document.createElement("dialog");
more.id = "mobile-more";
more.setAttribute("aria-label", labels.more);
more.innerHTML = `<form method="dialog"><strong>More</strong><button>Close</button></form>
  <details><summary>Settings</summary><button type="button">Switch theme</button></details>
  <a href="/privacy-policy.html">Privacy</a><a href="/terms-of-use.html">Terms</a>
  <a data-site-contact></a>`;
AppShell.identify(more, SiteConfig);
more.querySelector("strong").textContent = labels.more;
nav.lastChild.setAttribute("aria-haspopup", "dialog");
nav.lastChild.onclick = () => AppShell.openDialog(more, nav.lastChild);
more.querySelector("details button").onclick = () => {
  find(".theme-toggle")?.click();
  more.close();
};

const search = find("#toolSearch");
nav.children[2].setAttribute("aria-haspopup", "dialog");
nav.children[2].onclick = event => {
  event.preventDefault();
  window.savedTools.then(controller => controller.open(nav.children[2]));
};

function route() {
  if (!small.matches || !search) return;
  const section = location.hash === "#search" ? 1 : 0;
  [...nav.children].forEach((item, index) => {
    if (section === index) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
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
  for (const result of main.querySelectorAll(".form-group:has(> #jsonOutput, > #escapeOutput)")) {
    moveBefore(result, result.closest(".tool-card-body").querySelector(".json-result-actions"));
  }
  moveBefore(main.querySelector(".css-editor-panel:has(#outputCss)"), main.querySelector("#css-message"));

  const format = main.querySelector(".form-group:has(> #downloadFormat)");
  if (format && !format.closest("details")) {
    const panel = disclosure(format, "Export format");
    undo.push(() => panel.replaceWith(format));
  }
  const optionalBrief = [...main.querySelectorAll(".brief-grid > .form-group:has(#briefContext), .brief-grid > .form-group:has(#briefContext) ~ .form-group")];
  if (optionalBrief.length) {
    const [context, ...fields] = optionalBrief;
    const panel = disclosure(context, "Context, sources and preferences", ...fields);
    undo.push(() => panel.replaceWith(context, ...fields));
  }
  return () => undo.reverse().forEach(fn => fn());
}

// Preserve form values, event listeners and focus when the viewport changes.
function disclosure(node, label, ...rest) {
  const details = document.createElement("details");
  details.className = "workspace-options mobile-options";
  const summary = document.createElement("summary");
  summary.textContent = label;
  node.before(details);
  details.append(summary, node, ...rest);
  details.addEventListener("invalid", () => { details.open = true; }, true);
  return details;
}

function prepareWorkspace(main) {
  // Direct routes already identify the operation. Keep their supporting text
  // with the tips, after the controls, without duplicating it on rotation.
  const guide = main.querySelector(".tool-hero .route-guide");
  const reference = main.querySelector(".about-card, .info[aria-labelledby=related-tools-title]");
  if (guide && reference) {
    const intro = main.querySelector(".tool-hero > .tool-route");
    if (intro) guide.querySelector("summary").after(intro);
    reference.before(guide);
  }
  const title = main.querySelector("h1")?.textContent.trim().toLowerCase();
  // These pages use a paraphrase of the page title above a single form.
  const singleTask = new Set([
    "unit-converter", "ai-brief-builder", "ai-response-reviewer", "color-palette-extractor",
    "csv-viewer-editor", "diff-checker", "hash-generator", "html-minifier", "jwt-decoder",
    "lorem-ipsum-generator", "markdown-editor", "meta-tag-generator", "open-graph-generator",
    "qr-generator", "robots-generator", "sitemap-generator", "smart-spreadsheet-compare",
    "unix-timestamp-converter", "user-agent-parser", "word-character-counter",
    "xml-json-converter", "yaml-json-converter", "file-hash-checker",
    "barcode-generator", "base64-toolkit", "cron-expression-generator", "env-generator",
    "html-entity-encoder-decoder", "htaccess-generator", "http-header-analyzer",
    "jwt-generator", "qr-code-scanner-reader", "regex-tester", "sql-minifier",
    "sql-formatter", "xml-formatter-validator", "image-metadata-exif-cleaner"
  ]);
  const headings = main.querySelectorAll(".tool-card-header > .tool-card-title");
  for (const heading of headings) {
    if (document.body.dataset.startOperation ||
        heading.textContent.trim().toLowerCase() === title ||
        (headings.length === 1 && singleTask.has(document.body.dataset.tool)))
      heading.classList.add("repeat-title");
  }
  const sqlSettings = main.querySelector(".sql-settings");
  const sqlHint = main.querySelector(".sql-note");
  if (sqlSettings && sqlHint) disclosure(sqlSettings, "SQL dialect and formatting", sqlHint);
  const groups = [
    [".form-group:has(> .password-checkbox-row)", "Character options"],
    [".css-options, .diff-options, .regex-options-grid", "Advanced settings"],
    [".jsfm-top-grid > aside.jsfm-panel:has(#operationSelect)", "Processing settings"],
    [".fav-settings-grid, .bg-settings", "Image settings"],
    [".xw-intro", "How the PDF page editor works"]
  ];
  for (const [selector, label] of groups) {
    for (const group of main.querySelectorAll(selector)) {
      if (!group.closest("details") && !group.querySelector("input[type=file],[required],[data-primary-action]"))
        disclosure(group, label);
    }
  }
  for (const description of main.querySelectorAll(".tool-card-header > .tool-card-description")) {
    if (guide && document.body.dataset.startOperation && headings.length === 1 && !description.children.length)
      guide.append(description);
    else if (description.textContent.trim().length > 105 && !description.children.length)
      disclosure(description, "How it works");
  }
}

let restoreTool;
let restore;
function layout() {
  if (!small.matches) {
    if (!root.classList.contains('mobile-app')) return;
    more.close();
    restoreTool?.();
    restoreTool = null;
    root.classList.remove("keyboard-open");
    find('#mobile-style')?.remove();
    nav.remove();
    root.style.removeProperty("--measured-dock");
    more.remove();
    root.classList.remove("mobile-app");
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
  if (find(".op-menu")) restore = operations(find(".op-menu"));
  const main = find("main:has(.tool-hero)");
  if (main) restoreTool = toolLayout(main);
  route();
  adjustViewport();
}
small.addEventListener("change", layout);
// Deferred tool scripts build their controls during DOMContentLoaded.
function startLayout() {
  const main = find("main:has(.tool-hero)");
  if (main) prepareWorkspace(main);
  layout();
}
if (document.readyState === "complete") startLayout();
else window.addEventListener("load", startLayout, {once:true});
