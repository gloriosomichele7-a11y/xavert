const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const crypto=require("node:crypto");
const inventory=require("../scripts/dependencies.cjs");
const JSZip=require("../assets/js/vendor/jszip.min.js");
const zip=require("../assets/js/zip-core.js");
const read=file=>fs.readFileSync(file,"utf8");

test("All shipped JS, workers, models, PDF resources and upstream notices match inventory",()=>{
  assert.deepEqual(inventory(),require("../DEPENDENCIES.json"));
  const mammoth=read("assets/js/vendor/mammoth.browser.min.js");
  assert.doesNotMatch(mammoth,/version="3\.7\.1"|VERSION="1\.13\.1"|@xmldom\/xmldom/);
  assert.match(mammoth,/module.exports=window.JSZip/);
  assert.match(mammoth,/module.exports=window._/);
  assert.equal(JSZip.version,"3.10.2");
  assert.equal(require("../assets/js/vendor/underscore-umd-min.js").VERSION,"1.13.9");
});

test("CSP restricts scripts, resource hosts and embedding, including inline hashes",()=>{
  const headers=Object.fromEntries(require("../vercel.json").headers[0].headers.map(h=>[h.key,h.value]));
  const policy=headers["Content-Security-Policy"];
  assert.doesNotMatch(policy,/\*|'unsafe-eval'/);
  assert.doesNotMatch(policy.match(/script-src [^;]+/)[0],/unsafe-inline|https:|blob:|data:/);
  for(const key of ["object-src","frame-ancestors","base-uri","form-action","script-src-attr"])
    assert.ok(policy.includes(key+" 'none'"));
  assert.equal(headers["Referrer-Policy"],"same-origin");
  assert.equal(headers["X-Content-Type-Options"],"nosniff");
  const pages=[".","tools","categorie","ai","work"].flatMap(dir=>fs.readdirSync(dir).filter(f=>f.endsWith(".html")).map(f=>dir+"/"+f));
  for(const page of pages){
    const html=read(page).replace(/\r\n/g,"\n");
    for(const [,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
      assert.doesNotMatch(attrs,/src=["'](?:https?:)?\/\//i,page);
      if(!body.trim()||/application\/(?:ld\+)?json/i.test(attrs))continue;
      const hash=crypto.createHash("sha256").update(body).digest("base64");
      assert.ok(policy.includes("'sha256-"+hash+"'"),page);
    }
  }
});

test("Office import checks paths, integrity, actual expansion, entry budget and cancellation",async()=>{
  const sample=async(name,value="ok")=>new JSZip().file(name,value,{createFolders:false})
    .generateAsync({type:"uint8array",compression:"DEFLATE"});
  const data=await sample("word/document.xml");
  assert.equal(await zip.verifyOffice(data),true);
  assert.equal(await zip.verifyOffice(data,1024,()=>false),false);
  await assert.rejects(zip.verifyOffice(await sample("../a")));
  await assert.rejects(zip.verifyOffice(await sample("__proto__")));
  await assert.rejects(zip.verifyOffice(await sample("a","x".repeat(4096)),1024),/expanded/);
  const changed=data.slice();
  const view=new DataView(changed.buffer);
  const central=view.getUint32(changed.length-6,true);
  view.setUint32(22,1,true);
  view.setUint32(central+24,1,true);
  await assert.rejects(zip.verifyOffice(changed),/declared size/);
  view.setUint32(22,2,true);
  view.setUint32(central+24,2,true);
  view.setUint32(14,0,true);
  view.setUint32(central+16,0,true);
  await assert.rejects(zip.verifyOffice(changed),/CRC/);
});

test("No high-confidence credential patterns in repository text files",()=>{
  const names=require("node:child_process").execFileSync("git",["ls-files","-z","--cached","--others","--exclude-standard"],{encoding:"utf8"}).split("\0").filter(Boolean);
  const findings=[];
  for(const file of names){
    if(!fs.existsSync(file)||/\.(png|jpe?g|wasm|bin|onnx|gz|ttf|pfb|bcmap|icc)$/i.test(file))continue;
    const source=read(file);
    if(/-----BEGIN (?:OPENSSH |RSA |EC |DSA |ENCRYPTED )?PRIVATE KEY-----|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,}|\bAIza[\w-]{35}\b|sk-(?:proj-)?[A-Za-z0-9_-]{32,}|xox[baprs]-[\w-]{20,}|(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*[:=]\s*["'][\w+/=.-]{20,}["']/i.test(source))findings.push(file);
  }
  assert.deepEqual(findings,[],"Review matching files locally. Never print secret values.");
});
