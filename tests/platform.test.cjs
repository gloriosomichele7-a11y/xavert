const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = file => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const site = require("../scripts/site.json");

test("Generated shell, file helpers and cache match portable sources and project settings", () => {
  require("node:child_process").execFileSync(process.execPath, ["scripts/platform.cjs"]);
  for (const page of ["index.html","offline.html","404.html","privacy-policy.html","terms-of-use.html",
    ...["work","ai","categorie","tools"].flatMap(dir => fs.readdirSync(dir).filter(f => f.endsWith(".html")).map(f => dir+"/"+f))]) {
    const html = read(page);
    assert.ok(html.includes("mailto:"+site.email), page);
    assert.ok(html.includes("/js/theme.js"), page);
  }
  for (const name of ["image-to-text-ocr","image-metadata-exif-cleaner","favicon-generator"]) {
    const html = read("tools/"+name+".html");
    const at = html.indexOf("/js/utils.js?api=2");
    assert.ok(at >= 0 && at < html.indexOf("/js/"+name+".js"), name);
  }
});

test("Template contains only first-party demo files and no project identifiers", () => {
  const files = fs.readdirSync("portable").sort();
  assert.deepEqual(files, ["app.js","config.js","files.js","index.html","shell.js","site.webmanifest","style.css","sw.js","workspace.css","workspace.js"]);
  for (const file of files) assert.doesNotMatch(read("portable/"+file).replaceAll("http://www.w3.org/2000/svg",""), /xavert|vendor\/|https?:\/\//i);
  const api = vm.runInNewContext(read("portable/shell.js")+"\nAppShell");
  assert.equal(api.normalizeSearch("  CAF\u00c9 / PDF  "),"cafe pdf");
  assert.equal(api.normalizeSearch("\u6771\u4eac"),"\u6771\u4eac");
});

test("Shared inline messages reset stale state and use plain text", () => {
  const context = vm.createContext({window:{}});
  vm.runInContext(read("assets/js/utils.js"),context);
  const states = new Set(["message-success","custom"]);
  const node = {classList:{add:key=>states.add(key),remove:(...keys)=>keys.forEach(key=>states.delete(key))}};
  context.setXavertInlineMessage(node,"<input>","error");
  assert.equal(node.textContent,"<input>");
  assert.deepEqual([...states],["custom","message-error"]);
  context.setXavertInlineMessage(node,"a","unknown");
  assert.deepEqual([...states],["custom","message-info"]);
  context.setXavertInlineMessage(node);
  assert.deepEqual([...states],["custom"]);
  for (const file of fs.readdirSync("tools").filter(file=>file.endsWith(".html"))) {
    const html = read("tools/"+file);
    for (const [,script] of html.matchAll(/src="[^"]*assets\/js\/([\w-]+\.js)"/g)) {
      if (script==="utils.js" || !read("assets/js/"+script).includes("setXavertInlineMessage(")) continue;
      assert.ok(html.indexOf("js/utils.js?api=2")>=0 && html.indexOf("js/utils.js?api=2")<html.indexOf("js/"+script),file);
    }
  }
});

test("Download failure removes the link, schedules revocation and propagates the error", () => {
  const calls = [];
  const api = vm.runInNewContext(read("portable/files.js")+"\nAppFiles", {
    Blob, URL:{createObjectURL:()=>"blob:test",revokeObjectURL:url=>calls.push(url)},
    document:{createElement:()=>({click(){throw Error("blocked");},remove(){calls.push("removed");}}),body:{append(){}}},
    window:{setTimeout(fn,delay){calls.push(delay);fn();}}
  });
  assert.throws(()=>api.downloadBlob(null,"bad"),/Invalid/);
  assert.throws(()=>api.downloadBlob(new Blob(["x"]),"x.txt"),/blocked/);
  assert.deepEqual(calls,["removed",1000,"blob:test"]);
  assert.equal(api.formatBytes(0),"0 B");
  assert.equal(api.formatBytes(1024),"1.0 KB");
  assert.equal(api.formatBytes(1024**3,2),"1024 MB");
  const bar={removeAttribute(name){delete this[name];}}, wrap={}, label={}, value={};
  const progress=api.progress(wrap,label,bar,value);
  progress.showProgress("test",110);
  assert.equal(bar.value,100);
  assert.equal(value.textContent,"100%");
  progress.showProgress("wait");
  assert.equal(bar.value,undefined);
  assert.equal(label.textContent,"wait");
  progress.hideProgress();
  assert.equal(wrap.hidden,true);
});
