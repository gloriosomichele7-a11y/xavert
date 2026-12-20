"use strict";
(() => {
  const scriptUrl = document.currentScript.src;
  const $ = (id) => document.getElementById(id),
    form = document.querySelector("form");
  form.onsubmit = (e) => e.preventDefault();
  for (const b of form.querySelectorAll("button")) b.type = "button";
  const message = (s) => ($("status").textContent = s);
  let pages = [],
    index = 0,
    mode = "copy",
    drag = null,
    url,
    epoch = 0,
    worker,
    ocrWorker;
  const current = () => pages[index],
    view = $("view");
  function invalidate() {
    if (url) URL.revokeObjectURL(url);
    url = null;
    $("save").hidden = true;
    $("save").removeAttribute("href");
    $("result").textContent = "";
    for (const c of $("sheets").children) c.width = 0;
    $("sheets").replaceChildren();
  }
  function run(action) {
    return async () => {
      const token = epoch;
      const check = () => {
        if (token !== epoch) throw Error();
      };
      $("work").disabled = true;
      message("Elaborazione locale…");
      try {
        await action(check);
        check();
        message("Pronto");
      } catch (e) {
        if (token === epoch)
          message(
            e instanceof Notice
              ? e.message
              : "Operazione non riuscita. Controlla formato, dimensioni e memoria.",
          );
      } finally {
        if (token === epoch) $("work").disabled = false;
      }
    };
  }
  class Notice extends Error {}
  function requireValue(ok, msg) {
    if (!ok) throw new Notice(msg);
  }
  function clear() {
    epoch++;
    worker?.terminate();
    ocrWorker?.terminate();
    worker = ocrWorker = null;
    for (const p of pages) p.src.width = 0;
    pages = [];
    index = 0;
    drag = null;
    form.reset();
    $("places").replaceChildren();
    $("placeNote").textContent = "";
    $("target").disabled = false;
    for (const el of form.querySelectorAll("output,textarea")) el.value = "";
    $("work").disabled = false;
    select(0);
    message("Sessione cancellata");
  }
  $("clear").onclick = clear;
  window.addEventListener("pagehide", clear);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) clear();
  });
  function render() {
    const p = current();
    view.width = 0;
    if (!p) {
      $("geometry").disabled = false;
      $("hint").textContent = "";
      return;
    }
    const editing = mode === "edit";
    const image = editing ? p.src : Scan.paint(Scan.rectify(p), p.masks);
    view.width = image.width;
    view.height = image.height;
    const ctx = view.getContext("2d");
    ctx.drawImage(image, 0, 0);
    if (!editing) image.width = 0;
    else {
      ctx.lineWidth = Math.max(2, view.width / 180);
      ctx.strokeStyle = "#ef223e";
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      p.points.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
      ctx.stroke();
      for (const [x, y] of p.points) {
        ctx.beginPath();
        ctx.arc(x, y, view.width / 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    $("hint").textContent = editing
      ? "Trascina il vertice più vicino. Conferma per raddrizzare."
      : mode === "mask"
        ? "Trascina un rettangolo per oscurare la copia."
        : "Anteprima della copia · " + p.masks.length + " oscuramenti";
    $("geometry").disabled = !!p.masks.length;
    $("undo").disabled = !p.masks.length;
    $("edit").textContent = editing ? "Conferma bordi" : "Regola vertici";
    $("mask").textContent =
      mode === "mask" ? "Fine oscuramento" : "Oscura area";
  }
  function select(n) {
    index = n;
    mode = "copy";
    drag = null;
    invalidate();
    $("list").replaceChildren();
    $("session").hidden = !pages.length;
    $("review").value = "";
    pages.forEach((p, i) => {
      const li = document.createElement("li"),
        b = document.createElement("button"),
        box = document.createElement("input"),
        label = document.createElement("label");
      b.type = "button";
      b.textContent = "Facciata " + (i + 1) + " · " + p.type;
      b.setAttribute("aria-pressed", i === index);
      b.onclick = () => select(i);
      box.type = "checkbox";
      box.checked = p.checked;
      box.onchange = () => {
        p.checked = box.checked;
        invalidate();
      };
      label.textContent = "Verificata";
      label.prepend(box);
      li.append(b, label);
      $("list").append(li);
    });
    const p = current();
    if (p) {
      $("heading").textContent = "02 · Facciata " + (index + 1);
      $("prev").disabled = !index;
      $("next").disabled = index === pages.length - 1;
      for (const k of ["angle", "contrast", "mm", "height", "preset"])
        $(k).value = k === "contrast" ? Math.round(p.contrast * 100) : p[k];
      $("preset").lastElementChild.disabled = !p.original;
      $("review").value = p.text;
    }
    render();
  }
  function changed() {
    invalidate();
    const p = current();
    p.checked = false;
    p.text = $("review").value = "";
    $("list").children[index].querySelector("input").checked = false;
    render();
  }
  function importFiles(input) {
    input.onchange = run(async (check) => {
      const files = [...input.files];
      input.value = "";
      requireValue(
        files.length &&
          files.length <= 12 &&
          files.reduce((s, f) => s + f.size, 0) <= FileTools.maxBytes,
        "Massimo 12 file e 64 MiB per selezione.",
      );
      FileTools.limits(files);
      let budget =
        24000000 - pages.reduce((s, p) => s + p.src.width * p.src.height, 0);
      const batch = [];
      function allocate(w, h) {
        requireValue(
          pages.length + batch.length < 12 &&
            w * h <= budget &&
            Math.min(w, h) >= 20,
          "Limite facciate o pixel superato, oppure immagine troppo piccola.",
        );
        budget -= w * h;
        return Scan.canvas(w, h);
      }
      function add(src, original) {
        const [mm, height] = original || [
          Math.min(190, (270 * src.width) / src.height),
          Math.min(270, (190 * src.height) / src.width),
        ];
        batch.push({
          src,
          original,
          type: original ? "PDF" : "Foto",
          preset: original ? "source" : "custom",
          points: Scan.full(src),
          mm: +mm.toFixed(4),
          height: +height.toFixed(4),
          angle: 0,
          contrast: 1,
          masks: [],
          text: "",
        });
      }
      try {
        for (const file of files) {
          const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
          check();
          const header = String.fromCharCode(...bytes);
          if (header.startsWith("%PDF-")) {
            const base = new URL("vendor/pdfjs-dist/", scriptUrl).href,
              lib = await import(base + "legacy/build/pdf.min.mjs");
            lib.GlobalWorkerOptions.workerSrc =
              base + "legacy/build/pdf.worker.min.mjs";
            check();
            const pdf = await DocumentMedia.loadPdfJs(file, lib, {
              cMapUrl: base + "cmaps/",
              standardFontDataUrl: base + "standard_fonts/",
              iccUrl: base + "iccs/",
              wasmUrl: base + "wasm/",
            });
            try {
              requireValue(
                pdf.numPages + pages.length + batch.length <= 12,
                "Il PDF supera il limite di facciate.",
              );
              for (let i = 1; i <= pdf.numPages; i++) {
                check();
                const page = await pdf.getPage(i),
                  { width: w, height: h } = page.getViewport({ scale: 1 });
                const viewport = page.getViewport({
                  scale: Math.min(3, 2200 / Math.max(w, h)),
                });
                const src = allocate(
                  Math.round(viewport.width),
                  Math.round(viewport.height),
                );
                await page.render({
                  canvasContext: src.getContext("2d"),
                  viewport,
                }).promise;
                check();
                add(src, [(w * 25.4) / 72, (h * 25.4) / 72]);
                page.cleanup();
              }
            } finally {
              await pdf.destroy();
            }
          } else {
            requireValue(
              (bytes[0] === 255 && bytes[1] === 216) ||
                header.slice(1, 4) === "PNG" ||
                header.slice(8) === "WEBP",
              "Formato non supportato.",
            );
            const bitmap = await createImageBitmap(file);
            try {
              check();
              const scale = Math.min(
                1,
                2200 / Math.max(bitmap.width, bitmap.height),
              );
              const src = allocate(
                  Math.round(bitmap.width * scale),
                  Math.round(bitmap.height * scale),
                ),
                ctx = src.getContext("2d");
              ctx.fillStyle = "white";
              ctx.fillRect(0, 0, src.width, src.height);
              ctx.drawImage(bitmap, 0, 0, src.width, src.height);
              add(src);
            } finally {
              bitmap.close();
            }
          }
        }
        check();
      } catch (e) {
        for (const p of batch) p.src.width = 0;
        throw e;
      }
      const start = pages.length;
      pages.push(...batch);
      select(start);
    });
  }
  importFiles($("files"));
  importFiles($("camera"));
  for (const [id, delta] of [
    ["prev", -1],
    ["next", 1],
  ])
    $(id).onclick = () => {
      const p = pages.splice(index, 1)[0];
      pages.splice(index + delta, 0, p);
      select(index + delta);
    };
  $("remove").onclick = () => {
    pages.splice(index, 1)[0].src.width = 0;
    select(Math.max(0, Math.min(index, pages.length - 1)));
  };
  $("edit").onclick = () => {
    mode = mode === "edit" ? "copy" : "edit";
    render();
  };
  $("mask").onclick = () => {
    mode = mode === "mask" ? "copy" : "mask";
    render();
  };
  $("undo").onclick = () => {
    current().masks.pop();
    changed();
  };
  for (const id of ["auto", "full"])
    $(id).onclick = () => {
      const p = current(),
        points = id === "auto" ? Scan.detect(p.src) : Scan.full(p.src);
      if (points) p.points = points;
      mode = "edit";
      changed();
      message(
        points
          ? "Verifica i vertici"
          : "Bordi incerti. Regola i vertici manualmente.",
      );
    };
  function point(e) {
    const rect = view.getBoundingClientRect();
    return [
      [e.clientX - rect.left, rect.width, view.width],
      [e.clientY - rect.top, rect.height, view.height],
    ].map(([v, d, s]) => Math.min(s, Math.max(0, (v / d) * s)));
  }
  view.onpointerdown = (e) => {
    if (mode === "copy" || $("work").disabled || drag) return;
    view.setPointerCapture(e.pointerId);
    const [x, y] = point(e),
      dist = current().points.map(([a, b]) => Math.hypot(a - x, b - y));
    drag = { id: e.pointerId, x, y, i: dist.indexOf(Math.min(...dist)) };
  };
  view.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const [x, y] = point(e);
    if (mode === "edit") {
      const p = current(),
        next = p.points.slice();
      next[drag.i] = [x, y];
      if (Scan.valid(next)) {
        message("Verifica i vertici");
        p.points = next;
        changed();
      } else message("Ritaglio non valido. Mantieni quattro vertici ordinati e lati sufficientemente lunghi.");
    } else {
      render();
      view.getContext("2d").fillRect(drag.x, drag.y, x - drag.x, y - drag.y);
    }
  };
  view.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const [x, y] = point(e),
      w = Math.abs(x - drag.x),
      h = Math.abs(y - drag.y);
    if (mode === "mask" && w >= 1 && h >= 1) {
      current().masks.push([Math.min(x, drag.x), Math.min(y, drag.y), w, h]);
      changed();
    }
    drag = null;
    render();
  };
  view.onpointercancel = () => {
    drag = null;
    render();
  };
  for (const id of ["angle", "contrast", "mm", "height"])
    $(id).oninput = () => {
      const p = current();
      if (id === "mm" || id === "height") {
        p.preset = $("preset").value = "custom";
        p[id] = +$(id).value;
      } else if (id === "angle")
        p.angle = Math.max(-180, Math.min(180, +$("angle").value));
      else p.contrast = +$("contrast").value / 100;
      changed();
    };
  $("preset").onchange = () => {
    const p = current();
    p.preset = $("preset").value;
    const size = { card: [85.6, 53.98], a4: [210, 297], source: p.original }[
      p.preset
    ];
    if (size) [p.mm, p.height] = size;
    p.checked = false;
    select(index);
  };
  $("review").oninput = () => (current().text = $("review").value);
  $("ocr").onclick = run(async (check) => {
    mode = "copy";
    render();
    const base = new URL(
      "../assets/js/vendor/tesseract.js@7.0.0/",
      location.href,
    ).href;
    const engine = await Tesseract.createWorker("ita", 1, {
      workerPath: base + "worker.min.js",
      workerBlobURL: false,
      corePath: base + "tesseract-core-lstm.wasm.js",
      langPath: base,
      cacheMethod: "none",
      errorHandler: () => {},
    });
    try {
      check();
      ocrWorker = engine;
      const { data } = await engine.recognize(view);
      check();
      current().text = $("review").value = data.text;
    } finally {
      engine.terminate();
      if (engine === ocrWorker) ocrWorker = null;
    }
  });

  function layout() {
    const per = +$("layout").value;
    return pages.map((p, i) => {
      const w = p.mm,
        h = p.height;
      requireValue(
        w >= 1 && h >= 1 && w <= 210.001 && h <= 297 / per + 0.001,
        "La facciata " +
          (i + 1) +
          " non entra nello spazio A4 scelto. Controlla i millimetri.",
      );
      return {
        sheet: Math.floor(i / per),
        source: i,
        x: (210 - w) / 2,
        y: (((i % per) + 0.5) * 297) / per - h / 2,
        w,
        h,
        angle: 0,
        l: 0,
        r: 0,
        t: 0,
        b: 0,
      };
    });
  }
  function sheet(items, n, scale) {
    const out = Scan.canvas(210 * scale, 297 * scale),
      ctx = out.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, out.width, out.height);
    for (const i of items.filter((i) => i.sheet === n)) {
      const p = pages[i.source],
        c = Scan.paint(Scan.rectify(p), p.masks);
      ctx.drawImage(c, i.x * scale, i.y * scale, i.w * scale, i.h * scale);
      c.width = 0;
    }
    return out;
  }
  function compose(items, sheets, sources) {
    return new Promise((resolve, reject) => {
      const task = (worker = new Worker("../assets/js/pdf-compose-worker.js"));
      function stop() {
        task.terminate();
        if (task === worker) worker = null;
      }
      task.onmessage = ({ data }) => {
        stop();
        if (data.error) reject(Error());
        else resolve(new Blob([data.bytes], { type: "application/pdf" }));
      };
      task.onerror = () => {
        stop();
        reject(Error());
      };
      task.postMessage({ width: 210, height: 297, items, sheets, sources });
    });
  }
  async function encode(items, count, format, q, check) {
    const pdf = format === "PDF",
      png = format === "PNG",
      sources = [],
      zip = new JSZip();
    for (let n = 0; n < (pdf ? pages.length : count); n++) {
      check();
      const p = pages[n],
        c = pdf
          ? Scan.paint(Scan.rectify(p), p.masks)
          : sheet(items, n, 200 / 25.4);
      const file = await DocumentMedia.canvasToBlob(
        c,
        png ? "image/png" : "image/jpeg",
        q,
      );
      c.width = 0;
      check();
      if (pdf) sources.push({ type: "jpg", file });
      else if (count === 1 && format !== "ZIP") return file;
      else
        zip.file(
          "foglio-" + String(n + 1).padStart(2, "0") + (png ? ".png" : ".jpg"),
          file,
          { date: new Date(2000, 0, 1) },
        );
    }
    return pdf
      ? compose(items, count, sources)
      : zip.generateAsync({ type: "blob" });
  }
  for (const id of ["layout", "format", "target"])
    $(id).oninput = () => {
      invalidate();
      $("target").disabled = $("format").value === "PNG";
    };
  for (const id of ["preview", "export"])
    $(id).onclick = run(async (check) => {
      invalidate();
      mode = "copy";
      render();
      const items = layout(),
        count = items.at(-1).sheet + 1;
      for (let n = 0; n < count; n++) $("sheets").append(sheet(items, n, 2));
      const warnings = [];
      if (pages.some((p) => !p.checked)) warnings.push("Checklist incompleta.");
      for (const i of items) {
        const p = pages[i.source],
          c = Scan.rectify(p);
        if (Math.min(c.width / i.w, c.height / i.h) * 25.4 < 150)
          warnings.push("Risoluzione inferiore a 150 ppi.");
        if (Math.abs((c.width * i.h) / (c.height * i.w) - 1) > 0.04)
          warnings.push("Proporzioni diverse dalla sorgente.");
        c.width = 0;
      }
      $("result").textContent = [...new Set(warnings)].join(" ");
      if (id === "preview") return;
      const format = $("format").value,
        target = format === "PNG" ? 0 : +$("target").value * 1000;
      requireValue(target >= 0, "Controlla la dimensione obiettivo.");
      let blob, q;
      for (q of [0.94, 0.8, 0.65, 0.5, 0.38]) {
        blob = await encode(items, count, format, q, check);
        check();
        if (!target || blob.size <= target) break;
      }
      if (target && blob.size > target)
        warnings.push("Obiettivo non raggiunto.");
      if (q < 0.65 || (target && blob.size > target))
        warnings.push(
          "Leggibilità a rischio. Controlla il file prima di inviarlo.",
        );
      const ext =
        format === "PDF" ? "pdf" : count > 1 ? "zip" : format.toLowerCase();
      $("result").textContent =
        Math.ceil(blob.size / 1000) +
        " kB · " +
        [...new Set(warnings)].join(" ");
      $("save").download = "allegati." + ext;
      $("save").href = url = URL.createObjectURL(blob);
      $("save").hidden = false;
    });
  const it = TaxModules.IT;
  const archive = createPlaceIndex(globalThis.anprData || []);
  const note = $("placeNote");
  for (const p of archive.provinces)
    $("province").add(new Option(p === "EE" ? "EE · Stati esteri" : p, p));

  function lookup() {
    const date = $("birth").value;
    const query = $("locality").value.trim();
    const list = $("places");
    list.replaceChildren();
    $("place").value = "";
    const rows = archive.search(query, $("province").value, date);
    const matches = rows.filter(r => r.exact && r.valid);
    function choose(r) {
      $("place").value = r.code;
      $("theory").value = "";
      note.textContent = r.name + " (" + r.province + ") · " + r.code +
        (r.province === "EE" ? " · Validità storica estera non verificabile. Controlla la fonte ufficiale."
          : date > "2023-05-16" ? " · Nascita successiva all’ultimo aggiornamento. Verifica il codice." : "");
    }
    for (const r of rows.slice(0, 12)) {
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = !r.valid;
      button.textContent = r.name + " (" + r.province + ") · " +
        (r.code === "ND" ? "codice mancante" : r.code) +
        (r.province === "EE" ? "" : " · dal " + r.start +
          (r.end === "9999-12-31" ? "" : " al " + r.end));
      button.onclick = () => {
        $("locality").value = r.name;
        list.replaceChildren();
        choose(r);
      };
      list.append(button);
    }
    if (matches.length === 1) return choose(matches[0]);
    note.textContent = !archive.provinces.length ? "Archivio assente. Inserisci il codice manualmente."
      : !query ? "Cerca un luogo o inserisci il codice manualmente."
      : !rows.length ? "Luogo assente. Controlla nome storico e provincia."
      : !date ? "Inserisci la data di nascita per selezionare il luogo."
      : matches.length > 1 ? "Nome ambiguo. Scegli il luogo o specifica la provincia."
      : !rows.some(r => r.valid) ? "Nessun codice disponibile per questa data. Verifica il nome storico."
      : rows.length > 12 ? "Primi 12 risultati. Precisa la ricerca."
      : "Scegli il luogo dall’elenco.";
  }
  $("locality").oninput = $("province").oninput = lookup;
  $("birth").oninput = () => {
    if ($("locality").value) lookup();
  };
  $("place").oninput = () => {
    $("locality").value = $("province").value = "";
    $("places").replaceChildren();
    note.textContent = "Codice manuale. Esistenza e validità alla nascita non verificate.";
  };
  $("italia").oninput = () => {
    for (const output of $("italia").querySelectorAll("output"))
      output.value = "";
  };
  $("calculate").onclick = () => {
    try {
      if (!$("place").value.trim()) throw Error("Seleziona un luogo valido o inserisci il codice catastale.");
      const values = Object.fromEntries(
        ["surname", "name", "birth", "sex", "place"].map((k) => [
          k,
          $(k).value,
        ]),
      );
      $("theory").value =
        "Teorico · " +
        it.calculate({ ...values, mask: $("variant").valueAsNumber });
    } catch (e) {
      $("theory").value = e.message;
    }
  };
  $("validate").onclick = () => {
    const result = it.validate($("cf").value);
    $("cfResult").value = result
      ? "Struttura, data e controllo coerenti · variante " +
        result.mask +
        " · secolo indeterminato"
      : "Formato, data o controllo errato";
  };
  $("checkVat").onclick = () =>
    ($("vatResult").value = it.vat($("vat").value)
      ? "Formato e cifra di controllo coerenti"
      : "Formato o cifra di controllo errati");
})();
