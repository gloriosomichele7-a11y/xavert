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
    ["EXAMPLE A","EXAMPLE B","Recapito coincidente"],
    ["EXAMPLE A","EXAMPLE C","Indirizzo coincidente"],
    ["EXAMPLE A","EXAMPLE D","Nominativo simile"],
    ["EXAMPLE B","EXAMPLE C","Indirizzo coincidente"],
    ["EXAMPLE B","EXAMPLE D","Nominativo simile"],
    ["EXAMPLE C","EXAMPLE D","Nominativo simile"]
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
  assert.ok(read("index.html").includes(">Sviluppo e IA</strong>"));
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
