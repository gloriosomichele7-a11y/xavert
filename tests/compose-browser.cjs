// Run from the repository root with Node 22+ and Edge or Chromium.
const http=require("node:http"), fs=require("node:fs"), path=require("node:path");
const {spawn}=require("node:child_process");
const profile=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"xavert-test-"));
let offline=false;
const unexpected=[];
const navigation=process.argv.includes("--navigation");
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://localhost");
  if (url.pathname==="/result" && req.method==="POST") {
    let report="";
    req.on("data",chunk=>report+=chunk);
    req.on("end",()=>{res.end(); finish(unexpected.length ? "Unexpected requests: "+unexpected.join(",") : report);});
    return;
  }
  if (url.pathname==="/simulate-offline") {offline=true; res.end(); return;}
  const versionedIcon=url.search==="?v=20261106" &&
    (url.pathname==="/favicon.svg" || url.pathname==="/site.webmanifest" || /^\/assets\/images\/(apple-touch-icon|pwa-icon[-a-z0-9]+)\.png$/.test(url.pathname));
  const testRoute=navigation && (req.url==="/assets/js/javascript-formatter-minifier.js?v=20261219-1" || /^\/tools\/[a-z-]+\.html$/.test(url.pathname) && /^\?tool=[a-z-]+$/.test(url.search));
  const versionedHelpers=req.url==="/assets/js/utils.js?api=2";
  if (req.method!=="GET" || (url.search && !["?tool=compose","?tool=redact","?tool=rename","?tool=zip"].includes(url.search) && !versionedIcon && !versionedHelpers && !testRoute)) unexpected.push(req.method+" "+req.url);
  if (offline) return req.socket.destroy();
  const pathname=url.pathname.endsWith("/") ? url.pathname+"index.html" : url.pathname;
  const file=path.resolve("."+pathname);
  if (!file.startsWith(process.cwd()+path.sep) || !/^\/(?:(assets|tools|tests|categorie)\/|(?:work\/|ai\/)?index\.html$|sw\.js$|(?:offline|privacy-policy|terms-of-use)\.html$|favicon\.svg$|logo-hero\.svg$|site\.webmanifest$)/.test(pathname)) {
    res.writeHead(404).end(); return;
  }
  const types={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".wasm":"application/wasm"};
  fs.readFile(file,(err,bytes)=>{
    if (err) return res.writeHead(404).end();
    res.setHeader("Content-Type",(types[path.extname(file)]||"application/octet-stream"));
    res.setHeader("Content-Security-Policy","default-src 'self' blob: data: 'unsafe-inline' 'wasm-unsafe-eval'; connect-src 'self' blob: data:");
    // Inject only the test segmenter. Keep the actual local RawImage implementation.
    if (process.argv.includes("--resources") && pathname==="/assets/js/background-remover.js")
      return res.end(bytes.toString().replace("./vendor/@huggingface-transformers@3.7.6/transformers.mjs",
        "/tests/segmenter.js"));
    res.end(bytes);
  });
});
let browser,finished=false;
const timeout=setTimeout(()=>finish("Timeout"),navigation?150000:60000);
function finish(report) {
  if (finished) return;
  finished=true;
  console.log(report);
  process.exitCode=report.startsWith("PASS")?0:1;
  clearTimeout(timeout);
  server.close();
  server.closeAllConnections();
  browser?.kill();
}
server.listen(0,"127.0.0.1",()=>{
  browser=spawn(process.env.CHROME || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    ["--headless=new","--disable-gpu","--no-first-run","--disable-background-networking","--disable-extensions",
      "--user-data-dir="+profile,"http://127.0.0.1:"+server.address().port+(process.argv.includes("--resources")?"/tests/resources.html":process.argv.includes("--data")?"/tests/data.html":navigation?"/tests/navigation.html":process.argv.includes("--editor")?"/tests/compose.html#editor":process.argv.includes("--id")?"/tests/id.html":process.argv.includes("--productivity")?"/tests/productivity.html":process.argv.includes("--compare")?"/tests/compare.html":"/tests/compose.html")],
    {windowsHide:true,stdio:"ignore"});
  browser.on("error",err=>finish(String(err)));
  browser.on("exit",()=>finish("Browser closed early"));
  browser.on("close",()=>fs.rm(profile,{recursive:true,force:true,maxRetries:5},()=>{}));
});
