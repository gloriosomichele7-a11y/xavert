const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const read=p=>fs.readFileSync(p,"utf8");
test("Homepage lists every catalogued tool exactly once",()=>{
  const cards=Array.from(read("index.html").matchAll(/href="tools\/([^"]+)"\s+class="card-link"/g),m=>m[1]);
  const publicTools=fs.readdirSync("tools").filter(f=>f.endsWith(".html") && !["background-remover.html","image-upscaler.html"].includes(f));
  assert.deepEqual(cards.sort(),publicTools.sort());
});
test("Sitemap matches indexable pages, without duplicate canonical URLs",()=>{
  const urls=Array.from(read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]);
  const files=[...fs.readdirSync("categorie").map(f=>"categorie/"+f),"index.html","ai/index.html","work/index.html","privacy-policy.html","terms-of-use.html","offline.html","404.html",
    ...fs.readdirSync("tools").filter(p=>p.endsWith(".html")).map(p=>"tools/"+p)];
  const indexable=[];
  for(const file of files) {
    const html=read(file);
    if(/name="robots"\s+content="noindex/i.test(html))continue;
    const url="https://xavert.com/"+file.replace(/index\.html$/,"");
    assert.ok(html.replace(/\s+/g,' ').includes('rel="canonical" href="'+url+'"'),file);
    indexable.push(url);
  }
  assert.deepEqual(urls.sort(),indexable.sort());
});
test("PWA precaches local home assets with their actual query strings",()=>{
  const manifest=JSON.parse(read("site.webmanifest"));
  const sw=read("sw.js");
  const shell=JSON.parse(sw.split("const CORE_ASSETS = ")[1].split("];")[0].replace("OFFLINE_URL", '"/offline.html"')+"]");
  for(const target of [...shell,...manifest.screenshots.map(e=>e.src)]) {
    const file=new URL(target,"https://xavert.com").pathname.slice(1);
    assert.ok(fs.existsSync(path.resolve(file||"index.html")),target);
  }
  const home=Array.from(read("index.html").matchAll(/(?:src|href)="([^"]+\.(?:js|css|webmanifest)(?:\?[^"]*)?)"/g),m=>"/"+m[1].replace(/^\//,""));
  for (const asset of [...home,...manifest.icons.map(e=>e.src)]) assert.ok(shell.includes(asset),asset);
});

test("Every card links back to its own category and Workspace stays inside PDF navigation", () => {
  const catalog=require("../scripts/catalog.json");
  const spaces=require("../scripts/workspaces.json");
  const home=read("index.html");
  const urls=Array.from(home.matchAll(/class="tile [^"]+"[^>]*href="([^"]+)"/g),m=>m[1]);
  assert.equal(urls.length,8);
  assert.deepEqual(urls,Object.values(spaces).map(([, , , keys])=>"/tools/"+keys[0]+".html"));
  assert.equal([...home.matchAll(/<small>[^<]+<\/small>/g)].length,8);
  assert.ok(home.includes(">Development</strong>"));
  const tiles=fs.readdirSync("categorie").map(file=>file.slice(0,-5));
  assert.equal(tiles.length,7);
  assert.deepEqual(Object.keys(catalog).sort(), fs.readdirSync("tools")
    .filter(f=>f.endsWith(".html")).map(f=>f.slice(0,-5)).sort());
  for(const key of tiles){
    const url="/categorie/"+key+".html";
    assert.ok(read("sw.js").includes(JSON.stringify(url)));
    const links=Array.from(read(url.slice(1)).matchAll(/href="\/tools\/([^"]+)\.html"/g),m=>m[1]);
    assert.deepEqual(links.sort(), Object.keys(catalog).filter(k=>!catalog[k].suspended && catalog[k].groups.includes(key)).sort());
  }
  for(const [slug,tool] of Object.entries(catalog)){
    if(["image-upscaler","background-remover"].includes(slug)){
      const notice=read("tools/"+slug+".html");
      assert.ok(notice.includes('href="/">Xavert') && notice.includes("temporarily unavailable"));
      assert.ok(!notice.includes("/js/"+slug+".js"));
      continue;
    }
    const back=read("tools/"+slug+".html").match(/<a [^>]*category-return[^>]*>/)?.[0];
    assert.ok(back?.includes('href="/categorie/'+tool.groups[0]+'.html"'),slug);
    for(const group of tool.groups.slice(1))assert.ok(back.includes('data-'+group+'="'),slug+" "+group);
    assert.ok(tool.groups.length);
    for(const group of tool.groups){
      assert.ok(tiles.includes(group));
      assert.ok(read("categorie/"+group+".html").includes('href="/tools/'+slug+'.html"'),slug);
    }
  }
  assert.match(read("tools/pdf-toolkit.html"), /href="pdf-workspace\.html"/);
  assert.match(read("tools/pdf-workspace.html"), /href="pdf-toolkit\.html"/);
});

test("English is native across the site and Italian search aliases remain available",()=>{
  const files=["index.html","ai/index.html","work/index.html","404.html","offline.html","privacy-policy.html","terms-of-use.html",
    ...["categorie","tools"].flatMap(dir=>fs.readdirSync(dir).filter(name=>name.endsWith(".html")).map(name=>dir+"/"+name))];
  for(const file of files){
    const html=read(file);
    assert.match(html,/<html\b[^>]*lang="en"/,file);
    const notice=/^tools\/(background-remover|image-upscaler)\.html$/.test(file);
    const english=notice ? html.replace(/<p lang="it">Strumento temporaneamente non disponibile\.[^<]+<\/p>/,"") : html;
    if(notice)assert.notEqual(english,html);
    assert.doesNotMatch(english,/\blang="it"|"inLanguage"\s*:\s*"it"/,file);
  }
  const home=read("index.html");
  const catalog=require("../scripts/catalog.json");
  assert.equal((home.match(/data-it="/g)||[]).length,Object.values(catalog).filter(item=>!item.suspended && item.it).length);
  for(const item of Object.values(catalog))if(!item.suspended && item.it)assert.ok(home.includes('data-it="'+item.it+'"'));
  assert.match(home,/data-it="Unisci, dividi e converti PDF"/);
  assert.ok(read("assets/js/index.js").includes("card.dataset.it"));
});

test("The standalone editor uses the shared engine without loading editor controls in the toolkit",()=>{
  const dedicated=read("tools/compose-pdf.html"),toolkit=read("tools/pdf-toolkit.html");
  for(const html of [dedicated,toolkit])assert.match(html,/src="\.\.\/assets\/js\/pdf-compose\.js"/);
  for(const feature of ["compose-interactions.js","xeUndo","xeRedo","xeBox","xeSnap","xePan","xeWarning"]){
    assert.ok(dedicated.includes(feature),feature);
    assert.ok(!toolkit.includes(feature),feature);
  }
  assert.equal((dedicated.match(/data-handle="/g)||[]).length,5);
  assert.match(dedicated,/Horizontal position – X \(mm\)/);
  assert.match(dedicated,/Download PDF/);
});

test("directory cards keep distinct decorative icons and historical search names",()=>{
  const home=read("index.html");
  const entries=Object.entries(require("../scripts/catalog.json")).filter(([,item])=>!item.suspended);
  const icons=new Set();
  assert.ok(home.includes('placeholder="Find a tool or task" aria-label="Find a tool or task"'));
  for(const [slug,item] of entries){
    const row=home.split("\n").find(line=>line.startsWith('<a href="tools/'+slug+'.html" class="card-link"'));
    assert.ok(row,slug);
    const icon=row.match(/<svg aria-hidden="true" viewBox="0 0 24 24"><path d="([^"]+)"/);
    assert.ok(icon,slug);
    icons.add(icon[1]);
    if(item.previous)assert.ok(row.includes('data-previous="'+item.previous.replaceAll("&","&amp;")+'"'),slug);
  }
  assert.equal(icons.size,entries.length);
});

test("Directory headings use decorative SVGs and suspended tools stay out of public lists",()=>{
  const catalog=require("../scripts/catalog.json");
  const pages=["index.html",...fs.readdirSync("categorie").map(f=>"categorie/"+f)];
  for(const file of pages){
    const html=read(file);
    const headings=[...html.matchAll(/<h2\b[^>]*>.*?<\/h2>/gs)];
    if(file!=="categorie/file.html")assert.ok(headings.length,file);
    for(const [heading] of headings){
      assert.match(heading,/section-heading/,file);
      assert.match(heading,/<svg aria-hidden="true"/,file);
    }
    for(const [slug,tool] of Object.entries(catalog)){
      if(!tool.suspended)continue;
      assert.ok(!html.includes("tools/"+slug+".html"),file);
      assert.ok(!read("assets/js/xavert-smart.js").includes("tools/"+slug+".html"),slug);
    }
  }
});
