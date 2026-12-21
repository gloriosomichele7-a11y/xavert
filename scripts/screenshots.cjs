const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const {spawn} = require("node:child_process");
const profile = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"xavert-shots-"));
let offline=false;
const server = http.createServer((req,res)=>{
  if(offline)return req.socket.destroy();
  const p = new URL(req.url,"http://localhost").pathname;
  const file = p.slice(1)+(p.endsWith("/")?"index.html":"");
  if (!/^(tools\/|work\/|ai\/|offline\.html$|assets\/|categorie\/|index\.html$|logo-hero\.svg$|favicon\.svg$|sw\.js$|site\.webmanifest$)/.test(file)) return res.writeHead(404).end();
  fs.readFile(file,(err,b)=>{
    if(err)return res.writeHead(404).end();
    res.setHeader("Content-Type",({".css":"text/css",".html":"text/html",".js":"text/javascript",".svg":"image/svg+xml",".mjs":"text/javascript"})[path.extname(file)]||"application/octet-stream");
    res.end(b);
  });
});
server.listen(0,"127.0.0.1",async()=>{
  const browser=spawn(process.env.CHROME||"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    ["--headless=new","--no-first-run","--disable-background-networking","--disable-extensions","--user-data-dir="+profile,"--remote-debugging-pipe"],
    {windowsHide:true,stdio:["ignore","ignore","ignore","pipe","pipe"]});
  browser.on("close",()=>fs.rm(profile,{recursive:true,force:true,maxRetries:5},()=>{}));
  let id=0,sessionId,buffer="",loaded;
  const pending=new Map();
  browser.stdio[4].setEncoding("utf8").on("data",chunk=>{
    const messages=(buffer+chunk).split("\0");
    buffer=messages.pop();
    for(const message of messages){
      const event=JSON.parse(message);
      if(event.method==="Page.loadEventFired")loaded?.();
      pending.get(event.id)?.(event);
      pending.delete(event.id);
    }
  });
  const call=(method,params={})=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error(method)),15000);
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
    fs.mkdirSync("screenshots",{recursive:true});
    const tools = ["compose-pdf","json-toolkit","image-toolkit","agenda-assistiti","id-administrative","pdf-workspace"];
    for(const [device,width,height,mobile] of [["desktop",1440,960,false],["mobile",390,844,true]]){
      await call("Emulation.setDeviceMetricsOverride",{width,height,mobile,deviceScaleFactor:1});
      for(const page of ["home",...tools,...fs.readdirSync("categorie").map(f=>path.parse(f).name)]){
        const url="http://127.0.0.1:"+server.address().port+(page==="home"?"/":(tools.includes(page)?"/tools/":"/categorie/")+page+".html");
        const ready=new Promise(resolve=>loaded=resolve);
        await call("Page.navigate",{url});
        await ready;
        for(const theme of ["light","dark"]){
          const {result}=await call("Runtime.evaluate",{expression:`(async()=>{
            const mode=()=>document.documentElement.dataset.homeTheme || document.documentElement.dataset.theme;
            if(mode()!=="${theme}")document.querySelector(".theme-toggle").click();
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            if(mode()!=="${theme}" || document.documentElement.scrollWidth>${width})throw Error("layout or theme ${page}");
            const title=document.querySelector(".tool-hero h1");
            if(title && title.clientWidth<180 && title.offsetHeight>110)throw Error("Narrow title ${page}");
            if(title){
              const original=title.textContent;
              title.textContent="Immagini e contenuti multimediali";
              const {scrollHeight,clientHeight,scrollWidth,clientWidth}=title;
              title.textContent=original;
              if(scrollHeight>clientHeight || scrollWidth>clientWidth)
                throw Error(JSON.stringify({scrollHeight,clientHeight,scrollWidth,clientWidth}));
            }
            return Math.min(document.documentElement.scrollHeight, ${tools.includes(page)?height*2:16000});
          })()`,awaitPromise:true,returnByValue:true});
          const {data}=await call("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip:{x:0,y:0,width,height:result.value,scale:1}});
          fs.writeFileSync(`screenshots/${page}-${device}-${theme}.png`,Buffer.from(data,"base64"));
        }
      }
    }
    await call("Runtime.evaluate",{expression:"navigator.serviceWorker.ready.then(()=>true)",awaitPromise:true});
    await call("Network.enable");
    await call("Network.setCacheDisabled",{cacheDisabled:true});
    offline=true;
    for(const route of ["/",...fs.readdirSync("categorie").map(f=>"/categorie/"+f)]){
      const ready=new Promise(resolve=>loaded=resolve);
      await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+route});
      await ready;
      const {result}=await call("Runtime.evaluate",{expression:`document.querySelectorAll(".grid a").length>0 && !!document.documentElement.dataset.homeTheme && getComputedStyle(document.querySelector(".grid")).display==="grid"`});
      if(!result.value)throw Error("Offline navigation failed "+route);
      console.log("Offline OK",route);
    }
  }finally{browser.kill();server.close();}
});
