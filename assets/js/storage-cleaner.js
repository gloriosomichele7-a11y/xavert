(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const bytes = n => {
    const unit = n < 1000 ? 0 : Math.min(4,Math.floor(Math.log10(n)/3));
    return (n/1000**unit).toLocaleString(undefined,{maximumFractionDigits:2})+" "+["B","KB","MB","GB","TB"][unit];
  };
  const sum = rows => rows.reduce((n,r)=>n+r.file.size,0);
  const node = (tag,text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const types = ["Images","Videos","Other"];
  function classify(file) {
    if (/^image\//.test(file.type) || /\.(avif|heif|heic|jpe?g|png|gif|webp|bmp|tiff?|dng|raw|svg)$/i.test(file.name)) return types[0];
    if (/^video\//.test(file.type) || /\.(mp4|mov|avi|mkv|webm|m4v|3gp)$/i.test(file.name)) return types[1];
    return types[2];
  }

  let rows = [], groups = new Map(), similar = [], worker, reviewing = false, limit = 24;
  const selected = new Set(), urls = new Set();
  const link = blob => {
    const url = URL.createObjectURL(blob);
    urls.add(url);
    return url;
  };
  function release() {
    $("list").replaceChildren();
    urls.forEach(url=>URL.revokeObjectURL(url));
    urls.clear();
  }
  function reset(message="") {
    worker?.terminate();
    worker = null;
    release();
    rows = [];
    groups.clear();
    similar = [];
    selected.clear();
    reviewing = false;
    $("status").textContent = message;
    $("progress").hidden = $("cancel").hidden = $("reset").hidden = $("results").hidden = true;
    $("stats").textContent = $("summary").textContent = $("total").textContent = $("review").textContent = "";
    $("category").replaceChildren();
    $("kind").selectedIndex = 0;
    limit = 24;
  }
  function scan(files) {
    if (!files.length) return;
    if (files.length>500) {
      $("status").textContent = "Choose a smaller batch (500 files maximum).";
      return;
    }
    reset("Starting scan…");
    rows = Array.from(files,(file,id)=>({file,id,type:classify(file)}));
    $("progress").max = rows.length;
    $("progress").value = 0;
    $("progress").hidden = $("cancel").hidden = false;
    const failure = () => reset("Scan unavailable. Try a smaller batch in a current browser over HTTPS.");
    try {
      const current = worker = new Worker("../assets/js/storage-worker.js");
      current.onerror = () => { if (worker===current) failure(); };
      current.onmessage = ({data}) => {
        if (worker!==current) return;
        if (data.progress) {
          $("status").textContent = (data.phase||"Checking")+" file "+(data.id+1)+" of "+rows.length+
            (data.phase ? " · "+Math.floor(data.fraction*100)+"%" : "");
        } else if (data.done) {
          current.terminate();
          worker = null;
          finish();
        } else {
          Object.assign(rows[data.id],data);
          $("progress").value = data.id+1;
        }
      };
      current.postMessage(rows);
    } catch { failure(); }
  }

  function near(a,b,tolerance) {
    if (Math.abs(a.mean-b.mean)>24) return false;
    const target = b.hashes[0];
    return a.hashes.some(hash=>{
      let distance = 0;
      for (let i=0;i<64;i++) if (hash[i]!==target[i] && ++distance>tolerance) return false;
      return true;
    });
  }
  function cluster() {
    const tolerance = Number($("threshold").value);
    $("distance").textContent = tolerance+" / 64 bits";
    similar = [];
    // One representative per byte group. Compare against a fixed anchor
    // to avoid linking unrelated shots through a chain of weak matches.
    for (const r of rows.filter(r=>r.hashes && r.id===r.group)) {
      const match = similar.find(group=>near(group[0],r,tolerance));
      if (match) match.push(r);
      else similar.push([r]);
    }
    similar = similar.filter(group=>group.length>1);
  }
  function finish() {
    $("progress").hidden = $("cancel").hidden = true;
    $("reset").hidden = $("results").hidden = false;
    for (const row of rows) {
      if (!groups.has(row.group)) groups.set(row.group,[]);
      groups.get(row.group).push(row);
    }
    cluster();
    const extra = rows.filter(r=>r.group!==r.id);
    $("summary").textContent = bytes(sum(extra))+" potentially recoverable from exact copies";
    $("stats").textContent = [rows,...types.map(type=>rows.filter(r=>r.type===type))]
      .map((set,i)=>(types[i-1]||"Imported")+" "+set.length+" ("+bytes(sum(set))+")").join(" · ");
    const skipped = rows.filter(r=>r.issue||r.error).length;
    $("status").textContent = "Scan complete."+(skipped?" Incomplete checks for "+skipped+" files. See Unchecked.":"");
    render(true);
    $("summary").focus();
  }
  const exact = "Exact duplicates", visual = "Similar photos", large = "Large files";
  function categories() {
    const single = test=>rows.filter(test).map(r=>[r]);
    return {
      [exact]:Array.from(groups.values()).filter(g=>g.length>1),
      [visual]:similar,
      [large]:single(r=>r.file.size>=Math.max(0,Number($("minimum").value))*1e6),
      "Possible screenshots":single(r=>r.type==="Images" && /screen[\s_-]*(shot|capture)|schermata|captura de pantalla|bildschirmfoto/i.test(r.file.name)),
      "Possible blur":single(r=>r.sharp<9),
      "Unchecked":single(r=>r.issue||r.error),
      "All files":single(()=>true)
    };
  }
  function updateSelection() {
    const chosen = Array.from(selected);
    $("review").textContent = reviewing ? "Back to results" : "Review "+chosen.length+" selected · "+bytes(sum(chosen));
    $("review").disabled = $("clear").disabled = !chosen.length;
    $("save").hidden = !reviewing || !chosen.length || !$("more").hidden;
    $("total").textContent = reviewing ? chosen.length+" selected · "+bytes(sum(chosen))+" estimated" : "";
    for (const box of $("list").querySelectorAll("input")) {
      const row = rows[box.value];
      box.checked = selected.has(row);
      const group = groups.get(row.group);
      box.disabled = !box.checked && group.length>1 && group.every(r=>r===row||selected.has(r));
      box.nextSibling.textContent = box.disabled ? "Keep one copy" : "Add to list";
    }
  }
  function card(row,best) {
    const {file,type,preview,width,height,sharp,id} = row;
    const el = node("article","");
    if (preview || type==="Videos") {
      const media = node(preview?"img":"video","");
      if (preview) media.alt = file.name;
      else {
        media.controls = media.playsInline = true;
        media.preload = "none";
        media.setAttribute("aria-label",file.name);
      }
      media.onerror = ()=>media.replaceWith(node("small","Preview unavailable"));
      media.src = link(preview||file);
      el.append(media);
    }
    const name = node("bdi",file.webkitRelativePath||file.name);
    name.dir = "auto";
    el.append(name,node("small","#"+(id+1)+" · "+bytes(file.size)+" · "+new Date(file.lastModified).toLocaleDateString()));
    if (preview) el.append(node("small",width+" × "+height+" · Detail "+Math.round(sharp)));
    if (row===best) el.append(node("strong","Suggested keeper"));
    for (const issue of [row.issue,row.error]) if (issue) el.append(node("small",issue));
    const label = node("label","");
    const box = node("input","");
    box.type = "checkbox";
    box.value = id;
    box.setAttribute("aria-label","Select "+file.name+" #"+(id+1));
    box.onchange = ()=>{
      if (box.checked) selected.add(row);
      else selected.delete(row);
      if (reviewing) {
        if (!selected.size) reviewing = false;
        render();
      } else updateSelection();
    };
    label.append(box,node("span",""));
    el.append(label);
    return el;
  }
  function render(initial=false) {
    release();
    const sets = categories();
    const menu = $("category");
    const kind = $("kind").value;
    const previous = menu.value;
    menu.replaceChildren();
    for (const [key,set] of Object.entries(sets)) {
      // Keep comparison groups intact even for mixed file extensions.
      sets[key] = set.filter(g=>kind==="All types"||g.some(r=>r.type===kind));
      menu.add(new Option(key+" ("+sets[key].flat().length+")",key));
    }
    menu.value = initial ? Object.keys(sets).find(key=>sets[key].length) : previous;
    const key = menu.value;
    $("filters").hidden = reviewing;
    $("hint").textContent = reviewing
      ? "Review every item before exporting. The text file includes names, relative paths when available, sizes and dates. Nothing will be deleted."
      : key===exact ? "Verified byte for byte. At least one copy per group stays off the list."
      : key===visual ? "Higher tolerance allows more differences. One example per exact set. Suggested keepers favor resolution and edge detail. Similarity and quality are estimates and can be wrong."
      : "Screenshot names and low edge detail are clues only. Simple scenes can look blurry. Video previews depend on browser support.";
    const order = $("order").selectedIndex;
    const compare = (a,b)=>order===2 ? a.file.name.localeCompare(b.file.name) :
      (order===0?-1:1)*(a.file.size-b.file.size);
    const setsToShow = reviewing ? Array.from(selected,r=>[r]) : sets[key];
    const sorted = setsToShow.map(g=>g.slice().sort(compare)).sort((a,b)=>compare(a[0],b[0]));
    const length = sorted.flat().length;
    limit = Math.min(limit, Math.max(1,Math.ceil(length/24))*24);
    let skip = limit-24;
    let count = 0;
    const grouped = !reviewing && [visual,exact].includes(key);
    const list = $("list");
    list.className = grouped ? "" : "tiles";
    for (const [i,group] of sorted.entries()) {
      if (count>=24) break;
      if (skip>=group.length) {
        skip-=group.length;
        continue;
      }
      const best = !reviewing && key===visual ? group.reduce((a,b)=>a.quality>=b.quality?a:b) : null;
      const grid = grouped ? node("div","") : list;
      if (grouped) {
        grid.className = "tiles";
        list.append(node("h3","Group "+(i+1)+" · "+group.length+" files"),grid);
      }
      for (const row of group.slice(skip)) {
        if (count>=24) break;
        grid.append(card(row,best));
        count++;
      }
      skip = 0;
    }
    $("previous").hidden = limit===24;
    $("more").hidden = limit>=length;
    updateSelection();
    if (!count) $("total").textContent = "No files match these filters.";
    else if (length>24) $("total").textContent += " Showing "+(limit-23)+"–"+(limit-24+count)+" of "+length;
  }

  for (const [button,input] of [["choose","files"],["folder","directory"]]) {
    $(button).onclick = ()=>$(input).click();
    $(input).onchange = ()=>{
      scan($(input).files);
      $(input).value = "";
    };
  }
  $("folder").hidden = !("webkitdirectory" in $("directory"));
  $("drop").ondragover = event=>event.preventDefault();
  $("drop").ondrop = event=>{
    event.preventDefault();
    if (Array.from(event.dataTransfer.items).some(item=>item.webkitGetAsEntry?.()?.isDirectory)) {
      $("status").textContent = "Drop individual files or use Choose folder where available.";
    } else scan(event.dataTransfer.files);
  };
  $("reset").onclick = ()=>reset();
  $("cancel").onclick = ()=>reset("Scan canceled.");
  $("filters").onchange = e=>{
    if (e.target===$("threshold")) cluster();
    limit = 24;
    render();
  };
  function page(delta) {
    limit+=delta;
    render();
    $("list").scrollIntoView();
    $("list").querySelector("input:enabled")?.focus({preventScroll:true});
  }
  $("more").onclick = ()=>page(24);
  $("previous").onclick = ()=>page(-24);
  $("clear").onclick = ()=>{ selected.clear(); reviewing=false; render(); };
  $("review").onclick = ()=>{
    reviewing = !reviewing;
    limit = 24;
    render();
    $("review").focus();
  };
  $("save").onclick = ()=>{
    if (!reviewing || !selected.size) return;
    const lines = Array.from(selected,({id,file})=>[
      "#"+(id+1),JSON.stringify(file.webkitRelativePath||file.name),file.size+" bytes",new Date(file.lastModified).toISOString()
    ].join("  "));
    const a = node("a","");
    a.download = "xavert-cleanup.txt";
    a.href = link(new Blob(["XAVERT | Manual review\n"+lines.join("\n")],{type:"text/plain;charset=utf-8"}));
    a.click();
    setTimeout(()=>{ URL.revokeObjectURL(a.href); urls.delete(a.href); },30000);
  };
  window.addEventListener("pagehide",()=>reset());
})();
