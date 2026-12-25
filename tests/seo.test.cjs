const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const read = file => fs.readFileSync(file,"utf8");
const config = JSON.parse(read("vercel.json"));
const origin = "https://xavert.com";

test("Each published operation has one crawlable destination and a working toolkit entry point",()=>{
  const operations = new Set();
  const home = read("index.html");
  const categories = fs.readdirSync("categorie").filter(f=>f.endsWith(".html"))
    .map(f=>read("categorie/"+f)).join("\n");
  for (const [slug, item] of Object.entries(require("../scripts/catalog.json"))) {
    if (!item.operation) continue;
    assert.ok(!operations.has(item.operation),slug);
    operations.add(item.operation);
    const [parent, key] = item.operation.split("/");
    const path = "tools/"+slug+".html";
    const page = read(path);
    assert.equal(urls.filter(u=>u===origin+"/"+path).length,1,slug);
    assert.ok(home.includes('data-operation="'+item.operation+'"') && home.includes(path),slug);
    assert.ok(categories.includes(path),slug);
    assert.ok(read("tools/"+parent+".html").includes('data-mode-link="'+key+'" href="'+slug+'.html"'),slug);
    assert.ok(page.includes('href="'+parent+'.html"'),slug);
    if(item.guide) {
      assert.ok(page.includes('data-start-operation="'+key+'"'),slug);
      assert.ok(page.includes('src="../assets/js/'+parent+'.js"'),slug);
      assert.ok(page.includes(item.guide.replaceAll("&","&amp;")),slug);
    }
  }
  assert.ok(operations.size >= 20);
});
const urls = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);

test("Robots, error pages and browser fixtures stay outside the index where appropriate",()=>{
  assert.match(read("robots.txt"),/^Allow: \/\s*$/m);
  assert.ok(read("robots.txt").includes("Sitemap: "+origin+"/sitemap.xml"));
  assert.ok(config.headers.find(h=>h.source==="/tests/(.*)")?.headers.some(
    h=>h.key==="X-Robots-Tag" && h.value.includes("noindex")));
  for(const file of ["404.html","offline.html",...fs.readdirSync("tests").filter(f=>f.endsWith(".html")).map(f=>"tests/"+f)]){
    assert.match(read(file),/name="robots"\s+content="noindex/i,file);
    assert.ok(!urls.includes(origin+"/"+file));
  }
});

test("Published aliases redirect permanently in one step to sitemap pages",()=>{
  for(const [from,to] of Object.entries({
    "url-encoder-decoder":"url-toolkit","color-converter":"color-toolkit",
    "schema-markup-generator":"markup-generator","cron-generator":"cron-expression-generator"
  })){
    const source="/tools/"+from+".html", destination="/tools/"+to+".html";
    assert.deepEqual(config.redirects.find(r=>r.source===source),{source,destination,permanent:true});
    assert.ok(!urls.includes(origin+source) && urls.includes(origin+destination));
    assert.ok(!config.redirects.some(r=>r.source===destination));
  }
});

test("Unique static titles, descriptions, canonical, Open Graph and structured URLs",()=>{
  const titles=new Set(), descriptions=new Set();
  for(const url of urls){
    assert.ok(url.startsWith(origin+"/") && !/[?#]/.test(url),url);
    const file=url.slice(origin.length+1)+(url.endsWith("/")?"index.html":"");
    const html=read(file).replace(/\s+/g," ");
    for(const [set,value] of [
      [titles,html.match(/<title>(.*?)<\/title>/)?.[1]],
      [descriptions,html.match(/name="description" content="([^"]+)"/)?.[1]]
    ]){
      assert.ok(value?.trim() && !set.has(value),url);
      set.add(value);
    }
    assert.equal(html.match(/<h1\b/g)?.length,1,url);
    assert.equal(html.match(/rel="canonical"/g)?.length,1,url);
    assert.ok(html.includes('property="og:url" content="'+url+'"'),url);
    for(const [,raw] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)){
      const data=JSON.parse(raw);
      if(data.url)assert.equal(data.url,url);
    }
  }
});

test("Direct tools match their templates and have two-way links, schema and PWA entries",()=>{
  require("node:child_process").execFileSync(process.execPath,["scripts/actions.cjs","--check"]);
  for(const [slug,parent] of Object.entries({
    "compose-pdf":"pdf","smart-spreadsheet-compare":"spreadsheet",
    "image-redact-annotate":"image","zip-manager":"file","bulk-rename":"file"
  })){
    const file=slug+".html", html=read("tools/"+file), toolkit=parent+"-toolkit.html";
    assert.ok(read("tools/"+toolkit).includes('href="'+file+'"'));
    assert.ok(html.includes('href="'+toolkit+'"'));
    assert.ok(read("sw.js").includes('"/tools/'+file+'"'));
    const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(schema.url,origin+"/tools/"+file);
    assert.equal(schema.name,html.match(/<h1[^>]*>(.*?)<\/h1>/)[1].replaceAll("&amp;","&"));
    assert.ok(urls.includes(schema.url));
    assert.doesNotMatch(html,/<script[^>]+src="https?:/);
  }
});
