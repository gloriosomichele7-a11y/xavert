const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  vm = require("node:vm");
const TaxModules = require("../assets/js/tax-it.js");
const context = vm.createContext({
  TaxModules,
  importScripts() {},
  onmessage: null,
});
function load(name) {
  vm.runInContext(
    fs.readFileSync("assets/js/" + name + ".js", "utf8"),
    context,
  );
}
load("anpr-data");
load("tax-rules");
load("tax-worker");
const { validate, rules } = vm.runInContext("TaxRules", context);
const person = {
  surname: "Rossi",
  name: "Mario",
  birth: "1980-01-01",
  sex: "M",
  place: "H501",
};
test("Italian century, partial comparisons, archive and omocodia", () => {
  const id = rules.IT.calculate(person);
  assert.equal(id, "RSSMRA80A01H501U");
  assert.throws(() => rules.IT.calculate({ ...person, place: "Z999" }));
  for (let mask = 0; mask < 128; mask++) {
    const r = validate(
      "IT",
      TaxModules.IT.calculate({ ...person, mask }),
      person,
    );
    assert.equal(r.status, "Formal pass");
    assert.equal(r.diff.length, 0);
    assert.equal(r.base, id.slice(0, 15));
    assert.match(r.details.Year, /unknown/);
  }
  assert.equal(
    validate("IT", id, { sex: "F", place: "F205", name: "Anna" }).diff.length,
    3,
  );
  assert.equal(validate("IT", id, { birth: "1880-01-01" }).diff.length, 0);
  assert.match(
    validate("IT", id, { birth: "1880-01-01" }).compatibility,
    /Partial/,
  );
});
test("Checksum failures and format checks remain distinct", () => {
  for (const [key, id] of Object.entries({
    PL: "44051401458",
    ES: "12345678Z",
    BR: "529.982.247-25",
    IVA: "IT00743110157",
  })) {
    assert.equal(validate(key, id).status, "Formal pass", key);
    assert.equal(
      validate(key, id.slice(0, -1) + (key === "ES" ? "A" : "0")).status,
      "Failed",
    );
  }
  assert.equal(validate("PL", "44051401458").details.Birth, "1944-05-14");
  for (const [key, id] of Object.entries({
    FR: "FRXX123456789",
    DE: "DE123456789",
    PT: "123456789",
    GB: "0123456789",
    US: "12-3456789",
    IN: "ABCPD1234Z",
    CH: "CHE-123.456.789 TVA",
    NL: "NL123456789B01",
  })) {
    assert.equal(validate(key, id).status, "Format only", key);
    assert.equal(validate(key, id + "0").status, "Failed");
  }
  assert.equal(validate("FR", "FROI123456789").status, "Failed");
});
test("Mixed batch distinguishes duplicates from related variants and escapes CSV", () => {
  const variant = TaxModules.IT.calculate({ ...person, mask: 1 });
  let data;
  context.postMessage = (m) => (data = m);
  context.sample = [
    ["IT", rules.IT.calculate(person)],
    ["IT", variant],
    ["IT", variant],
    ["ES", "=1+1"],
    ["XX", "@unsafe"],
    ...Array(9995).fill(["PL", "44051401458"]),
  ];
  vm.runInContext("rows=sample", context);
  context.onmessage({ data: { map: { id: 1, country: 0 }, header: false } });
  assert.equal(data.report.length, 10000);
  assert.equal(data.report[0][7], "");
  assert.equal(data.report[0][8], "Related variants");
  assert.equal(data.report[1][7], "Duplicate");
  assert.equal(data.report[4][4], "Failed");
  context.onmessage({ data: { indices: [3, 4], format: "csv" } });
  assert.match(data.output, /"'=1\+1"/);
  assert.match(data.output, /"'@unsafe"/);
});

test("Each tax country has a licensed offline flag and a single directory entry links to the picker", () => {
  const shell = fs.readFileSync("sw.js", "utf8");
  const home = fs.readFileSync("index.html", "utf8");
  assert.equal(home.split('href="tools/international-tax-toolkit.html"').length, 2);
  for (const country of new Set(Object.values(rules).map(r => r.country))) {
    const path = "assets/flags/" + country.toLowerCase() + ".svg";
    assert.ok(shell.includes('"/' + path + '"'));
    const svg = fs.readFileSync(path, "utf8");
    assert.match(svg, /MIT License/);
    assert.doesNotMatch(svg, /<script|href="(?!#)/i);
  }
});

test("Country lookup shares localized names and exact ISO matches with batch imports", () => {
  const resolve = vm.runInContext("TaxRules.countriesFor", context);
  for (const [q,k] of [["Italia","IT"],["España","ES"],["Deutschland","DE"],["Suisse","CH"],["Brasil","BR"],["États-Unis","US"],["Polska","PL"],["in","IN"],["UK","GB"]])
    assert.deepEqual([...resolve(q,true)], [k], q);
  assert.equal(resolve("United",true).length,2);
  assert.equal(resolve("United").length,0);
});
