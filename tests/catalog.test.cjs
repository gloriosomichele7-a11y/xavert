const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const read=p=>fs.readFileSync(p,"utf8");
const {suggestAliases,buildModel}=require("../assets/js/agenda-core.js");

test("Agenda preserves matching priority and avoids duplicate suggestions",()=>{
  const rows=[
    {patient:"Example A",phone:"123 456",address:"Road 2"},
    {patient:"Example A",phone:"123456",address:"Road 2"},
    {patient:"Example B",mobile:"123456",address:"Road 2"},
    {patient:"Example C",address:"Road 2"},
    {patient:"Example D"}
  ];
  assert.deepEqual(suggestAliases(rows).map(s=>[s.a,s.b,s.reason]),[
    ["EXAMPLE A","EXAMPLE B","Matching contact"],
    ["EXAMPLE A","EXAMPLE C","Matching address"],
    ["EXAMPLE A","EXAMPLE D","Similar name"],
    ["EXAMPLE B","EXAMPLE C","Matching address"],
    ["EXAMPLE B","EXAMPLE D","Similar name"],
    ["EXAMPLE C","EXAMPLE D","Similar name"]
  ]);
  assert.equal(suggestAliases(Array.from({length:50},(_,i)=>({patient:"Name "+i,phone:"123456"}))).length,100);
  assert.equal(suggestAliases(Array.from({length:901},(_,i)=>({patient:"Name "+i}))).length,0);
});
test("Agenda keeps distinct visits and the most complete duplicate",()=>{
  const row={operator:"Example",date:"2026-03-01",time:"12:00",patient:"Demo"};
  const model=buildModel([row,{...row,phone:"123456"},{...row,time:"12:30"}]);
  assert.equal(model.patients.length,1);
  assert.equal(model.visits.length,2);
  assert.equal(model.duplicates.length,1);
  assert.equal(model.patients[0].latestPhone,"123456");
});
test("Homepage lists every catalogued tool exactly once",()=>{
  const cards=Array.from(read("index.html").matchAll(/href="tools\/([^"]+)"\s+class="card-link"/g),m=>m[1]);
  const publicTools=fs.readdirSync("tools").filter(f=>f.endsWith(".html"));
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
  const tiles=Array.from(read("index.html").matchAll(/href="\/categorie\/(.+?)\.html"/g),m=>m[1]);
  assert.equal(tiles.length,7);
  assert.equal([...read("index.html").matchAll(/<small>[^<]+<\/small>/g)].length,7);
  assert.ok(read("index.html").includes(">Development and AI</strong>"));
  assert.equal(new Set(tiles).size,7);
  assert.deepEqual(Object.keys(catalog).sort(), fs.readdirSync("tools")
    .filter(f=>f.endsWith(".html")).map(f=>f.slice(0,-5)).sort());
  for(const key of tiles){
    const url="/categorie/"+key+".html";
    assert.ok(read("sw.js").includes(JSON.stringify(url)));
    const links=Array.from(read(url.slice(1)).matchAll(/href="\/tools\/([^"]+)\.html"/g),m=>m[1]);
    assert.deepEqual(links.sort(), Object.keys(catalog).filter(k=>catalog[k].groups.includes(key)).sort());
  }
  for(const [slug,tool] of Object.entries(catalog)){
    if(["image-upscaler","background-remover"].includes(slug)){
      const notice=read("tools/"+slug+".html");
      assert.ok(notice.includes('href="/">XAVERT') && notice.includes("temporarily unavailable"));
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
  assert.equal((home.match(/data-it="/g)||[]).length,Object.values(catalog).filter(item=>item.it).length);
  for(const item of Object.values(catalog))if(item.it)assert.ok(home.includes('data-it="'+item.it+'"'));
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
  const entries=Object.entries(require("../scripts/catalog.json"));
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
