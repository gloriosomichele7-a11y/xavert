// The host supplies route metadata and an optional in-page operation adapter.
async function mountWorkspace({spaces, routes, aliases, instructions = {}}, getOperations) {
  if (document.readyState !== "complete")
    await new Promise(resolve => window.addEventListener("load", resolve, {once:true}));
  const main = document.querySelector("main");
  const page = location.pathname.split("/").pop().replace(/\.html$/, "");
  const [engine, fixed] = (aliases[page] || page).split("/");
  const params = new URLSearchParams(location.search);
  const candidates = Object.keys(spaces).filter(id => spaces[id][3].some(k => k === page || k === engine));
  if (!main || !candidates.length) return;
  const id = candidates.includes(params.get("space")) ? params.get("space") :
    candidates.find(key => spaces[key][3][0] === engine) || candidates[0];
  const [title,,path,keys] = spaces[id];
  const adapter = window.workspaceAdapter;
  const operations = await getOperations();
  const create = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  function icon(d) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    const shape = document.createElementNS(svg.namespaceURI,"path");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("aria-hidden","true");
    shape.setAttribute("d", d);
    svg.append(shape);
    return svg;
  }
  const layout = create("div");
  layout.className = "ws-layout";
  const nav = create("nav");
  nav.className = "ws-nav " + id;
  nav.setAttribute("aria-label", title);
  const heading = create("strong",title);
  heading.prepend(icon(path));
  const back = main.querySelector(".shell-back") || AppShell.backButton("../");
  heading.prepend(back);
  const picker = create("details");
  const summary = create("summary");
  const list = create("div");
  picker.append(summary,list);
  const filter = create("input");
  filter.type = "search";
  filter.placeholder = "Find an operation";
  filter.setAttribute("aria-label",filter.placeholder);
  const status = create("div");
  status.setAttribute("role","status");
  function search() {
    const term = filter.value.trim().toLocaleLowerCase();
    let matches = 0;
    for (const link of links.values()) {
      link.hidden = !link.textContent.toLocaleLowerCase().includes(term);
      if (!link.hidden) matches++;
    }
    status.textContent = matches ? "" : "No matching operations.";
  }
  filter.addEventListener("input", search);
  nav.append(heading,picker);
  let wide;
  const resize = () => {
    const next = desktop.matches && layout.clientWidth >= 1060;
    if (wide === next) return;
    wide = next;
    layout.classList.toggle("ws-wide",wide);
    picker.open = wide;
    sync();
  };
  const links = new Map();
  for (const slug of keys) {
    const entries = operations.filter(o => o.slug === slug);
    const [label, glyph] = routes[slug];
    for (const item of entries.length ? entries : [{title:label}]) {
      const link = create("a",item.title);
      if (item.key && slug !== keys[0] && operations.some(o=>o.slug===keys[0] && o.key===item.key))
        link.prepend(label + " · ");
      link.prepend(icon(item.path || glyph));
      link.title = item.description || label;
      const url = new URL(slug + ".html", location.href);
      if (item.key) url.searchParams.set("tool",item.key);
      url.searchParams.set("space",id);
      link.href = url.href;
      list.append(link);
      links.set(aliases[slug] || slug + (item.key ? "/" + item.key : ""),link);
      if (adapter && adapter.engine === slug && !adapter.fixed) {
        link.dataset.operationKey = item.key;
        link.onclick = event => {
          if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
          event.preventDefault();
          if (filter.value) {
            filter.value = "";
            search();
          }
          adapter.navigate(item.key);
          if (!wide) picker.open = false;
          if (adapter.current() === item.key) main.querySelector(".op-current")?.focus({preventScroll:true});
        };
      }
    }
  }
  if (links.size > 12) {
    list.before(filter,status);
    picker.addEventListener("toggle", () => {
      if (!picker.open) {
        filter.value = "";
        search();
      }
    });
  }
  const bar = main.querySelector(".op-bar");
  const description = create("p");
  description.className = "ws-description";
  if (bar && !adapter?.fixed) bar.after(description);
  function sync() {
    const key = adapter?.current() || fixed;
    const active = links.get(engine + (key ? "/" + key : "")) || links.get(page);
    for (const a of links.values()) a.removeAttribute("aria-current");
    active?.setAttribute("aria-current","page");
    summary.textContent = active?.textContent || routes[engine]?.[0] || title;
    const operation = operations.find(item => item.slug === engine && item.key === key);
    description.textContent = operation?.description || "";
    description.hidden = !description.textContent;
    if (wide && active) list.scrollTop = Math.max(0,active.offsetTop - list.clientHeight / 2);
  }
  main.before(layout);
  layout.append(nav,main);
  main.classList.add("ws-main");
  for (const link of main.querySelectorAll(".related-tools-grid a")) {
    const slug = link.pathname.split("/").pop().replace(/\.html$/,"");
    if (keys.includes(slug) || keys.includes(aliases[slug]?.split("/")[0])) link.remove();
  }
  const related = main.querySelector(".related-tools-grid");
  if (related) {
    const section = related.closest("section");
    if (section && !related.children.length) section.hidden = true;
    else if (section) {
      const fold = create("details");
      const label = create("summary","Related tools");
      main.append(fold);
      section.querySelector("h2")?.setAttribute("hidden","");
      fold.append(label,section);
    }
  }
  // Keep technical notes with the controls. Short panel summaries are
  // already supplied by the operation catalog.
  if (description.isConnected) {
    for (const note of main.querySelectorAll(".tool-card-header > .tool-card-description")) {
      if (!note.children.length && note.textContent.trim().length < 105)
        note.classList.add("ws-summary");
    }
  }
  const about = main.querySelector(".about-card");
  if (about && !main.querySelector(".route-guide, .xw-intro")) {
    const help = create("details");
    help.className = "route-guide";
    const steps = instructions[engine] ||
      "Choose an operation from the workspace menu. Save your results before switching tools or leaving this page.";
    help.append(create("summary","How it works"), create("p",steps));
    about.before(help);
  }
  window.addEventListener("workspacechange",sync);
  // Only desktop has a second layout. Avoid observing mobile form height changes.
  const desktop = matchMedia("(min-width: 1124px)");
  const observer = new ResizeObserver(() => requestAnimationFrame(resize));
  function observeWidth() {
    observer.disconnect();
    if (desktop.matches) observer.observe(layout);
    resize();
  }
  desktop.addEventListener("change", observeWidth);
  observeWidth();
  if (adapter && !adapter.fixed) main.classList.add("ws-multi");
  if (engine === "text-toolkit" || engine === "pdf-toolkit")
    connectInputs(main, adapter, engine === "pdf-toolkit" ? "file" : "text");
}

