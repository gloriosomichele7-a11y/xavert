const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const XLSX = require("../assets/js/vendor/xlsx.full.min.js");
require("../assets/js/csv-safe.js");
const { protect, serialize } = globalThis.XavertCSV;

test("CSV protects formula prefixes after controls, spaces and invisible characters", () => {
  for (const text of ["=1+1", "+SUM(A1)", "-2+3", "@a", "\t =1", "\r\n-1+2", "\ufeff\u200b+1+2", "\uff1d2", "\uff20abc", " +391234"]) {
    assert.equal(protect(text), "'" + text);
    assert.equal(protect(protect(text)), "'" + text);
  }
  for (const text of ["", "007", "-1", "+12.5", "-1,25", "-1e-4", "A=B", "a,b", "'=1"]) {
    assert.equal(protect(text), text);
  }
});

test("CSV round trip preserves escaping and cached results without mutating XLSX formulas", () => {
  const sheet = XLSX.utils.aoa_to_sheet([
    ["=header", "quoted", "numeric", "saved", "missing", "string result"],
    ["@value", 'a,"b";\nc', -2.5, 3, "", "+x"]
  ]);
  sheet.D2.f = "1+2";
  sheet.E2 = { t: "n", f: "A1" };
  sheet.F2.f = '"+" & "x"';
  const original = structuredClone(sheet);
  for (const FS of [",", ";"]) {
    const csv = serialize(XLSX, sheet, { FS });
    const parsed = XLSX.read(csv, { type: "string", FS, raw: true }).Sheets.Sheet1;
    assert.equal(parsed.A1.v, "'=header");
    assert.equal(parsed.A2.v, "'@value");
    assert.equal(parsed.B2.v, sheet.B2.v);
    assert.equal(parsed.C2.v, "-2.5");
    assert.equal(parsed.D2.v, "3");
    assert.equal(parsed.E2?.v ?? "", "");
    assert.equal(parsed.F2.v, "'+x");
    assert.deepEqual(sheet, original);
  }
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Data");
  const saved = XLSX.read(XLSX.write(book, { type: "buffer", bookType: "xlsx" }));
  assert.equal(saved.Sheets.Data.D2.f, "1+2");
});

test("Pinned local distributions match the recorded bytes and include licenses", () => {
  const root = "assets/js/vendor";
  const records = fs.readdirSync(root, {recursive:true}).filter(name=>name.endsWith("SOURCE.txt"));
  assert.equal(records.length, 21);
  for (const record of records) {
    const dir = require("node:path").dirname(record);
    const base = root+"/"+dir+"/";
    const [url, license, checksum] = fs.readFileSync(root+"/"+record,"utf8").split(/\r?\n/);
    const filename = dir.includes("transformers") ? "transformers.mjs" :
      dir.includes("esrgan") ? url.match(/src\/x(\d)\//)[1]+"x.min.js" : url.split("/").pop();
    const bytes = fs.readFileSync(base+filename);
    if (record === "xlsx-SOURCE.txt") assert.equal(url, "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js");
    else assert.match(url, /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//);
    assert.ok(license && fs.statSync(base+(record === "xlsx-SOURCE.txt" ? "LICENSE-xlsx.txt" : "LICENSE.txt")).size>300);
    assert.equal("SHA256 "+crypto.createHash("sha256").update(bytes).digest("hex"), checksum, dir);
  }
});
