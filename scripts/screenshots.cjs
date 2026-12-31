const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const {spawn} = require("node:child_process");
const profile = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"xavert-shots-"));
let offline=false;
const server = http.createServer((req,res)=>{
  if(offline)return req.socket.destroy();
  const p = new URL(req.url,"http://localhost").pathname;
  const file = p.slice(1)+(p.endsWith("/")?"index.html":"");
    if (!/^(tools\/|work\/|ai\/|404\.html$|offline\.html$|assets\/|categorie\/|index\.html$|privacy-policy\.html$|terms-of-use\.html$|logo-hero\.svg$|favicon\.svg$|sw\.js$|site\.webmanifest$)/.test(file)) return res.writeHead(404).end();
  fs.readFile(file,(err,b)=>{
    if(err)return res.writeHead(404).end();
    res.setHeader("Content-Type",({".css":"text/css",".html":"text/html",".js":"text/javascript",".svg":"image/svg+xml",".mjs":"text/javascript"})[path.extname(file)]||"application/octet-stream");
    res.end(b);
  });
});
server.listen(0,"127.0.0.1",async()=>{
  const browser=spawn(process.env.CHROME||"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    ["--headless=new","--disable-gpu","--lang=en-US","--accept-lang=en-US","--no-first-run","--disable-background-networking","--disable-extensions","--user-data-dir="+profile,"--remote-debugging-pipe",
      ...(process.argv.includes("--storage") ? ["--js-flags=--max-old-space-size=64"] : [])],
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
  async function call(method,params={}) {
    if(method==="Page.captureScreenshot"){
      await call("Runtime.evaluate",{awaitPromise:true,expression:`(async()=>{
        await document.fonts.ready;
        const frame=()=>new Promise(requestAnimationFrame);
        await frame();
        await frame();
        // A canceled transition can be replaced while the theme is changing.
        const start=performance.now();
        while(document.getAnimations().some(a=>a instanceof CSSTransition && a.playState==="running")){
          if(performance.now()-start>3000)throw Error("Unsettled theme "+location.pathname);
          await frame();
        }
        await frame();
      })()`});
    }
    return send(method,params);
  }
  const send=(method,params)=>new Promise((resolve,reject)=>{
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
    fs.mkdirSync("screenshots",{recursive:true});
    if(process.argv.includes("--storage")){
      return await require("../tests/storage-browser.cjs")(call,server,()=>{ offline=true; });
    }
    if(process.argv.includes("--search") || process.argv.includes("--contact") || process.argv.includes("--international") || process.argv.includes("--headers") || process.argv.includes("--landing")){
      const navigate=async(path,expression)=>{
        let timer;
        const ready=new Promise((resolve,reject)=>{
          loaded=resolve;
          timer=setTimeout(()=>reject(Error("Navigation timeout "+(path||expression))),45000);
        });
        try{
          if(path)await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+path});
          else await call("Runtime.evaluate",{expression});
          await ready;
        }finally{clearTimeout(timer);}
      };
      if(process.argv.includes("--search"))return await require("../tests/search-browser.cjs")(call,navigate,()=>{ offline=true; });
      if(process.argv.includes("--contact"))return await require("../tests/contact-browser.cjs")(call,navigate,()=>{ offline=true; });
      if(process.argv.includes("--landing"))return await require("../tests/landing-browser.cjs")(call,navigate);
      if(process.argv.includes("--headers"))return await require("../tests/header-browser.cjs")(call,navigate);
      await require("./international.cjs")({call,navigate,disconnect:async()=>{
        await call("Network.enable");
        await call("Network.setCacheDisabled",{cacheDisabled:true});
        offline=true;
      }});
      return;
    }
    const app=process.argv.includes("--app");
    const mobileOnly=process.argv.includes("--mobile");
    const operations=process.argv.includes("--operations");
    const editor = process.argv.includes("--editor");
    const navigation=process.argv.includes("--navigation");
    const footer=process.argv.includes("--footer");
    const pickers=["pdf-toolkit","image-toolkit","spreadsheet-toolkit","word-toolkit","file-toolkit","text-toolkit","url-toolkit","color-toolkit","password-toolkit","date-time-toolkit","json-toolkit","data-converter","javascript-formatter-minifier","unix-timestamp-converter","yaml-json-converter"];
    const tools = mobileOnly ? fs.readdirSync("tools").filter(f=>f.endsWith(".html")).map(f=>path.parse(f).name)
      : [...pickers,"compose-pdf","unit-converter","id-administrative","pdf-workspace"];
    const footerPages=["home",...fs.readdirSync("categorie").map(f=>path.parse(f).name),"pdf-toolkit","compose-pdf","work","ai","privacy-policy","terms-of-use"];
    for(const [device,width,height,mobile] of app?[["app",390,844,true]]:[["desktop",1440,960,false],["tablet",820,1180,true],["mobile",390,844,true]]){
      if((mobileOnly||operations) && device!=="mobile")continue;
      await call("Emulation.setDeviceMetricsOverride",{width,height,mobile,deviceScaleFactor:1});
      for(const page of operations?pickers:mobileOnly?new Set([...footerPages,...tools]):app?["home","documenti","pdf-toolkit","compose-pdf","saved","more","search"]:footer?footerPages:navigation?pickers:editor?["compose-pdf"]:device==="tablet"?["compose-pdf",...pickers]:["home",...tools,...fs.readdirSync("categorie").map(f=>path.parse(f).name)]){
        const pathName=["home","more","saved","search"].includes(page)?"/":page==="work"?"/work/":page==="ai"?"/ai/":page==="privacy-policy"||page==="terms-of-use"?"/"+page+".html":(tools.includes(page)?"/tools/":"/categorie/")+page+".html";
        const url="http://127.0.0.1:"+server.address().port+pathName;
        const ready=new Promise(resolve=>loaded=resolve);
        await call("Page.navigate",{url});
        await ready;
        if(device==="mobile"||app){
          await call("Runtime.evaluate",{awaitPromise:true,expression:`(async()=>{
            for(let i=0;i<100 && !document.querySelector("#mobile-style")?.sheet;i++)await new Promise(r=>setTimeout(r,30));
            if(!document.querySelector("#mobile-tabs")?.offsetHeight)throw Error("Missing dock ${page}");
            if(${operations}){
              for(let i=0;i<100 && !document.querySelector(".ws-nav [aria-current]");i++)await new Promise(r=>setTimeout(r,30));
              const picker=document.querySelector(".ws-nav details");
              picker.open=true;
              const active=picker.querySelector("[aria-current]");
              if(!active?.offsetHeight)throw Error("Missing operation ${page}");
              if(active.hasAttribute("data-operation-key"))active.click();
              else picker.open=false;
              if(picker.open)throw Error("Operation menu still open ${page}");
              window.scrollTo({top:0,behavior:"instant"});
            }
          })()`});
        }
        if(app){
          await call("Runtime.evaluate",{awaitPromise:true,expression:`(async()=>{
            const nav=document.querySelector("#mobile-tabs");
            if(nav?.children.length!==4)throw Error("Missing tabs");
            if(${page==="home"}){
              if(document.querySelector("#quick-start-title,#xavert-smart-start"))throw Error("Obsolete homepage controls");
              const invite=document.querySelector(".install-card").closest("details");
              Object.defineProperty(navigator,"standalone",{configurable:true,value:true});
              dispatchEvent(new Event("pageshow"));
              if(invite.offsetHeight)throw Error("Standalone invitation");
              delete navigator.standalone;
              dispatchEvent(new Event("pageshow"));
              if(!invite.offsetHeight)throw Error("Browser invitation");
              const field=document.querySelector("#toolSearch");
              field.focus();
              Object.defineProperty(visualViewport,"height",{configurable:true,value:420});
              visualViewport.dispatchEvent(new Event("resize"));
              if(nav.offsetHeight)throw Error("Keyboard overlap");
              delete visualViewport.height;
              visualViewport.dispatchEvent(new Event("resize"));
              if(!nav.offsetHeight)throw Error("Dock not restored");
              field.blur();
            }
            if(${page==="pdf-toolkit"}){
              const filter=document.querySelector(".ws-nav input[type=search]");
              filter.value="rotate";
              filter.dispatchEvent(new Event("input"));
              const links=[...document.querySelectorAll(".ws-nav details a")];
              if(!links.some(a=>a.dataset.operationKey==="rotate" && !a.hidden) ||
                 !links.some(a=>a.hidden) ||
                 links.some(a=>a.hidden===a.textContent.toLowerCase().includes("rotate")))throw Error("Operation search");
              filter.value="";
              filter.dispatchEvent(new Event("input"));
              await window.savedTools;
              const save=document.querySelector(".xavert-save-tool");
              if(!save.offsetHeight)throw Error("Missing favorite control");
              save.click();
            }
            if(${page==="more"})nav.lastChild.click();
            if(${page==="saved"})nav.children[2].click();
            if(${page==="search"}){
              nav.children[1].click();

            }
          })()`});
        }
        if(page==="compose-pdf"){
          const {result:empty}=await call("Runtime.evaluate",{expression:`(() => {
            const add=document.querySelector(".xe-import");
            add.focus();
            return document.activeElement===add && getComputedStyle(add).outlineStyle!=="none" &&
              !document.querySelector(".xe-empty").hidden && document.querySelector("#cpExport").disabled;
          })()`});
          if(!empty.value)throw Error("Empty editor or keyboard focus "+device);
          await call("Runtime.evaluate",{expression:"("+require("./editor-fixture.cjs")+")()",awaitPromise:true});
        }
        if(app && ["home","pdf-toolkit","compose-pdf"].includes(page)){
          await call("Emulation.setTouchEmulationEnabled",{enabled:true});
          for(const [w,h] of [[844,390],[320,568],[width,height]]){
            await call("Emulation.setDeviceMetricsOverride",{width:w,height:h,mobile:true,deviceScaleFactor:1});
            const landscape=w>h;
            await call("Emulation.setSafeAreaInsetsOverride",{insets:landscape?{left:44,right:44,bottom:21}:{}});
            await call("Runtime.evaluate",{awaitPromise:true,expression:`(async()=>{
              await new Promise(r=>setTimeout(r,150));
              const dock=document.querySelector("#mobile-tabs");
              if(!dock?.offsetHeight || document.documentElement.scrollWidth>innerWidth)throw Error("Rotation ${page} ${w}");
              if(${landscape} && (dock.firstChild.getBoundingClientRect().left<44 ||
                dock.lastChild.getBoundingClientRect().bottom>innerHeight-21 ||
                document.querySelector("main").getBoundingClientRect().left<44))throw Error("Safe area ${page}");
              window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"});
              const top=dock.getBoundingClientRect().top;
              for(const el of document.querySelectorAll("main button,main input,main textarea,main output,main a,.xavert-site-footer a")){
                if(el.checkVisibility({contentVisibilityAuto:true,visibilityProperty:true}) && !el.closest("details:not([open])") && el.getBoundingClientRect().bottom>top+1)throw Error("Dock overlap ${page} ${w} "+el.outerHTML.slice(0,100));
              }
              window.scrollTo({top:0,behavior:"instant"});
            })()`});
          }
          await call("Emulation.setTouchEmulationEnabled",{enabled:false});
        }
        for(const theme of ["light","dark"]){
          const {result}=await call("Runtime.evaluate",{expression:`(async()=>{
            const mode=()=>document.documentElement.dataset.homeTheme || document.documentElement.dataset.theme;
            if(${app && page==="saved"} && !document.querySelector("#xsmart-favorites a")?.offsetHeight)throw Error("Missing favorite");
            if(mode()!=="${theme}"){
              const toggle=document.querySelector(".theme-toggle");
              if(toggle)toggle.click();else document.documentElement.dataset.theme="${theme}";
            }
            if(${app && page==="search"}){
              const field=document.querySelector("#toolSearch");
              field.value="pdf";
              field.dispatchEvent(new Event("input"));
              if(!document.querySelector(".search-result-item")?.offsetHeight)throw Error("Missing search results");
            }
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            if(mode()!=="${theme}" || document.documentElement.scrollWidth>${width})throw Error("layout or theme ${page}");
            const footer=document.querySelector(".xavert-site-footer");
            if(${mobileOnly||app}){
              const labels=[...footer.querySelectorAll("a span")];
              const originals=labels.map(el=>el.textContent);
              const check=()=>{
                for(const label of labels){
                  const link=label.closest("a");
                  if(label.scrollWidth>label.clientWidth+1 || link.scrollWidth>link.clientWidth+1 ||
                    (!label.textContent.includes(" ") && label.offsetHeight>parseFloat(getComputedStyle(label).lineHeight)+1))
                    throw Error("Footer label ${page} "+label.textContent);
                }
              };
              check();
              const translations=["Informativa sulla riservatezza","Termini e condizioni di utilizzo","Kontaktaufnahme"];
              labels.forEach((el,i)=>el.textContent=translations[i]);
              check();
              labels.forEach((el,i)=>el.textContent=originals[i]);
              const dock=document.querySelector("#mobile-tabs");
              const last=footer.getBoundingClientRect().bottom+scrollY;
              if(document.documentElement.scrollHeight-last+1<dock.offsetHeight)
                throw Error("Footer below dock at end of scroll ${page}");
              for(const summary of document.querySelectorAll(".mobile-options > summary")){
                if(!summary.offsetHeight)continue;
                summary.click();
                if(!summary.parentElement.open || document.documentElement.scrollWidth>innerWidth)
                  throw Error("Settings layout ${page} "+summary.textContent);
                summary.click();
              }
            }
            if(!footer || footer.scrollWidth>footer.clientWidth+1 || [...footer.querySelectorAll("a")].some(a=>a.getBoundingClientRect().height<44))throw Error("footer layout or targets ${page}");
            const title=document.querySelector(".ws-layout:not(.ws-wide):has(.ws-multi) .ws-nav summary")
              || document.querySelector(".ws-wide .ws-multi .op-current")
              || document.querySelector(".tool-hero h1");
            if(title && title.clientWidth<180 && title.offsetHeight>110)throw Error("Narrow title ${page}");
            if(title){
              const original=title.textContent;
              title.textContent="Immagini e contenuti multimediali";
              const {scrollHeight,clientHeight,scrollWidth,clientWidth}=title;
              title.textContent=original;
              if(scrollHeight>clientHeight || scrollWidth>clientWidth)
                throw Error(JSON.stringify({scrollHeight,clientHeight,scrollWidth,clientWidth}));
            }
            // A full-page clip would stamp the fixed dock across the middle of the document.
            if(${app||device==="mobile"||page==="compose-pdf"})return ${height};
            return Math.min(document.documentElement.scrollHeight, ${tools.includes(page)&&!pickers.includes(page)?height*2:16000});
          })()`,awaitPromise:true,returnByValue:true});
          if(!process.argv.includes("--check")){
            const {data}=await call("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip:{x:0,y:0,width,height:result.value,scale:1}});
            fs.writeFileSync(`screenshots/${page}-${operations?"operation":device}-${theme}.png`,Buffer.from(data,"base64"));
          }
          if(app && page==="home"){
            await call("Runtime.evaluate",{expression:'window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"})'});
            if(!process.argv.includes("--check")){
              const footerShot=await call("Page.captureScreenshot",{format:"png"});
              fs.writeFileSync(`screenshots/footer-app-${theme}.png`,Buffer.from(footerShot.data,"base64"));
            }
            await call("Runtime.evaluate",{expression:`(()=>{
              const labels=document.querySelectorAll(".xavert-site-footer__link span");
              ["Informativa sulla privacy","Termini e condizioni di utilizzo","Contattaci"].forEach((text,i)=>{
                labels[i].dataset.original=labels[i].textContent;
                labels[i].textContent=text;
                labels[i].style.fontSize="125%";
              });
              window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"});
              for(const label of labels){
                if(label.scrollWidth>label.clientWidth+1 ||
                   label.getBoundingClientRect().bottom>document.querySelector("#mobile-tabs").getBoundingClientRect().top)
                  throw Error("Translated footer clipped");
              }
            })()`});
            if(!process.argv.includes("--check")){
              const translated=await call("Page.captureScreenshot",{format:"png"});
              fs.writeFileSync(`screenshots/footer-translated-app-${theme}.png`,Buffer.from(translated.data,"base64"));
            }
            await call("Runtime.evaluate",{expression:`document.querySelectorAll(".xavert-site-footer__link span").forEach(label=>{
              label.textContent=label.dataset.original;
              delete label.dataset.original;
              label.style.removeProperty("font-size");
            })`});
            await call("Runtime.evaluate",{expression:'window.scrollTo({top:0,behavior:"instant"})'});
          }
        }
        if(operations){
          await call("Runtime.evaluate",{expression:`(()=>{
            const $=selector=>document.querySelector(selector);
            if(${page==="json-toolkit"}){
              $("#jsonInput").value='{"a":1}';
              $("#formatBtn").click();
              if(JSON.parse($("#jsonOutput").value).a!==1 || $("#copyMainBtn").disabled ||
                $("#downloadMainBtn").disabled)throw Error("JSON result controls");
            }
            if(${page==="password-toolkit"}){
              const input=$("#includeUppercase"), options=input.closest("details");
              options.open=true;
              input.click();
              options.open=false;
              $('.ws-nav [data-operation-key="passphrase"]').click();
              $('.ws-nav [data-operation-key="generator"]').click();
              if(input.checked)throw Error("Lost settings");
            }
            for(const control of document.querySelectorAll("main button,main textarea,main input,main a[download],main output")){
              if(!control.checkVisibility({visibilityProperty:true}) || control.closest("details:not([open])") || control.offsetHeight<20)continue;
              control.scrollIntoView({block:"end",behavior:"instant"});
              if(control.getBoundingClientRect().bottom>$("#mobile-tabs").getBoundingClientRect().top+1)
                throw Error("Dock overlap ${page} "+control.id);
            }
          })()`});
        }
        if(editor && mobile){
          await call("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:2});
          const {result:{value:point}}=await call("Runtime.evaluate",{returnByValue:true,expression:`(() => {
            const canvas=document.querySelector("#cpCanvas");
            const r=canvas.getBoundingClientRect();
            const x=r.left+r.width/4,y=r.top+r.height/4;
            if(document.elementFromPoint(x,y)!==canvas)throw Error("Obstructed preview");
            return {x,y,mm:document.querySelector("#cpX").valueAsNumber,dx:r.width/10};
          })()`});
          for(const [type,offset] of [["touchStart",0],["touchMove",1],["touchEnd",1]]){
            await call("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x:point.x+offset*point.dx,y:point.y}]});
          }
          const {result}=await call("Runtime.evaluate",{expression:'document.querySelector("#cpX").valueAsNumber'});
          const delta=result.value-point.mm;
          if(Math.abs(delta-21)>1)throw Error("Touch distance "+delta);
          console.log(device,"touch drag (expected 21 mm)",delta);
        }
      }
    }
    if(editor||navigation||operations)return;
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
