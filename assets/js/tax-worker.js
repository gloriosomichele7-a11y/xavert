"use strict";
importScripts(
  "vendor/xlsx.full.min.js",
  "tax-it.js",
  "anpr-data.js",
  "tax-rules.js",
);
let rows, report;
const columns = [
  "Row",
  "Country",
  "Type",
  "ID",
  "Result",
  "Issues",
  "Compatibility",
  "Duplicate",
  "Omocodia",
  "Official assignment",
];
const keys = Object.keys(TaxRules.rules);
function run({ map, header, key }) {
  const seen = new Map(),
    families = new Map();
  report = [];
  for (let i = Number(header); i < rows.length; i++) {
    const get = (k) => String(rows[i][map[k]] ?? "").trim();
    const country = get("country").toUpperCase(),
      id = get("id");
    const requested = get("type").toUpperCase();
    let type =
      map.country < 0
        ? key
        : keys.find(
            (k) =>
              TaxRules.rules[k].country === k &&
              (k === country ||
                TaxRules.rules[k].name.toUpperCase() === country),
          );
    if (type === "IT" || type === "IVA") {
      if (/^(IVA|VAT|PARTITA IVA|PIVA)$/.test(requested)) type = "IVA";
      else if (/^(CF|CODICE FISCALE)$/.test(requested)) type = "IT";
      else if (requested) type = undefined;
      else if (
        type === "IT" &&
        /^(IT)?\d{11}$/i.test(id.replace(/[\s./-]/g, ""))
      )
        type = "IVA";
    }
    const rule = TaxRules.rules[type];
    const a = Object.fromEntries(Object.keys(map).map((k) => [k, get(k)]));
    const r = TaxRules.validate(type, id, a);
    const row = [
      String(i + 1),
      rule?.country || type || country,
      rule?.label || "Unknown",
      id,
      r.status,
      [...r.errors, r.note].filter(Boolean).join(", "),
      r.compatibility,
      "",
      r.variant ? "Variant" : "",
      "Not checked",
    ];
    report.push(row);
    if (rule && r.id) {
      const token =
        type +
        ":" +
        r.id.replace(
          rule.label.startsWith("VAT")
            ? new RegExp("^" + (rule.country || type))
            : /^$/,
          "",
        );
      if (seen.has(token)) row[7] = seen.get(token)[7] = "Duplicate";
      else seen.set(token, row);
    }
    if (r.base && !r.errors.length) {
      if (!families.has(r.base)) families.set(r.base, new Map());
      const group = families.get(r.base);
      if (!group.has(r.id)) group.set(r.id, []);
      group.get(r.id).push(row);
    }
    if (i % 250 === 0) postMessage({ progress: i, total: rows.length });
  }
  for (const group of families.values())
    if (group.size > 1)
      for (const list of group.values())
        for (const row of list) row[8] = "Related variants";
  postMessage({ columns, report });
}
onmessage = ({ data }) => {
  try {
    if (data.file) {
      const file = data.file;
      if (file.size > 20 * 1024 * 1024 || !/\.(xlsx|csv)$/i.test(file.name))
        throw Error();
      const bytes = new FileReaderSync().readAsArrayBuffer(file);
      const csv = /\.csv$/i.test(file.name);
      const book = XLSX.read(csv ? new TextDecoder().decode(bytes) : bytes, {
        type: csv ? "string" : "array",
        raw: true,
        dense: true,
        sheets: 0,
        cellHTML: false,
        cellFormula: false,
        sheetRows: 100002,
        dateNF: "yyyy-mm-dd",
      });
      const sheet = book.Sheets[book.SheetNames[0]],
        range = XLSX.utils.decode_range(sheet["!ref"]);
      const width = range.e.c + 1;
      if (
        sheet["!fullref"] &&
        XLSX.utils.decode_range(sheet["!fullref"]).e.r > 100000
      )
        throw Error();
      if (
        width > 128 ||
        range.e.r > 100000 ||
        width * (range.e.r + 1) > 2000000
      )
        throw Error();
      rows = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        range: 0,
        raw: false,
        defval: "",
        blankrows: true,
        dateNF: "yyyy-mm-dd",
      });
      if (!rows.length) throw Error();
      postMessage({ preview: rows.slice(0, 5), width, count: rows.length });
    } else if (data.map) run(data);
    else {
      const matrix = [columns, ...data.indices.map((i) => report[i])];
      let output;
      if (data.format === "csv") {
        const quote = (s) =>
          '"' +
          (/^[\s\p{Cf}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(s) ? "'" : "") +
          s.replaceAll('"', '""') +
          '"';
        output =
          "\ufeff" + matrix.map((row) => row.map(quote).join(",")).join("\r\n");
      } else {
        const book = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(
          book,
          XLSX.utils.aoa_to_sheet(matrix),
          "Validation",
        );
        output = XLSX.write(book, { type: "array", bookType: "xlsx" });
      }
      postMessage({ output, format: data.format });
    }
  } catch {
    postMessage({
      error:
        "Unable to process this file. Check its format, size and column count.",
    });
  }
};
