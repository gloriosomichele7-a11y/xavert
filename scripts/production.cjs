const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const inventory = require("./inventory.json");
const inspect = require("./inspect-release.cjs");
const qa = process.argv.includes("--qa");
const out = qa ? ".release/final/site" : "dist";

const actual = inspect(inventory.files.map(f => f.name));
assert.equal(actual.count, inventory.count);
assert.equal(actual.cache, inventory.cache);
for (const [i,file] of actual.files.entries())
  assert.deepEqual(file, inventory.files[i], file.name);
assert.equal(actual.bytes, inventory.bytes);

assert(!fs.existsSync(out) || (!fs.lstatSync(out).isSymbolicLink() && !fs.readdirSync(out).length),
  "Build requires an empty output directory: " + out);
const expected = new Set();
let bytes = 0;
for (const {name,sha256} of inventory.files) {
  if (!qa && name === "vercel.json") continue;
  const target = path.join(out,name);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(name,target,fs.constants.COPYFILE_EXCL);
  const data = fs.readFileSync(target);
  assert.equal(crypto.createHash("sha256").update(data).digest("hex"),sha256,name);
  bytes += data.length;
  expected.add(name);
}
for (const file of fs.readdirSync(out,{recursive:true})) {
  const stat = fs.lstatSync(path.join(out,file));
  assert(stat.isDirectory() || (stat.isFile() && expected.delete(file.replaceAll("\\","/"))),file);
}
assert.equal(expected.size,0);
if (qa) for (const key of ["inventory","excluded"])
  fs.copyFileSync("scripts/"+key+".json",".release/final/"+key+".json");
console.log(out,inventory.count - (qa ? 0 : 1),bytes,inventory.cache);
