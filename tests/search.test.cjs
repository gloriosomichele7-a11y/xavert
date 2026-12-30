const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const cards = require("../scripts/catalog.json");
const read = name => fs.readFileSync("assets/js/" + name + ".js", "utf8");
const source = read("index");

function fixture() {
  let destination;
  const element = () => ({
    setAttribute() {}, removeAttribute() {}, append() {},
    addEventListener(type, handler) { this[type] = handler; }
  });
  const links = Object.entries(cards).map(([slug, card]) => ({
    dataset: {...card, terms:card.en},
    getAttribute: () => "tools/" + slug + ".html",
    querySelector: tag => ({textContent: tag === "h3" ? card.title : card.summary || card.en})
  }));
  const directory = {querySelectorAll: () => links, querySelector: () => null};
  const toolSearch = element();
  const searchResults = {...element(), set innerHTML(_) { this.items = []; },
    appendChild(item) { this.items.push(item.href); }};
  const document = {...element(), createElement: element, querySelectorAll: () => [directory],
    getElementById: id => ({directory, toolSearch, searchResults})[id]};
  const location = {pathname: "/", assign(url) { destination = url; }};
  const window = {location};
  const context = vm.createContext({window, document, location, URLSearchParams});
  vm.runInContext(fs.readFileSync("portable/shell.js", "utf8"), context);
  vm.runInContext(read("toolkit-navigation"), context);
  vm.runInContext(source, context);
  function search(query) {
    destination = undefined;
    toolSearch.value = query;
    toolSearch.input();
    assert.equal(destination, undefined);
    toolSearch.keydown({key: "Enter", preventDefault() {}});
    return {destination, results: searchResults.items};
  }
  return {search, operations: window.xavertOperations};
}

test("legacy Work and AI tools remain in categories and direct search", () => {
  const {search} = fixture();
  for (const hub of ["work", "ai"]) {
    const html = fs.readFileSync(hub + "/index.html", "utf8");
    const links = [...html.matchAll(/href="\.\.\/tools\/([\w-]+)\.html(?:\?tool=([\w-]+))?"/g)];
    assert.ok(links.length, hub);
    for (const [, slug, operation] of links) {
      const card = cards[slug];
      const href = "tools/" + slug + ".html";
      const category = fs.readFileSync("categorie/" + card.groups[0] + ".html", "utf8");
      assert.ok(category.includes('href="/' + href + '"'), slug);
      assert.equal(search(card.title).destination, href, slug);
      if (operation === "sign") assert.equal(search("Sign a PDF").destination, href + "?tool=sign");
    }
  }
});

test("every operation opens by qualified title and every alias has a live route", () => {
  const {search, operations} = fixture();
  const routes = new Map();
  const names = new Map();
  function add(name, href) {
    const key = name.toLowerCase();
    if (!names.has(key)) names.set(key, new Set());
    names.get(key).add(href);
  }
  for (const [slug, card] of Object.entries(cards)) {
    add(card.title, "tools/"+slug+".html");
    if (card.previous) add(card.previous, "tools/"+slug+".html");
    if (card.it) add(card.it, "tools/"+slug+".html");
  }
  for (const op of operations) {
    const id = op.slug + "/" + op.key;
    const canonical = Object.keys(cards).find(slug => cards[slug].operation === id);
    const href = canonical ? "tools/" + canonical + ".html" : op.href;
    routes.set(id, href);
    add(op.title, href);
    const query = cards[op.slug].title + " " + op.title;
    assert.equal(search(query).destination, href, query);
    if (cards[op.slug].previous) {
      const oldQuery = cards[op.slug].previous + " " + op.title;
      assert.equal(search(oldQuery).destination, href, oldQuery);
    }
  }
  const directory = JSON.parse(source.split("const directoryAliases = ")[1].split(";")[0]);
  assert.deepEqual(Object.keys(directory).sort(), Object.keys(cards).sort());
  for (const [slug, aliases] of Object.entries(directory))
    for (const name of aliases) add(name, "tools/"+slug+".html");
  for (const table of ["operationAliases", "synonyms"]) {
    const raw = source.split("const " + table + " = ")[1].split(";")[0];
    const entries = Object.entries(JSON.parse(raw));
    assert.equal(entries.length, raw.match(/^\s*"[^"]+":/gm).length, table);
    for (const [id, values] of entries) {
      assert.ok(routes.has(id), id);
      for (const name of table === "synonyms" ? values : values.slice(0,2)) add(name, routes.get(id));
    }
  }
  for (const [query, urls] of names) {
    const {destination, results} = search(query);
    assert.deepEqual(new Set(results), urls, query);
    assert.equal(destination, urls.size === 1 ? [...urls][0] : undefined, query);
  }
});

test("direction, legacy names, weak matches and ambiguous queries", () => {
  const {search} = fixture();
  for (const query of ["JPG to PDF","JPEG to PDF","PNG to PDF","convert jpg to pdf","converti jpeg in pdf"])
    assert.equal(search(query).destination, "tools/pdf-toolkit.html?tool=images", query);
  for (const query of ["PDF to JPEG","PDF to JPG","convert PDF to JPEG"])
    assert.equal(search(query).destination, "tools/pdf-to-jpg.html", query);
  assert.equal(search("Compare PDF files").destination, "tools/pdf-toolkit.html?tool=compare");
  assert.equal(search("pdf merge").destination, "tools/merge-pdf.html");
  for (const query of ["Free up storage space","Storage Cleaner","duplicate files","similar photos","large videos","foto duplicate","libera spazio"])
    assert.equal(search(query).destination, "tools/storage-cleaner.html");
  for (const query of ["pdf","image","convert","compare","jpg","rotate pages","watermark","add a watermark","unzi","csv json","toString"])
    assert.equal(search(query).destination, undefined, query);
});

test("Natural tasks, Unicode and ambiguous requests", () => {
  const {search} = fixture();
  for (const q of ["Comment fusionner des PDF ?", "ＰＤＦ zusammenfügen", "połącz PDF", "合并PDF", "How can I merge PDF files?"])
    assert.equal(search(q).destination, "tools/merge-pdf.html", q);
  for (const q of ["número fiscal", "nume\u0301ro fiscal", "رقم التعريف الضريبي", "Steueridentifikationsnummer", "check tax id", "validate tax ID", "verifica codice fiscale italiano"])
    assert.deepEqual(search(q).results, ["tools/international-tax-toolkit.html"], q);
  assert.equal(search("please convert").destination, undefined);
});

test("Multilingual tasks preserve direction and require a unique intent", () => {
  const {search} = fixture();
  for (const [slug, queries] of Object.entries({
    "international-tax-toolkit": ["Calcolo codice fiscale", "Steuer-ID"],
    "merge-pdf": ["Combinar PDF", "Juntar PDF"],
    "compress-pdf": ["Comprimir PDF", "PDF komprimieren", "Compresser un PDF"],
    "pdf-to-jpg": ["Convertir PDF a JPG", "PDF → JPG"],
    "resize-image": ["Redimensionar imagen"],
    "excel-to-csv": ["Convertir Excel en CSV"],
    "csv-to-excel": ["Converter CSV para Excel"]
  })) for (const query of queries)
    assert.equal(search(query).destination, "tools/"+slug+".html", query);
  for (const query of ["comprimir", "convertir PDF", "Excel CSV", "comparar", "PDF JPG"])
    assert.equal(search(query).destination, undefined, query);
});
