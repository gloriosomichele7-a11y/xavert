const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const {spawn} = require("node:child_process");
const profile = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"xavert-shots-"));
// Only serve static files from this local checkout. Load changed baseline files
// before starting the browser so that git I/O never affects measurements.
const before = process.argv.includes("--baseline");
const verify = process.argv.includes("--verify");
let failOnce = verify;
const previous = new Map();
if (before) {
  const git = (...args) => require("node:child_process").execFileSync("git", args,
    {maxBuffer:16000000, windowsHide:true, stdio:["ignore","pipe","ignore"]});
  const names = git("diff","--name-only","--diff-filter=M","7184566","--",
    "tools","assets","index.html","offline.html","sw.js").toString().trim().split(/\r?\n/);
  for (const name of names.filter(Boolean)) previous.set(name,git("show","7184566:"+name));
}
let offline=false, delay=process.argv.includes("--slow")?150:0, bytes=0, requests=0;
const server = http.createServer((req,res)=>{
  if(offline)return req.socket.destroy();
  const p = new URL(req.url,"http://localhost").pathname;
  const file = p.slice(1)+(p.endsWith("/")?"index.html":"");
  if (!/^(tools\/|work\/|ai\/|404\.html$|offline\.html$|assets\/|categorie\/|index\.html$|privacy-policy\.html$|terms-of-use\.html$|logo-hero\.svg$|favicon\.svg$|sw\.js$|site\.webmanifest$)/.test(file)) return res.writeHead(404).end();
  if(failOnce && file==="assets/js/vendor/mammoth.browser.min.js"){
    failOnce=false;
    return res.writeHead(503).end();
  }
  if(process.argv.includes("--security")){
    res.setHeader("Content-Security-Policy",require("../vercel.json").headers[0].headers.find(h=>h.key==="Content-Security-Policy").value);
  }
  const serve=(err,b)=>{
    if(err)return res.writeHead(404).end();
    res.setHeader("Content-Type",({".wasm":"application/wasm",".css":"text/css",".html":"text/html",".js":"text/javascript",".svg":"image/svg+xml",".mjs":"text/javascript"})[path.extname(file)]||"application/octet-stream");
    bytes+=b.length; requests++;
    if(delay)setTimeout(()=>res.end(b),delay); else res.end(b);
  };
  if(previous.has(file))serve(null,previous.get(file));else fs.readFile(file,serve);
});
server.listen(0,"127.0.0.1",async()=>{
  const browser=spawn(process.env.CHROME||"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    ["--headless=new","--disable-gpu","--lang=en-US","--accept-lang=en-US","--no-first-run","--disable-background-networking","--disable-extensions","--user-data-dir="+profile,"--remote-debugging-pipe"],
    {windowsHide:true,stdio:["ignore","ignore","ignore","pipe","pipe"]});
  browser.on("close",()=>fs.rm(profile,{recursive:true,force:true,maxRetries:5},()=>{}));
  let intercept;
  let id=0,sessionId,buffer="",loaded;
  const pending=new Map();
  browser.stdio[4].setEncoding("utf8").on("data",chunk=>{
    const messages=(buffer+chunk).split("\0");
    buffer=messages.pop();
    for(const message of messages){
      const event=JSON.parse(message);
      if(event.method==="Fetch.requestPaused")void intercept(event.params);
      if(process.argv.includes("--security") && event.method==="Log.entryAdded" && event.params.entry.level==="error")
        console.error(event.params.entry.text.slice(0,250));
      if(event.method==="Page.loadEventFired")loaded?.();
      pending.get(event.id)?.(event);
      pending.delete(event.id);
    }
  });
  const call=(method,params)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error(method+" "+(params.expression || "").slice(0,100))),20000);
    pending.set(++id,msg=>{
      clearTimeout(timer);
      if(msg.error||msg.result.exceptionDetails)reject(Error(JSON.stringify(msg)));
      else resolve(msg.result);
    });
    browser.stdio[3].write(JSON.stringify({id,sessionId,method,params})+"\0");
  });
  try{
    const {targetId}=await call("Target.createTarget",{url:"about:blank"});
    sessionId=(await call("Target.attachToTarget",{targetId,flatten:true})).sessionId;
    await call("Page.enable");
    await call("Emulation.setLocaleOverride",{locale:"en_US"});
    const evaluate=async fn=>(await call("Runtime.evaluate",{expression:"("+fn+")()",awaitPromise:true,returnByValue:true})).result.value;
    const results={};
    async function measure(name,run){
      requests=bytes=0;
      const ms=await run();
      results[name]=[Math.round(ms),requests,bytes];
    }
    const navigate=(name,path)=>measure(name,async()=>{
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error(path)),30000);
        loaded=()=>{clearTimeout(timer);resolve()};
        call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+path}).catch(reject);
      });
      return evaluate(async()=>{
        if(location.pathname==="/"){
          await navigator.serviceWorker.ready;
          while(!navigator.serviceWorker.controller)await new Promise(r=>setTimeout(r,10));
        }
        await new Promise(r=>setTimeout(r,100));
        if(!document.body || document.title.toLowerCase().includes("offline"))throw Error(document.title);
        return performance.getEntriesByType("navigation")[0].loadEventEnd;
      });
    });
    const convert=name=>measure(name,()=>evaluate(()=>new Promise((resolve,reject)=>{
      const start=performance.now();
      const selector=document.getElementById("toolSelector");
      selector.value="jsonxlsx";
      selector.dispatchEvent(new Event("change",{bubbles:true}));
      const input=document.getElementById("jsonXlsxInput");
      input.value='[{"id":"001"}]';
      input.dispatchEvent(new Event("input",{bubbles:true}));
      HTMLAnchorElement.prototype.click=()=>resolve(performance.now()-start);
      input.closest(".workflow-body").querySelector('[data-action="primary"]').click();
      setTimeout(()=>reject(Error("No export")),6000);
    })));
    if(process.argv.includes("--security")){
      await call("Log.enable");
      const origin="http://127.0.0.1:"+server.address().port;
      const unexpected=[];
      await call("Network.enable");
      await call("Fetch.enable",{patterns:[{urlPattern:"http*"}]});
      intercept=async ({requestId,request})=>{
        const url=new URL(request.url);
        if(url.origin!==origin || request.method!=="GET" || url.href.includes("private-test")){
          unexpected.push(url.origin);
          await call("Fetch.failRequest",{requestId,errorReason:"BlockedByClient"});
        }else await call("Fetch.continueRequest",{requestId});
      };
      await navigate("home","/");
      for(const path of ["image-upscaler","background-remover"]){
        await navigate(path,"/tools/"+path+".html");
        const suspended=await evaluate(async()=>{
          if(document.body.textContent.includes("Temporarily unavailable")){
            if(document.querySelector("input[type=file]")) throw Error("Unexpected upload on a suspended tool");
            return true;
          }
          const c=document.createElement("canvas");
          c.width=c.height=64;
          c.getContext("2d").fillRect(8,8,42,42);
          const input=document.querySelector("input[type=file]");
          const dt=new DataTransfer();
          dt.items.add(new File([await new Promise(r=>c.toBlob(r))],"private-test.png",{type:"image/png"}));
          input.files=dt.files;
          input.dispatchEvent(new Event("change",{bubbles:true}));
          const action=document.querySelector("#upscaleBtn,#removeBtn");
          for(let n=0;n<200 && action.disabled;n++)await new Promise(r=>setTimeout(r,25));
          if(action.disabled)throw Error("No input");
          action.click();
          return false;
        });
        if(suspended){
          console.log(path,"suspended");
          continue;
        }
        let status;
        for(let i=0;i<240;i++){
          await new Promise(r=>setTimeout(r,500));
          status=await evaluate(()=>({
            done:!!document.querySelector("#downloadBtn:not(:disabled)")?.offsetWidth,
            message:document.querySelector("#message")?.textContent,
            failed:!!document.querySelector(".message-error")?.offsetWidth
          }));
          if(status.done||status.failed)break;
        }
        console.log(path,status);
        if(!status.done)throw Error("No image result");
      }
      if(unexpected.length)throw Error("Unexpected requests "+unexpected.join(","));
      console.log("PASS AI pages with production CSP");
      return;
    }
    await navigate("home","/");
    results.ready=Math.round(await evaluate(()=>performance.now()))-100;
    if(verify){
      await evaluate(async()=>{
        const button=[...document.querySelectorAll("button")].find(b=>b.textContent==="Prepare offline tools");
        button.closest("details").open=true;
        if(!button.getClientRects().length)throw Error("Offline action hidden");
        const prepare=async()=>{
          button.click();
          while(button.disabled) await new Promise(resolve=>setTimeout(resolve,30));
          return button.parentElement.querySelector('[role="status"]').textContent;
        };
        if(!(await prepare()).includes("did not finish"))throw Error("Partial setup reported success");
        if(!(await prepare()).includes("are ready"))throw Error("Failed retry");
      });
      if(failOnce)throw Error("Failure fixture not exercised");
      await call("Network.enable");
      await call("Network.setCacheDisabled",{cacheDisabled:true});
      offline=true;
      for(const file of fs.readdirSync("categorie"))await navigate(file,"/categorie/"+file);
      await navigate("offlineData","/tools/data-converter.html");
      await convert("offlineExport");
      await navigate("offlineWord","/tools/word-toolkit.html");
      await evaluate(async()=>{
        if(window.mammoth)throw Error("Eager DOCX load");
        if(!(await loadToolLibrary("mammoth")).convertToHtml)throw Error("Offline DOCX");
      });
      console.log("PASS offline preparation, failure, retry, categories, Excel export and Word engine");
      return;
    }
    await navigate("repeat","/");
    const routes={merge:"merge-pdf",word:"word-toolkit",ocr:"image-to-text-ocr",data:"data-converter"};
    for(const [name,path] of Object.entries(routes))await navigate(name,"/tools/"+path+".html");
    await convert("export");
    await navigate("again","/tools/data-converter.html");
    await convert("exportAgain");
    delay=150;
    await navigate("slow","/");
    await navigate("slowData","/tools/data-converter.html");
    await convert("slowExport");
    delay=0;
    if(!before && process.argv.includes("--prepare"))await measure("prepare",()=>evaluate(async()=>{
      const start=performance.now();
      const c=new MessageChannel();
      await new Promise((resolve,reject)=>{
        c.port1.onmessage=e=>e.data.ok?resolve():reject(Error("prepare"));
        navigator.serviceWorker.controller.postMessage("prepare",[c.port2]);
      });
      return performance.now()-start;
    }));
    await call("Network.enable");
    await call("Network.setCacheDisabled",{cacheDisabled:true});
    offline=true;
    await navigate("offline","/");
    await navigate("offlineMerge","/tools/merge-pdf.html");
    await navigate("offlineData","/tools/data-converter.html");
    await convert("offlineExport");
    if(!before && (results.repeat[1] || results.again[1] || results.exportAgain[1])) throw Error("Unexpected repeat traffic");
    console.log(JSON.stringify(results));
  } finally {browser.kill();server.close();server.closeAllConnections();}
});
