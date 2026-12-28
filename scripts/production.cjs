const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const inventory = require("./inventory.json");
const denied = require("./excluded.json").excluded;
const qa = process.argv.includes("--qa");
const out = qa ? ".release/final/site" : "dist";
const config = '  "buildCommand": "node scripts/production.cjs",\n  "outputDirectory": "dist",\n';
assert.equal(inventory.files.length,475);
let bytes=0;
const expected=new Set();
for(const {name,sha256} of inventory.files){
  assert(!path.isAbsolute(name) && !name.includes("..") && !(name in denied));
  let data=fs.readFileSync(name);
  if(name==="vercel.json"){
    assert(data.toString().includes(config));
    data=Buffer.from(data.toString().replace(config,""));
  }
  assert.equal(crypto.createHash("sha256").update(data).digest("hex"),sha256,name);
  if(!qa && name==="vercel.json")continue;
  const target=path.join(out,name);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,data);
  bytes+=data.length;
  expected.add(name);
}
for(const file of fs.readdirSync(out,{recursive:true})){
  const stat=fs.lstatSync(path.join(out,file));
  assert(stat.isDirectory() || (stat.isFile() && expected.has(file.replaceAll("\\","/"))),file);
}
if(qa)for(const key of ["inventory","excluded"])
  fs.copyFileSync("scripts/"+key+".json",".release/final/"+key+".json");
console.log(out,expected.size,bytes);