// Keep only references to mounted fields. Clearing a field also revokes its reuse.
function connectInputs(main, adapter, kind) {
  if (!adapter || adapter.fixed) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn btn-secondary ws-reuse";
  let source, target;
  function refresh() {
    button.remove();
    const panel = document.getElementById(adapter.current() + "Tool");
    if (!panel) return;
    target = panel.querySelector(kind === "file" ?
      'input[type=file][accept*="pdf"]:not([multiple])' : 'textarea:not([readonly])');
    if (!target || target.value || !source || source === target || !source.value) return;
    if (kind === "file" && source.files.length !== 1) return;
    button.textContent = kind === "file" ? "Reuse selected PDF" :
      source.readOnly ? "Use previous result" : "Use previous text";
    main.querySelector(".op-bar").append(button);
  }
  window.addEventListener("workspacechange", refresh);
  main.addEventListener("input", event => {
    if (event.target === target) button.remove();
    if (kind === "text" && event.target.matches("textarea")) source = event.target;
  });
  main.addEventListener("change", event => {
    if (kind === "file" && event.target.matches('input[type=file][accept*="pdf"]')) {
      source = event.target;
      button.remove();
    }
  });
  main.addEventListener("click", event => {
    if (kind !== "text" || !event.target.closest("button")) return;
    const panel = document.getElementById(adapter.current() + "Tool");
    const result = panel?.querySelector("textarea[readonly]");
    if (result?.value) source = result;
  });
  button.onclick = () => {
    if (target.value || !source.value) return refresh();
    if (kind === "file") target.files = source.files;
    else target.value = source.value;
    target.dispatchEvent(new Event("input",{bubbles:true}));
    target.dispatchEvent(new Event("change",{bubbles:true}));
    button.remove();
  };
}
