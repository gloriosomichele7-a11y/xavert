"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const { rules, validate } = TaxRules,
    keys = Object.keys(rules),
    index = createPlaceIndex(anprData);
  const find = $("find"), choices = $("choices"), flag = $("flag"),
    kind = $("kind"),
    fields = $("fields"),
    message = $("message"),
    result = $("result"),
    form = fields.closest("form");
  const actions = {
    calculate: ["Calculate", "M5 2h14v20H5z M8 6h8 M8 11h1m6 0h1m-8 5h1m6 0h1"],
    decode: ["Decode", "M10 3a7 7 0 1 0 .1 0M15 15l6 6M7 10h6"],
    validate: ["Check", "M12 2l9 4v5q-1 7-9 11-8-4-9-11V6z M8 12l3 3 5-6"],
    batch: ["Check a list of tax IDs", "M3 4h18v16H3z M3 9h18M3 14h18M9 4v16"],
  };
  const labels = {
    id: "Tax ID",
    country: "Country",
    type: "Italian type (CF or VAT)",
    surname: "Last name",
    name: "First name",
    birth: "Date of birth",
    sex: "Sex",
    place: "Belfiore code",
  };
  const params = new URLSearchParams(location.search);
  let op = params.get("tool") || "validate",
    worker,
    busy = false;
  function el(parent, tag, text = "", className = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    parent.append(node);
    return node;
  }
  function button(parent, text, fn, primary = false) {
    const b = el(parent, "button", text, primary ? "primary" : "");
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function control(parent, label, type = "text") {
    const wrap = el(parent, "label", label),
      node = el(wrap, type === "select" ? "select" : "input");
    if (type !== "select") node.type = type;
    node.autocomplete = "off";
    if (type !== "select") node.translate = false;
    return node;
  }
  function option(parent, value, text) {
    const item = new Option(text, value);
    if (typeof value === 'number' && value >= 0) item.translate = false;
    parent.add(item);
  }
  function setBusy(value) {
    busy = value;
    for (const node of [kind, find, country]) node.disabled = value;
  }
  function stop() {
    if (worker) worker.onmessage = worker.onerror = null;
    worker?.terminate();
    worker = null;
    setBusy(false);
    message.dataset.state = "info";
    message.textContent = "";
    result.replaceChildren();
  }
  const countries = keys.filter(k => rules[k].country === k)
    .sort((a,b) => rules[a].name.localeCompare(rules[b].name));
  const country = $("country"), menu = $("country-menu");
  let selected = "", active = -1;
  function close() {
    menu.hidden = true;
    country.setAttribute("aria-expanded", "false");
    find.setAttribute("aria-expanded", "false");
    find.removeAttribute("aria-activedescendant");
    find.value = "";
    flag.hidden = !selected;
  }
  function choose(key) {
    selected = rules[key].country;
    $("country-name").textContent = rules[selected].name;
    flag.src = "/assets/flags/" + selected.toLowerCase() + ".svg";
    close();
    if (document.activeElement === find) country.focus({preventScroll:true});
    kind.replaceChildren();
    for (const k of keys)
      if (rules[k].country === selected) option(kind, k, rules[k].label);
    kind.value = key;
    render();
  }
  function open(q = "") {
    choices.replaceChildren();
    active = -1;
    find.removeAttribute("aria-activedescendant");
    const matches = TaxRules.countriesFor(q, true);
    for (const k of countries) {
      if (!matches.includes(k)) continue;
      const item = el(choices, "div", rules[k].name);
      item.id = "choice-" + k;
      item.setAttribute("role", "option");
      const img = document.createElement("img");
      img.alt = "";
      img.src = "/assets/flags/" + k.toLowerCase() + ".svg";
      item.prepend(img);
      item.onmousedown = e => e.preventDefault();
      item.onclick = () => choose(k);
    }
    if (!choices.children.length) el(choices, "p", "No matching country");
    menu.hidden = false;
    country.setAttribute("aria-expanded", "true");
    find.setAttribute("aria-expanded", "true");
  }
  find.oninput = () => open(find.value.trim().toLowerCase());
  country.onclick = () => {
    if (!menu.hidden) return close();
    open();
    find.focus();
  };
  country.closest(".picker").addEventListener("focusout", e => {
    if (!e.currentTarget.contains(e.relatedTarget)) close();
  });
  document.addEventListener("pointerdown", e => {
    if (!menu.hidden && !e.target.closest(".picker")) close();
  });
  find.onkeydown = e => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      country.focus();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
    e.preventDefault();

    const items = choices.querySelectorAll('[role="option"]');
    if (!items.length) return;
    if (e.key === "Enter") {
      if (active >= 0 || items.length === 1) items[Math.max(active, 0)].click();
      return;
    }
    active = active < 0 && e.key === "ArrowUp" ? items.length - 1 : (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items.forEach((item,i) => item.setAttribute("aria-selected", String(i === active)));
    find.setAttribute("aria-activedescendant", items[active].id);
    items[active].scrollIntoView({block:"nearest"});
  };
  kind.onchange = () => render();
  $("clear").onclick = () => render();
  form.onsubmit = (e) => e.preventDefault();
  addEventListener("pagehide", () => {
    stop();
    fields.replaceChildren();
    close();
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) render();
  });
  addEventListener("beforeunload", (e) => {
    if (busy) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  function render() {
    stop();
    fields.replaceChildren();
    kind.parentElement.hidden = kind.length < 2;
    for (const node of [$("clear"), $("ops"), $("advanced"), fields.closest("section"), $("sources").closest("aside")])
      node.hidden = !selected;
    if (!selected) return;
    const key = kind.value,
      r = rules[key],
      available = r.operations;
    if (!available.includes(op)) op = "validate";
    if (location.protocol.startsWith("http"))
      history.replaceState(null, "", "?tool=" + op + "&country=" + key);
    $("ops").replaceChildren();
    $("advanced-ops").replaceChildren();
    $("advanced").open = op === "batch";
    for (const a of available) {
      const link = el($(a === "batch" ? "advanced-ops" : "ops"), "a");
      link.href = "?tool=" + a + "&country=" + key;
      link.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
        actions[a][1] +
        '"/></svg>';
      el(link, "span", actions[a][0]);
      if (a === op) link.setAttribute("aria-current", "page");
    }
    const title = actions[op][0] + " · " + r.name + " · " + r.label;
    document.title = "Tax ID · " + title + " | XAVERT";
    document.querySelector('meta[name="description"]').content =
      title + ". " + r.method;

    $("scope").hidden = op === "calculate";
    $("scope").textContent = op === "decode"
        ? "Read the birth details encoded in the ID."
        : r.check ? "Checks format and checksum, not official registration."
          : "Checks format only, not official registration.";
    const sources = $("sources");
    sources.replaceChildren();
    el(
      sources,
      "p",
      "Rules v" +
        r.version +
        " · Reviewed " +
        r.reviewed,
    );
    el(
      sources,
      "p",
      r.method + " Spaces, dots, slashes and hyphens are ignored.",
    );
    for (const [text, href] of Object.entries(r.sources)) {
      const link = el(sources, "a", text);
      link.href = href;
      link.rel = "noopener noreferrer";
      link.target = "_blank";
      el(sources, "br");
    }
    if (key === "IT") el(sources, "p", "ANPR records cover municipalities (2023) and foreign states (2019). Historical coverage may be incomplete.");
    if (op === "batch") {
      $("scope").textContent =
        "Each row uses the rules for its identifier. Format only means the checksum was not tested. Official assignment is never checked.";
      batch(key);
    } else single(key, r);
  }
  function single(key, r) {
    const inputs = {},
      calc = op === "calculate";
    if (!calc) {
      inputs.id = control(fields, labels.id);
      inputs.id.dir = "ltr";
      inputs.id.maxLength = 64;
    }
    if (r.fields && op !== "decode") {
      const group = calc ? fields : el(fields, "details");
      if (!calc) el(group, "summary", "Compare personal details (optional)");
      const line = el(group, "div", "", "line");
      for (const k of r.fields) {
        if (k === "place") {
          const query = control(line, "Place of birth", "search");
          const list = control(group, "Birthplace and period", "select");
          const details = el(group, "details");
          el(details, "summary", "Advanced details");
          const code = inputs.place = el(details, "output");
          code.translate = false;
          const hint = el(group, "p");
          hint.setAttribute("role", "status");
          const search = () => {
            code.value = "";
            details.hidden = list.parentElement.hidden = true;
            list.replaceChildren();
            const date = inputs.birth.value;
            const matches = index.search(query.value, "", date).filter(p => p.valid);
            hint.textContent = "";
            if (!query.value.trim()) return;
            if (!date) {
              hint.textContent = "Enter the date of birth first.";
              return;
            }
            const exact = matches.filter(p => p.exact);
            if (exact.length === 1) {
              code.value = exact[0].code;
              details.hidden = false;
              return;
            }
            if (!matches.length) {
              hint.textContent = "No record for this date. Check the historical name and spelling.";
              return;
            }
            if (matches.length > 80) hint.textContent = "Type more letters to narrow the results.";
            list.parentElement.hidden = false;
            option(list, "", "Choose a birthplace");
            for (const p of matches.slice(0, 80))
              option(list, p.code, p.name + " (" + (p.province === "EE" ? "abroad" : p.province) +
                ") · " + p.start + " – " + (p.end === "9999-12-31" ? "present" : p.end));
            for (const item of list.options) if (item.value) item.translate = false;
          };
          query.oninput = inputs.birth.oninput = search;
          list.onchange = () => {
            code.value = list.value;
            details.hidden = !list.value;
            hint.textContent = "";
          };
          details.insertBefore(document.createTextNode("Belfiore code "), code);
          query.id = "birthplace";
          search();
          continue;
        }
        const input = (inputs[k] = control(
          line,
          labels[k],
          k === "sex" ? "select" : k === "birth" ? "date" : "text",
        ));
        if (k === "name") input.placeholder = "Include all first names";
        if (k === "sex") {
          option(input, "", "Select");
          option(input, "M", "Male");
          option(input, "F", "Female");
        }
      }
    }
    fields.oninput = () => {
      message.dataset.state = "info";
      message.textContent = "";
      result.replaceChildren();
    };
    const line = el(fields, "div", "", "line");
    button(
      line,
      actions[op][0],
      () => {
        stop();
        const data = Object.fromEntries(
          Object.entries(inputs).map(([k, v]) => [k, v.value.trim()]),
        );
        try {
          if (inputs.place && !data.place && (calc || $("birthplace").value.trim())) {
            message.dataset.state = "error";
            message.textContent = "Enter the birth date and select a matching birthplace.";
            return;
          }
          let output, decoded;
          if (calc) {
            output = r.calculate(data);
            message.textContent =
              "Calculated code only. The assigned code may differ due to omocodia.";
          } else {
            const v = decoded = validate(key, data.id, data);
            message.dataset.state = checkState(v.status, v.note);
            message.textContent = [v.status, ...v.errors, v.note]
              .filter(Boolean)
              .join(" · ");
            if (v.errors.length) return;
            output = v.id;
          }
          el(result, "strong", output).translate = false;
          if (op === "decode") {
            for (const [label, value] of Object.entries(decoded.details || {})) {
              const line = el(result, "div");
              el(line, "span", label);
              el(line, "span", " · ").translate = false;
              const field = el(line, "span", value);
              if (label === "Place" || label === "Sex") field.translate = false;
              output += "\n" + label + " · " + value;
            }
          } else if (decoded && decoded.compatibility !== "Not checked") {
            const comparison = "Compatibility · " + decoded.compatibility;
            el(result, "div", comparison).dataset.state = comparisonState(decoded.compatibility);
            output += "\n" + comparison;
          }
          button(el(result, "div"), "Copy", async (e) => {
            const b = e.currentTarget;
            try {
              await navigator.clipboard.writeText(output);
              b.textContent = "Copied";
            } catch {
              b.textContent = "Select the result to copy";
            }
          });
        } catch (e) {
          message.dataset.state = "error";
          message.textContent = e.message;
        }
      },
      true,
    );
  }
  function checkState(status, note) {
    if (status === "Failed") return "error";
    if (status === "Format only" || note) return "partial";
    return status === "Formal pass" ? "pass" : "info";
  }
  function comparisonState(value) {
    if (value.startsWith("Mismatch")) return "error";
    return value.startsWith("Partial") ? "partial" : "info";
  }
  function table(parent, head, rows, preview = false) {
    const t = el(el(parent, "div", "", "scroll"), "table");
    for (const [i, row] of [head, ...rows].entries()) {
      const tr = el(t, "tr");
      row.forEach((value, j) => {
        const cell = el(tr, i ? "td" : "th", value);
        if (i && !preview && j === 4) cell.dataset.state = checkState(value, row[5]);
        if (i && !preview && j === 6) cell.dataset.state = comparisonState(value);
        if (i && (preview || j === 1 || j === 3)) cell.translate = false;
      });
    }
  }
  const aliases = {
    id: /^(id|taxid|taxnumber|identifier|tin|cf|codicefiscale|piva|partitaiva|vat(number)?|nif|dni|nie|cpf|pesel|ein|pan|utr)$/,
    country: /^(country(code)?|iso|paese|nazione)$/,
    type: /^(type|tipo|idtype)$/,
    name: /^(name|firstname|givennames?|nome)$/,
    surname: /^(surname|familyname|lastname|cognome)$/,
    birth: /^(birth(date)?|dateofbirth|dob|datanascita|datadinascita)$/,
    sex: /^(sex|gender|sesso)$/,
    place: /^(place(code)?|belfiore(code)?|codicecatastale)$/,
  };
  function batch(key) {
    fields.oninput = null;
    el(
      fields,
      "p",
      "First sheet · up to 20 MB and 128 columns. Use text IDs, two-letter country codes, YYYY-MM-DD dates, M/F and Belfiore codes. For Italy, set Type to CF or VAT. Without Type, 11 digits are checked as VAT. Other countries use the identifier listed in the selector.",
    );
    const file = control(fields, "Excel or CSV", "file");
    file.accept = ".xlsx,.csv";
    const panel = el(fields, "div");
    function cancel() {
      stop();
      panel.replaceChildren();
      file.value = "";
      file.disabled = false;
      message.dataset.state = "info";
      message.textContent = "Cancelled";
    }
    function working(text) {
      setBusy(true);
      file.disabled = true;
      message.dataset.state = "info";
      message.textContent = text;
      result.replaceChildren();
      button(result, "Cancel", cancel);
    }
    file.onchange = () => {
      const f = file.files[0];
      if (!f) return;
      stop();
      panel.replaceChildren();
      working("Reading file…");
      worker = new Worker("/assets/js/tax-worker.js");
      worker.onerror = (e) => {
        e.preventDefault();
        cancel();
        message.dataset.state = "error";
        message.textContent = "Could not read the file.";
      };
      worker.onmessage = ({ data }) => {
        if (data.progress !== undefined) {
          const p = result.querySelector("progress");
          p.max = data.total;
          p.value = data.progress;
          message.dataset.state = "info";
          message.textContent = data.progress + " / " + data.total;
          return;
        }
        setBusy(false);
        file.disabled = false;
        result.replaceChildren();
        if (data.error) {
          cancel();
          message.dataset.state = "error";
          message.textContent = data.error;
          return;
        }
        if (data.preview) mapping(data);
        if (data.report) show(data);
        if (data.output) {
          const link = el(result, "a", "Download report");
          link.href = URL.createObjectURL(new Blob([data.output]));
          link.download = "tax-report." + data.format;
          link.click();
          const url = link.href;
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          link.remove();
          message.dataset.state = "info";
          message.textContent = "Report exported.";
          panel
            .querySelectorAll("button,select")
            .forEach((n) => (n.disabled = false));
        }
      };
      worker.postMessage({ file: f });
    };
    function mapping({ preview, width, count }) {
      message.dataset.state = "info";
      message.textContent = count + " rows · Preview";
      const nums = Array.from({ length: width }, (_, i) => "Column " + (i + 1));
      table(panel, nums, preview, true);
      const first = preview[0].map((x) =>
        String(x)
          .toLowerCase()
          .replace(/[^a-z]/g, ""),
      );
      const header = control(panel, "First row contains headers", "checkbox");
      header.checked = first.some((x) =>
        Object.values(aliases).some((re) => re.test(x)),
      );
      const line = el(panel, "div", "", "line"),
        selects = {};
      for (const [k, re] of Object.entries(aliases)) {
        const s = (selects[k] = control(line, labels[k], "select"));
        option(s, -1, k === "country" ? "Use selected identifier" : "Skip");
        nums.forEach((n, i) =>
          option(s, i, n + " · " + String(preview[0][i] ?? "").slice(0, 48)),
        );
        const matches = first.flatMap((x, i) => (re.test(x) ? [i] : []));
        const found = matches.length > 1 ? -1 : (matches[0] ?? -1);
        s.value = !header.checked && k === "id" ? 0 : found;
      }
      button(
        panel,
        "Validate rows",
        () => {
          const map = Object.fromEntries(
            Object.entries(selects).map(([k, s]) => [k, +s.value]),
          );
          const used = Object.values(map).filter((n) => n >= 0);
          if (
            map.id < 0 ||
            used.length !== new Set(used).size ||
            count <= Number(header.checked)
          ) {
            message.dataset.state = "error";
            message.textContent =
              "Choose distinct columns and at least one data row.";
            return;
          }
          worker.postMessage({ key, map, header: header.checked });
          panel.replaceChildren();
          working("Validating…");
          el(result, "progress");
        },
        true,
      );
    }
    function show({ report, columns }) {
      const line = el(panel, "div", "", "line"),
        filter = control(line, "Result", "select"),
        region = control(line, "Country", "select");
      for (const x of [
        "All",
        "Failed",
        "Formal pass",
        "Format only",
        "Mismatch",
        "Duplicate",
        "Omocodia",
      ])
        option(filter, x, x);
      option(region, "", "All countries");
      for (const x of new Set(report.map((row) => row[1])))
        if (x) option(region, x, x);
      const view = el(panel, "div");
      let indices = [],
        offset = 0;
      function page() {
        view.replaceChildren();
        message.dataset.state = "info";
        message.textContent =
          indices.length +
          " of " +
          report.length +
          " rows · " +
          (indices.length ? offset + 1 : 0) +
          "–" +
          Math.min(offset + 100, indices.length);
        table(
          view,
          columns,
          indices.slice(offset, offset + 100).map((i) => report[i]),
        );
        if (offset)
          button(view, "Previous", () => {
            offset -= 100;
            page();
          });
        if (offset + 100 < indices.length)
          button(view, "Next", () => {
            offset += 100;
            page();
          });
      }
      function refresh() {
        offset = 0;
        indices = [];
        report.forEach((row, i) => {
          const f = filter.value;
          if (
            (!region.value || region.value === row[1]) &&
            (f === "All" ||
              f === row[4] ||
              (f === "Mismatch" && row[6].startsWith(f)) ||
              (f === "Duplicate" && row[7]) ||
              (f === "Omocodia" && row[8]))
          )
            indices.push(i);
        });
        page();
      }
      filter.onchange = region.onchange = refresh;
      refresh();
      for (const format of ["xlsx", "csv"])
        button(panel, "Export filtered " + format.toUpperCase(), () => {
          panel
            .querySelectorAll("button,select")
            .forEach((n) => (n.disabled = true));
          working("Exporting…");
          worker.postMessage({ format, indices });
        });
    }
  }
  const initial = params.get("country");
  if (keys.includes(initial)) choose(initial);
  else if (params.has("tool")) choose("IT");
  else render();
})();
