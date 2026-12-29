const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const origin = "https://xavert.test";
function worker() {
  const handlers = {}, stores = new Map(), calls = [];
  const caches = {
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const files = stores.get(name);
      return {
        async match(key) { return files.get(key); },
        async put(key, response) {
          if (context.quota === key) throw new DOMException("Full", "QuotaExceededError");
          files.set(key, response);
        },
        async keys() { return [...files.keys()].map(path => ({url:origin + path})); }
      };
    }
  };
  const context = {
    URL, AbortController, setTimeout, clearTimeout, Response, caches, console,
    self:{location:{origin}, clients:{claim(){}}, addEventListener(type, cb){handlers[type]=cb;}},
    async fetch(input) {
      const key = typeof input === "string" ? input : new URL(input.url).pathname;
      calls.push(key);
      if (key === context.gone) return {status:404};
      if (key === context.broken) throw Error("Interrupted");
      const type = key === context.html || /(?:\.html|\/)$/.test(key) ? "text/html"
        : /\.m?js$/.test(key) ? "text/javascript" : /\.css$/.test(key) ? "text/css" : "application/octet-stream";
      return {type:"basic",status:200,headers:new Headers({"content-type":type}),clone(){return this;}};
    },
    async event(type, props={}) {
      let work, result;
      handlers[type]({waitUntil(value){work=value;}, respondWith(value){result=value;},
        data:"prepare", ports:[{postMessage(reply){result=reply;}}], ...props});
      await work;
      return result;
    },
    calls, stores
  };
  vm.runInNewContext(fs.readFileSync("sw.js","utf8")+
    "\nthis.core=CORE_ASSETS;this.tools=TOOL_ASSETS;this.version=CACHE_NAME;",context);
  return context;
}

test("Small shell covers categories and defers all engines",async()=>{
  const w=worker();
  assert.equal(w.core.filter(k=>k.startsWith("/categorie/")).length,7);
  assert.ok(w.core.every(k=>!k.includes("/vendor/") && !k.startsWith("/tools/")));
  const size=k=>fs.statSync(new URL(k,origin).pathname.slice(1)+(k.endsWith("/")?"index.html":"")).size;
  assert.ok(w.core.reduce((sum,k)=>sum+size(k),0)<1000000);
  assert.ok(w.tools.every(k=>size(k)>0));
  await w.event("install");
  assert.equal(w.calls.length,w.core.length);
  const responses=await Promise.all([w.event("message"),w.event("message")]);
  assert.ok(responses.every(r=>r.ok));
  assert.equal(w.calls.length,w.core.length+w.tools.length);
});

test("Interrupted, wrong MIME and quota failures can resume without repeating saved downloads",async()=>{
  const w=worker();
  await w.event("install");
  const key="/assets/js/vendor/xlsx.full.min.js";
  for(const field of ["broken","html","quota"]){
    w[field]=key;
    const answer=await w.event("message");
    assert.equal(answer.ok,false);
    if(field==="quota")assert.equal(answer.reason,"QuotaExceededError");
    assert.ok(!w.stores.get(w.version).has(key));
    delete w[field];
  }
  assert.equal((await w.event("message")).ok,true);
  assert.equal(w.calls.filter(k=>k==="/").length,1);
  w.stores.get(w.version).delete(key);
  w.calls.length=0;
  assert.equal((await w.event("message")).ok,true);
  assert.deepEqual(w.calls,[key]);
});

test("Failed upgrade leaves previous tools available until successful activation",async()=>{
  const w=worker(), old="xavert-shell-old";
  const key="/assets/js/vendor/pdf-lib.min.js";
  await (await w.caches.open(old)).put(key,{old:true});
  await w.caches.open("unrelated");
  w.gone="/tools/retired.html";
  await (await w.caches.open(old)).put(w.gone,{old:true});
  w.broken=key;
  await assert.rejects(w.event("install"));
  assert.ok(w.stores.has(old) && !w.stores.has(w.version));
  delete w.broken;
  await w.event("install");
  assert.ok(w.stores.has(old));
  await w.event("activate");
  assert.ok(!w.stores.has(old) && w.stores.has("unrelated"));
  assert.equal(w.stores.get(w.version).get(key).status,200);
  assert.ok(!w.stores.get(w.version).has(w.gone));
});

test("Cache only local static resources and reuse the canonical tool URL",async()=>{
  const w=worker();
  await w.event("install");
  const request=(path,init)=>w.event("fetch",{request:new Request(new URL(path,origin),init)});
  for(const path of ["/assets/js/secret.json","/photo.jpg","/tools/secret.pdf","/assets/js/test.js?secret=user",
    "/assets/js/photo.png","/tools/test.html?file=secret","https://other.test/assets/js/example.js"])
    assert.equal(await request(path),undefined);
  assert.equal(await request("/assets/js/utils.js",{method:"POST"}),undefined);
  assert.equal(await request("/assets/js/utils.js",{headers:{authorization:"private"}}),undefined);
  w.calls.length=0;
  await request("/assets/js/utils.js?api=2");
  await request("/assets/js/utils.js");
  assert.deepEqual(w.calls,["/assets/js/utils.js"]);
  assert.equal(await request("/assets/js/utils.js?api=2&private=1"),undefined);
  w.calls.length=0;
  await request("/tools/pdf-toolkit.html?tool=compose");
  await request("/tools/pdf-toolkit.html?tool=merge");
  assert.deepEqual(w.calls,["/tools/pdf-toolkit.html"]);
});

test("Script requests are shared, retry after failure and never load arbitrary URLs",async()=>{
  const scripts=[];
  const context={window:{},document:{
    createElement(){return {remove(){this.removed=true;}};},
    head:{append(script){scripts.push(script);}}
  }};
  vm.runInNewContext(fs.readFileSync("assets/js/utils.js","utf8"),context);
  const load=context.window.loadToolLibrary;
  await assert.rejects(load("/secret.js"),/Unknown/);
  const first=load("XLSX"), second=load("XLSX");
  assert.equal(scripts.length,1);
  scripts[0].onerror();
  await Promise.all([assert.rejects(first,/Connect/),assert.rejects(second,/Connect/)]);
  assert.ok(scripts[0].removed);
  const retry=load("XLSX");
  assert.equal(scripts.length,2);
  context.window.XLSX={utils:{}};
  scripts[1].onload();
  assert.equal(await retry,context.window.XLSX);
  assert.equal(await load("XLSX"),context.window.XLSX);
  assert.equal(scripts.length,2);
});
