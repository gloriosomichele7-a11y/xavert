const fs = require("node:fs");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const denied = new Set(Object.keys(require("./excluded.json").excluded).map(n => n.toLowerCase()));

function inspect(names) {
  const seen = new Set();
  const directories = new Map();
  let cache;
  const files = names.map(name => {
    const key = name.toLowerCase();
    assert(!seen.has(key) && !denied.has(key), name);
    seen.add(key);
    assert(/^(?:assets\/|(?:ai|work|categorie|tools)\/[^/]+\.html$|[^/]+\.(?:html|svg)$|robots\.txt$|site\.webmanifest$|sitemap\.xml$|sw\.js$|vercel\.json$)/.test(name), name);
    assert(!/(?:screenshots?|heic|heif|(?:^|\/)(?:tests?|docs?|scripts|fixtures|dev)(?:\/|\.)|\.(?:md|py|cjs|map|test\.js|spec\.js)$)/i.test(name), name);
    let dir = ".";
    for (const part of name.split("/")) {
      assert(/^[a-zA-Z0-9_@+-][a-zA-Z0-9_@+.~-]*$/.test(part) && !part.endsWith("."), name);
      if (!directories.has(dir)) directories.set(dir, new Set(fs.readdirSync(dir)));
      assert(directories.get(dir).has(part), name);
      dir += "/" + part;
      assert(!fs.lstatSync(dir).isSymbolicLink(), name);
    }
    const data = fs.readFileSync(name);
    if (name === "sw.js") cache = data.toString().match(/^const CACHE_NAME = "([^"]+)";/m)?.[1];
    if (name === "vercel.json") {
      const config = JSON.parse(data);
      assert.equal(config.buildCommand, "node scripts/production.cjs");
      assert.equal(config.outputDirectory, "dist");
    }
    return {name, bytes:data.length, sha256:crypto.createHash("sha256").update(data).digest("hex")};
  });
  assert(cache, "Missing PWA cache");
  for (const name of ["index.html","vercel.json","site.webmanifest","tools/international-tax-toolkit.html",
    "assets/css/tax.css", ...["tax-it","tax-places","tax-ui","tax-rules","tax-worker","anpr-data","vendor/xlsx.full.min"].map(n => "assets/js/"+n+".js")])
    assert(names.includes(name), name);
  return {count:files.length, bytes:files.reduce((sum,f) => sum + f.bytes,0), files, cache};
}
module.exports = inspect;
