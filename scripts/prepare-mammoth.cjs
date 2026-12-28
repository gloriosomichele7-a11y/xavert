// Usage: node scripts/prepare-mammoth.cjs <official mammoth@1.13.1 mammoth.browser.min.js>
const fs = require("node:fs");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const bytes = fs.readFileSync(process.argv[2]);
assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),
  "766d130ab1feed41391ca340ac880f04452688d435d696859b9e2f5c8bbbc10e");
let source = bytes.toString();
function replaceModules(first, next, body) {
  const marker = id => "]," + id + ":[function(require,module,exports){";
  const start = source.indexOf(marker(first));
  const end = source.indexOf(marker(next), start);
  assert.ok(start > 0 && end > start);
  source = source.slice(0,start) + (body ? marker(first)+body+"},{}" : "") + source.slice(end);
}
// Replace bundled parsers with the browser's XML parser. Do not resolve DTDs.
replaceModules(39,40,`
exports.Node=window.Node;
exports.parseFromString=function(text){
  if(/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error("Unsupported XML declaration.");
  const doc=new DOMParser().parseFromString(text,"application/xml");
  if(doc.getElementsByTagName("parsererror").length) throw Error("Invalid Word XML.");
  return doc;
};
`);
replaceModules(41,47,"");
replaceModules(53,54,"module.exports=window.JSZip;");
replaceModules(67,68,"module.exports=window._;");
assert.ok(!source.includes("3.7.1") && !source.includes("1.13.1"));
fs.writeFileSync("assets/js/vendor/mammoth.browser.min.js",
  "/*! Mammoth 1.13.1 BSD-2-Clause, modified by XAVERT. See scripts/prepare-mammoth.cjs */\n"+source);
