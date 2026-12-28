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
  const types = ["image","video","other"];
  const labels = ["Imported","Images","Videos","Other"];
  let active, revision = 0;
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
    revision++;
    $("zoom").close();
    $("photos").replaceChildren();
    $("exportStatus").textContent = "";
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
    $("kind").value = "all";
    limit = 24;
  }
  function scan(files) {
    if (!files.length) return;
    if (files.length>500) {
      $("status").textContent = "Choose up to 500 files at a time.";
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
    $("threshold").setAttribute("aria-valuetext",tolerance+" of 64 bits");
    $("preset").value = [0,6,12].includes(tolerance) ? String(tolerance) : "custom";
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
    const amount = node("bdi",bytes(sum(extra)));
    amount.translate = false;
    $("summary").replaceChildren(amount," of space could be freed by removing duplicate files");
    $("stats").textContent = [rows,...types.map(type=>rows.filter(r=>r.type===type))]
      .map((set,i)=>(labels[i])+" "+set.length+" ("+bytes(sum(set))+")").join(" · ");
    const skipped = rows.filter(r=>r.issue||r.error).length;
    $("status").textContent = "Scan complete."+(skipped?" Incomplete checks for "+skipped+" files. Open “Files with incomplete checks” for details.":"");
    render(true);
    $("summary").focus();
  }
  const titles = {
    exact:"Exact duplicates", similar:"Similar photos", large:"Large files",
    videos:"Large videos", screenshots:"Screenshots", blur:"Possibly blurry photos",
    all:"All files", unchecked:"Files with incomplete checks"
  };
  function categories() {
    const single = test=>rows.filter(test).map(r=>[r]);
    const large = r=>r.file.size>=Math.max(0,Number($("minimum").value))*1e6;
    return {
      exact:Array.from(groups.values()).filter(g=>g.length>1),
      similar,
      large:single(large),
      videos:single(r=>r.type==="video" && large(r)),
      screenshots:single(r=>r.type==="image" && /screen[\s_-]*(shot|capture)|schermata|captura de pantalla|bildschirmfoto/i.test(r.file.name)),
      blur:single(r=>r.sharp<9),
      unchecked:single(r=>r.issue||r.error),
      all:single(()=>true)
    };
  }
  function updateSelection() {
    const chosen = Array.from(selected);
    revision++;
    $("exportStatus").textContent = "";
    $("step").textContent = reviewing ? "3. Files to review" : "2. Review results";
    $("review").textContent = reviewing ? "Back to results" : "Files to review · "+chosen.length+" selected · "+bytes(sum(chosen));
    $("review").disabled = $("clear").disabled = !chosen.length;
    $("pdf").hidden = $("save").hidden = !reviewing || !chosen.length || !$("more").hidden;

    for (const box of $("list").querySelectorAll("input")) {
      const row = rows[box.value];
      box.checked = selected.has(row);
      const group = groups.get(row.group);
      box.disabled = !box.checked && group.length>1 && group.every(r=>r===row||selected.has(r));
      box.parentElement.querySelector("span").textContent = box.disabled ? "Keep one copy" : box.checked ? "On review list" : "Add to review list";
    }
  }
  function clearPhotos() {
    for (const img of $("photos").querySelectorAll("img")) {
      URL.revokeObjectURL(img.src);
      urls.delete(img.src);
    }
    $("photos").replaceChildren();
  }
  function showPhotos(row,group) {
    const photos = $("photos");
    clearPhotos();
    const others = group.filter(r=>r!==row && r.preview);
    function pane(item) {
      const figure = node("figure","");
      const img = node("img","");
      img.src = link(item.file);
      img.alt = item.file.name;
      const caption = node("bdi",item.file.name);
      caption.translate = false;
      figure.append(img,caption);
      return figure;
    }
    photos.append(pane(row));
    if (others.length) {
      const picker = node("select","");
      picker.setAttribute("aria-label","Compare with");
      for (const other of others) {
        const option = new Option("#"+(other.id+1)+" "+other.file.name,other.id);
        option.translate = false;
        picker.add(option);
      }
      const side = node("div","");
      side.append(pane(others[0]),picker);
      picker.onchange = ()=>{
        const url = side.querySelector("img").src;
        side.firstElementChild.replaceWith(pane(rows[picker.value]));
        URL.revokeObjectURL(url);
        urls.delete(url);
      };
      photos.append(side);
    }
    if (others.length) {
      const toggle = node("button","Enlarge");
      const side = photos.lastElementChild;
      toggle.onclick = ()=>{
        side.hidden = !side.hidden;
        toggle.textContent = side.hidden ? "Compare" : "Enlarge";
      };
      photos.firstElementChild.append(toggle);
    }
    $("zoom").showModal();
  }
  $("zoom").onclose = ()=>{ if (!$("zoom").open) clearPhotos(); };
  function card(row,best,group) {
    const {file,type,preview,width,height,sharp,id} = row;
    const el = node("article","");
    if (preview || type==="video") {
      const media = node(preview?"img":"video","");
      if (preview) media.alt = file.name;
      else {
        media.controls = media.playsInline = true;
        media.preload = "none";
        media.setAttribute("aria-label",file.name);
      }
      media.onerror = ()=>media.replaceWith(node("small","Preview unavailable"));
      media.src = link(preview||file);
      if (preview) {
        const open = node("button","");
        open.className = "preview";
        open.append(media,node("span",group.length>1 ? "Compare" : "Enlarge"));
        open.onclick = ()=>showPhotos(row,group);
        el.append(open);
      } else el.append(media);
    }
    const name = node("bdi",file.webkitRelativePath||file.name);
    name.dir = "auto";
    name.translate = false;
    el.append(name,node("small","#"+(id+1)+" · "+bytes(file.size)+" · "+new Date(file.lastModified).toLocaleDateString()));
    if (preview) el.append(node("small",width+" × "+height+" · Detail "+Math.round(sharp)));
    if (row===best) el.prepend(node("strong","Recommended to keep"));
    for (const issue of [row.issue,row.error]) if (issue) el.append(node("small",issue));
    const label = node("label","");
    const box = node("input","");
    box.type = "checkbox";
    box.value = id;
    name.id = "file-"+id;
    box.setAttribute("aria-describedby",name.id);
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
    // Keep mixed groups intact and use the same filtered sets for selection and counts.
    if (kind !== "all") {
      for (const [key,groups] of Object.entries(sets)) {
        sets[key] = groups.filter(group=>group.some(row=>row.type===kind));
      }
    }
    if (initial) active = Object.keys(sets).find(key=>sets[key].length) || "all";
    if (active==="unchecked" && !sets.unchecked.length) active = "all";
    for (const [key,groups] of Object.entries(sets)) {
      const candidates = groups.flat();
      let button = menu.querySelector('[data-category="'+key+'"]');
      if (key==="unchecked" && !candidates.length) {
        button?.remove();
        continue;
      }
      if (!button) {
        button = node("button","");
        button.dataset.category = key;
        button.onclick = ()=>{
          active = key;
          limit = 24;
          render();
        };
        menu.append(button);
      }
      button.setAttribute("aria-pressed",String(key===active));
      const figures = node("small",candidates.length+" · "+bytes(sum(candidates)));
      figures.translate = false;
      button.replaceChildren(node("span",titles[key]),figures);
    }
    const key = active;
    $("filters").hidden = reviewing;
    $("hint").textContent = reviewing
      ? "Review every item before exporting. Documents may contain personal data, including names, paths, dates and photos. Nothing will be deleted."
      : key==="exact" ? "These files have identical contents. At least one copy in each group stays off the review list."
      : key==="similar" ? "Flexible finds more matches. We show one photo per exact set and recommend keeping the one with more pixels and clearer detail. Check each suggestion."
      : "Screenshot names and low edge detail are clues only. Simple scenes can look blurry. Video previews depend on browser support.";
    const order = $("order").value;
    const compare = (a,b)=>order==="name" ? a.file.name.localeCompare(b.file.name) :
      (order==="desc"?-1:1)*(a.file.size-b.file.size);
    const setsToShow = reviewing ? Array.from(selected,r=>[r]) : sets[key];
    const sorted = setsToShow.map(g=>g.slice().sort(compare)).sort((a,b)=>compare(a[0],b[0]));
    const length = sorted.flat().length;
    limit = Math.min(limit, Math.max(1,Math.ceil(length/24))*24);
    let skip = limit-24;
    let count = 0;
    const grouped = !reviewing && ["similar","exact"].includes(key);
    const list = $("list");
    list.className = grouped ? "" : "tiles";
    for (const [i,group] of sorted.entries()) {
      if (count>=24) break;
      if (skip>=group.length) {
        skip-=group.length;
        continue;
      }
      const best = !reviewing && key==="similar" ? group.reduce((a,b)=>a.quality>=b.quality?a:b) : null;
      const grid = grouped ? node("div","") : list;
      if (grouped) {
        grid.className = "tiles";
        list.append(node("h3","Group "+(i+1)+" · "+group.length+" files"),grid);
      }
      for (const row of group.slice(skip)) {
        if (count>=24) break;
        grid.append(card(row,best,group));
        count++;
      }
      skip = 0;
    }
    $("previous").hidden = limit===24;
    $("more").hidden = limit>=length;
    updateSelection();
    const pageInfo = length>24 ? " Showing "+(limit-23)+"–"+(limit-24+count)+" of "+length : "";
    const estimate = reviewing ? length+" selected · "+bytes(sum(Array.from(selected)))+" estimated" : "";
    $("total").textContent = count ? estimate+pageInfo : "No files match these filters.";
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
    if (e.target===$("preset")) $("threshold").value = e.target.value;
    if (["preset","threshold"].includes(e.target.id)) cluster();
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
    if (!reviewing || !selected.size || !$("more").hidden) return;
    const lines = Array.from(selected,({id,file})=>[
      "#"+(id+1),JSON.stringify(file.webkitRelativePath||file.name),file.size+" bytes",new Date(file.lastModified).toISOString()
    ].join("  "));
    download(new Blob(["XAVERT | Manual review\n"+lines.join("\n")],{type:"text/plain;charset=utf-8"}),"txt");
  };
  function download(blob,extension) {
    const a = node("a","");
    a.download = "xavert-cleanup."+extension;
    a.href = link(blob);
    a.click();
    setTimeout(()=>{ URL.revokeObjectURL(a.href); urls.delete(a.href); },30000);
  }
  $("pdf").onclick = async ()=>{
    if (!reviewing || !selected.size || !$("more").hidden) return;
    const start = revision;
    $("pdf").disabled = true;
    $("exportStatus").textContent = "Creating document…";
    try {
      await loadToolLibrary("jspdf");
      if (revision !== start) return;
      const doc = new window.jspdf.jsPDF({unit:"pt",format:"a4"});
      // Rasterize names with browser fonts for Unicode and bidirectional shaping.
      const canvas = document.createElement("canvas");
      canvas.width = 880;
      canvas.height = 120;
      const ctx = canvas.getContext("2d");
      let i = 0;
      for (const {file,id,preview} of selected) {
        if (i%10===0) {
          if (i) doc.addPage();
          doc.text("XAVERT | Files to review",28,34);
          await new Promise(resolve=>setTimeout(resolve,0));
        }
        if (start!==revision) return;
        const y = 52+76*(i++%10);
        if (preview) {
          const data = new Uint8Array(await preview.arrayBuffer());
          if (start!==revision) return;
          const {width,height} = doc.getImageProperties(data);
          const scale = 60/Math.max(width,height);
          doc.addImage(data,"JPEG",28,y,width*scale,height*scale);
        }
        ctx.fillStyle = "white";
        ctx.fillRect(0,0,880,120);
        ctx.fillStyle = "#132844";
        ctx.font = "24px sans-serif";
        const path = file.webkitRelativePath||file.name;
        const chars = Array.from(path);
        let line = "";
        for (const ch of chars) {
          if (ctx.measureText(line+ch).width>860) break;
          line+=ch;
        }
        ctx.fillText(line,4,30);
        let tail = path.slice(line.length);
        if (ctx.measureText(tail).width>860) {
          tail = "";
          for (const ch of chars.reverse()) {
            if (ctx.measureText(ch+tail).width>820) break;
            tail = ch+tail;
          }
          tail = "…"+tail;
        }
        ctx.fillText(tail,4,61);
        ctx.font = "21px sans-serif";
        ctx.fillText("#"+(id+1)+"   "+bytes(file.size)+"   "+new Date(file.lastModified).toLocaleDateString(),4,100);
        doc.addImage(canvas.toDataURL("image/jpeg",.92),"JPEG",102,y,440,60);
      }
      download(doc.output("blob"),"pdf");
      $("exportStatus").textContent = "Document ready.";
    } catch {
      if (start===revision) $("exportStatus").textContent = "Could not create document. Try a smaller list or export text.";
    } finally { $("pdf").disabled = false; }
  };
  window.addEventListener("pagehide",()=>reset());
})();
