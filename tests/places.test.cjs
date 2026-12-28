const test = require("node:test");
const assert = require("node:assert/strict");
require("../assets/js/anpr-data.js");
const index = require("../assets/js/tax-places.js")(globalThis.anprData);
const codes = (name, date, province = "") => index.search(name, province, date)
  .filter(r => r.exact && r.valid).map(r => r.code).sort();

test("ANPR current and discontinued names, inclusive dates", () => {
  assert.deepEqual(codes("Roma", "2000-02-29"), ["H501"]);
  assert.deepEqual(codes("Corigliano Calabro", "2018-03-30"), ["D005"]);
  assert.deepEqual(codes("Corigliano Calabro", "2018-03-31"), []);
  assert.deepEqual(codes("Abano", "1924-11-13"), ["A001"]);
  assert.deepEqual(codes("Abano Terme", "1924-11-14"), ["A001"]);
  assert.deepEqual(codes("Arizzano", "1900-01-01"), []);
  assert.deepEqual(codes("Roma", ""), []);
});

test("homonyms depend on date and province", () => {
  assert.deepEqual(codes("Castro", "1980-01-01"), ["C337", "M261"]);
  assert.deepEqual(codes("Castro", "1980-01-01", "LE"), ["M261"]);
  assert.deepEqual(codes("Castro", "1970-01-01"), ["C337"]);
});

test("foreign birth codes, punctuation and omocodia", () => {
  const { IT } = require("../assets/js/tax-it.js");
  const birth = "1980-03-21";
  assert.deepEqual(codes("Stati Uniti d’America", birth, "EE"), ["Z404"]);
  assert.deepEqual(codes("Francia", "1899-12-31"), []);
  const [place] = codes("Francia", birth);
  assert.equal(place, "Z110");
  const cf = IT.calculate({surname:"Test", name:"Prova", sex:"M", birth, place, mask:7});
  assert.equal(cf.slice(11,15), "ZMML");
  assert.deepEqual(IT.validate(cf), {mask:7});
});
