const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const catalog = require("../scripts/catalog.json");
const read = file => fs.readFileSync(file, "utf8");
const generalLabels = value => value.replaceAll("International Tax ID Toolkit", "Tax IDs");
const legacy = /\b(?:Cleaner|Toolkit|Workspace|Compose PDF|ZIP Manager|Case Converter|Change text case|Unchecked|Savings)\b/i;

test("English labels, metadata and controls use the glossary", () => {
  const issues = [];
  function check(file, value) {
    if (legacy.test(generalLabels(value))) issues.push(file + " " + value.trim().slice(0,120));
  }
  for (const [slug, item] of Object.entries(catalog)) {
    check(slug, item.title);
    check(slug, item.summary || item.en);
  }
  for (const dir of [".","tools","categorie","ai","work"]) {
    for (const name of fs.readdirSync(dir).filter(n => n.endsWith(".html"))) {
      const file = dir + "/" + name;
      const html = read(file).replace(/<!--[\s\S]*?-->|<(script|style|code|pre)\b[^>]*>[\s\S]*?<\/\1>/gi,"");
      for (const [,value] of html.matchAll(/\s(?:title|aria-label|alt|placeholder|content)="([^"]*)"/gi)) {
        if (!value.startsWith("https:")) check(file,value);
      }
      for (const value of html.split(/<[^>]*>/)) check(file,value);
    }
  }
  assert.deepEqual(issues, []);
});

test("Storage name, route, search alias and dynamic messages", () => {
  const item = catalog["storage-cleaner"];
  assert.equal(item.title, "Free up storage space");
  assert.equal(item.previous, "Storage Cleaner");
  const page = read("tools/storage-cleaner.html");
  assert.match(page, /<h1[^>]*>Free up storage space<\/h1>/);
  assert.match(page, /rel="canonical"\s+href="https:\/\/xavert.com\/tools\/storage-cleaner.html"/);
  for (const file of fs.readdirSync("assets/js").filter(n => n.endsWith(".js"))) {
    const js = read("assets/js/" + file);
    assert.doesNotMatch(generalLabels(js), /["'`][^"'\n`]{0,150}\b(?:Storage Cleaner|ZIP Manager|PDF Workspace|Compose PDF|[A-Z]\w+ Toolkit|Unchecked|Savings)\b(?![-\w])[^"'\n`]*["'`]/, file);
  }
});
