// Optional Edge lab checks. Run from the repository root with Playwright.
const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const site=require("../scripts/site.json");
const mode=process.argv[2];
const candidate=process.cwd();
let root=mode==="upgrade"?path.resolve(process.argv[3]):candidate;
const headers=new Map([root,candidate].map(dir=>[dir,Object.fromEntries(
  JSON.parse(fs.readFileSync(path.join(dir,"vercel.json"))).headers[0].headers.map(h=>[h.key,h.value]))]));
const types={js:"text/javascript",mjs:"text/javascript",css:"text/css",html:"text/html; charset=utf-8",svg:"image/svg+xml",png:"image/png",wasm:"application/wasm",webmanifest:"application/manifest+json",json:"application/json"};
const missing=[];
const server=http.createServer((req,res)=>{
  let file=new URL(req.url,"http://localhost").pathname.slice(1);
  if(!file || file.endsWith("/"))file+="index.html";
  if(!/^(?:assets\/|tools\/|categorie\/|(?:ai\/|work\/)?index.html$|404.html$|offline.html$|sw.js$|logo-hero.svg$|favicon.svg$|site.webmanifest$|(?:terms-of-use|privacy-policy).html$)/.test(file))return res.writeHead(404).end();
  const base=root;
  fs.readFile(path.join(base,mode==="saved"?"dist":"",file),(error,body)=>{
    if(error){missing.push(file);return res.writeHead(404).end();}
    res.writeHead(200,{...headers.get(base),"Content-Type":types[file.split(".").pop()]||"application/octet-stream",...(file==="sw.js"?{"Cache-Control":"no-cache"}:{})});
    res.end(body);
  });
});
async function upgrade(browser,baseURL){
  const ctx=await browser.newContext({baseURL});
  const page=await ctx.newPage();
  const old=fs.readFileSync(path.join(root,"sw.js"),"utf8").match(/const CACHE_NAME = "([^"]+)"/)[1];
  const next=site.cachePrefix+site.release;
  const settings={"xavert-home-theme-v1":"dark","xavert-favs-v1":JSON.stringify(["tools/merge-pdf.html"]),
    "xavert-recent-v1":JSON.stringify(["tools/format-json.html"]),
    "xavert-color-toolkit-palettes":JSON.stringify([["#ABCDEF","#123456","#445566","#FFFFFF","#000000"]])};
  await page.goto("/");
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  // Recent releases cache tools on first use. Visit the favorite before the upgrade.
  await page.goto("/tools/merge-pdf.html");
  await page.waitForSelector("#mergeTool",{state:"attached"});
  const taxPage="/tools/international-tax-toolkit.html?tool=validate&country=IT";
  if(/-v5[1234](?:-|$)/.test(old)){
    await page.goto(taxPage);
    await page.waitForSelector("#fields input");
    await page.waitForLoadState("networkidle");
  }
  await page.goto("/");
  const oldKeys=await page.evaluate(async({old,settings})=>{
    if(!(await caches.keys()).includes(old))throw Error("Expected "+old);
    for(const [key,value] of Object.entries(settings))localStorage.setItem(key,value);
    return (await (await caches.open(old)).keys()).map(r=>r.url);
  },{old,settings});
  async function check(tab){
    assert.deepEqual(await tab.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(settings)),settings);
    assert.equal(await tab.getAttribute("html","data-theme"),"dark");
    const modern = await tab.locator(".shell-saved").count();
    if (modern) await tab.click(".shell-saved");
    assert.equal(await tab.getAttribute("#xsmart-favorites a","href"),(modern ? "/" : "")+"tools/merge-pdf.html");
    assert.equal(await tab.getAttribute("#xsmart-recents a","href"),(modern ? "/" : "")+"tools/format-json.html");
  }
  await page.reload();await check(page);
  root=candidate;
  await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update();});
  async function waitForWorker(client, slot, state) {
    for(let i=0;i<600;i++){
      const ok=await client.evaluate(async({slot,state})=>{
        const registration=await navigator.serviceWorker.getRegistration();
        return registration?.[slot]?.state===state;
      },{slot,state});
      if(ok)return;
      await client.waitForTimeout(100);
    }
    throw Error("Worker state timeout: "+state);
  }
  await waitForWorker(page,"waiting","installed");
  const keys=await page.evaluate(()=>caches.keys());
  console.log("state", await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return [r.installing?.state,r.waiting?.state,r.active?.state];}));
  console.log("waiting",await page.evaluate(async()=>Promise.all((await caches.keys()).map(async key=>[key,(await (await caches.open(key)).keys()).length]))));
  assert.ok(keys.includes(old)&&keys.includes(next));
  const tab=await ctx.newPage();
  await page.close();
  await tab.goto("/favicon.svg");
  await waitForWorker(tab,"active","activated");
  await tab.waitForFunction(async key=>!(await caches.keys()).includes(key),old);
  assert.deepEqual(await tab.evaluate(()=>caches.keys()),[next]);
  await tab.goto("/");
  await check(tab);
  const urls=await tab.evaluate(async name=>(await (await caches.open(name)).keys()).map(r=>r.url),next);
  const count=urls.length;
  const lost=oldKeys.filter(url=>!urls.includes(url)&&!(/\/tools\/.*\?tool=/.test(url)&&urls.includes(url.split("?")[0])));
  console.log("active",count,"lost",lost.length,lost.slice(0,3));
  assert.equal(lost.length,0);
  await ctx.setOffline(true);
  await tab.reload();
  await check(tab);
  await tab.goto("/tools/merge-pdf.html");
  assert.ok(await tab.locator("#mergeTool").count());
  if(/-v5[1234](?:-|$)/.test(old)){
    await tab.goto(taxPage);
    assert.equal(await tab.textContent("h1"),"Tax ID");
    await tab.locator("#fields input").first().fill("RSSMRA80A01H501U");
    await tab.click("#fields button.primary");
    assert.equal(await tab.textContent("#result strong"),"RSSMRA80A01H501U");
    assert.ok(await tab.locator("#flag").evaluate(img=>img.naturalWidth>0));
  }
  console.log("Upgrade PASS",old,oldKeys.length,next,count,"settings",Object.keys(settings).length);
  await ctx.close();
}
async function vitals(browser,baseURL){
  for(const width of [1366,390])for(let n=0;n<3;n++){
    const ctx=await browser.newContext({baseURL,viewport:{width,height:844},isMobile:width===390,hasTouch:width===390});
    const page=await ctx.newPage();
    await page.addInitScript(()=>{
      window.lab={lcp:0,cls:0,events:{}};
      let first=-Infinity,last=-Infinity,sum=0;
      for(const type of ["largest-contentful-paint","layout-shift","event"]){
        new PerformanceObserver(list=>{
          for(const e of list.getEntries()){
            if(type==="largest-contentful-paint")lab.lcp=e.startTime;
            if(type==="layout-shift"&&!e.hadRecentInput){
              if(e.startTime-last>=1000||e.startTime-first>=5000){sum=0;first=e.startTime;}
              last=e.startTime;sum+=e.value;lab.cls=Math.max(lab.cls,sum);
            }
            if(type==="event"&&e.interactionId)lab.events[e.interactionId]=Math.max(lab.events[e.interactionId]||0,e.duration);
          }
        }).observe({type,buffered:true,...(type==="event"?{durationThreshold:16}:{})});
      }
    });
    await page.goto("/");
    await page.waitForTimeout(1400);
    if(width===390)await page.locator('#mobile-tabs a[href="/#search"]').tap();
    else await page.locator(".theme-toggle").click();
    await page.locator("#toolSearch").pressSequentially("pdf",{delay:140});
    await page.keyboard.press("Escape");
    await page.waitForTimeout(900);
    const metrics=await page.evaluate(()=>lab);
    assert.ok(metrics.lcp>0);
    console.log(JSON.stringify({width,...metrics}));
    await ctx.close();
  }
}
async function manifest(browser,baseURL){
  // Incognito profiles cannot install a PWA. Use a disposable regular profile.
  const ctx=await chromium.launchPersistentContext("",{channel:"msedge",baseURL});
  try {
    const page=await ctx.newPage();
    const cdp=await ctx.newCDPSession(page);
    await page.goto("/");
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    const result=await cdp.send("Page.getAppManifest");
    const parsed=JSON.parse(result.data);
    assert.deepEqual(result.errors,[]);
    assert.equal(parsed.name,"Xavert");
    assert.equal(parsed.short_name,"Xavert");
    for (const key of ["start_url","scope","id"]) assert.equal(parsed[key],"/");
    assert.equal(await page.getAttribute('meta[name="apple-mobile-web-app-title"]',"content"),parsed.name);
    const {installabilityErrors}=await cdp.send("Page.getInstallabilityErrors");
    console.log("Fresh profile",parsed.name,parsed.short_name,installabilityErrors);
    assert.deepEqual(installabilityErrors,[]);
  } finally {await ctx.close();}
}
async function main(){
  const browser=await chromium.launch({channel:"msedge",args:["--disable-gpu"]});
  try {
    const run={upgrade,vitals,review,saved,manifest}[mode];
    await run(browser,"http://127.0.0.1:"+server.address().port);
  } finally {if(missing.length)console.log("Missing",missing);await browser.close();}
}
server.listen(0,"127.0.0.1",()=>main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close()));

async function review(browser,baseURL){
  const ctx=await browser.newContext({baseURL,serviceWorkers:"block",viewport:{width:1366,height:900}});
  const page=await ctx.newPage();
  await page.addInitScript({path:require.resolve("axe-core/axe.min.js")});
  // A missing theme script must not stop page initialization or the skip link.
  await page.route("**/assets/js/theme.js",route=>route.abort(),{times:1});
  await page.goto("/tools/data-converter.html?tool=xlsxcsv");
  await page.locator("body.xavert-ready").waitFor();
  assert.equal(await page.locator(".xavert-skip-link").getAttribute("href"),"#"+await page.locator("main").getAttribute("id"));
  assert.equal(await page.locator(".site-header").count(),0);
  for(const [name,id] of [["zip-manager","zipFiles"],["bulk-rename","renameFiles"]]){
    await page.goto("/tools/"+name+".html");
    await page.setInputFiles("#"+id,{name:"sample.txt",mimeType:"text/plain",buffer:Buffer.from("synthetic")});
    await page.waitForSelector(".file-list tbody td");
    const result=await page.evaluate(async()=>{
      const r=await axe.run({runOnly:["th-has-data-cells"]});
      return [r.passes.length,r.incomplete.length,r.violations.length];
    });
    console.log(name,result);
    assert.deepEqual(result,[1,0,0]);
  }
  for(const url of ["/work/","/ai/","/tools/compose-pdf.html","/tools/image-to-text-ocr.html"]){
    for(const theme of ["light","dark"]){
      await page.goto(url);
      if(await page.getAttribute("html","data-theme")!==theme)await page.click(".theme-toggle");
      await page.waitForTimeout(450);
      if(url.includes("compose")){
        await page.getByRole("button",{name:"Zoom out",exact:true}).first().waitFor({state:"attached"});
        const zoom=await page.locator("#xeMinus,#xePlus").evaluateAll(els=>els.map(e=>[e.textContent,e.getAttribute("aria-label")]));
        assert.deepEqual(zoom,[["−","Zoom out"],["+","Zoom in"]]);
      }
      const samples=await page.evaluate(async()=>{
        // Expose the entire scroller so offscreen rows are sampled over their own background.
        const list=document.querySelector(".ws-nav details>div:last-child");
        if(list) list.style.maxHeight="none";
        const result=await axe.run({runOnly:["color-contrast"]});
        const nodes=result.incomplete.flatMap(r=>r.nodes.map(n=>n.target[0]));
        const title=document.querySelector("#work-title, #ai-title");
        if(title){
          const selector="#"+title.id;
          nodes.push(selector);
          // The back arrow is a separate foreground inside the heading.
          // Preserve its layout while exposing the background for both samples.
          const icon=title.querySelector(".shell-back svg");
          nodes.push(selector+" .shell-back svg");
          icon.style.visibility="hidden";
        }
        if(document.querySelector("#xePlus"))nodes.push("#xePlus");
        const rows=[];
        for(const selector of new Set(nodes)){
          const node=document.querySelector(selector);
          const css=getComputedStyle(node);
          let rect=node.getBoundingClientRect();
          if (node.matches(".ws-nav a,.ws-nav strong")) {
            // Exclude the SVG. Only pixels behind the label measure text contrast.
            const range=document.createRange();
            range.selectNodeContents(node.lastChild);
            rect=range.getBoundingClientRect();
          }
          const icon=node.matches(".shell-back svg");
          rows.push({selector,color:icon?css.stroke:css.color,rect:[rect.left,rect.top,rect.right,rect.bottom],
            threshold:icon || parseFloat(css.fontSize)>=(Number(css.fontWeight)>=700?18.67:24)?3:4.5});
          node.style.webkitTextFillColor="transparent";
        }
        return rows;
      });
      const png=await page.screenshot({fullPage:true,animations:"disabled"});
      const ratios=await page.evaluate(async({data,samples})=>{
        const img=new Image();img.src="data:image/png;base64,"+data;await img.decode();
        const canvas=document.createElement("canvas");
        canvas.width=img.width;canvas.height=img.height;
        const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0);
        const lum=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
          .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
        return samples.map(({selector,color,rect,threshold})=>{
          const fg=lum(color.match(/\d+/g).map(Number));
          const [l,t,r,b]=rect;
          let ratio=Infinity;
          for(let x=l+3;x<r-2;x+=4)for(let y=t+3;y<b-2;y+=4){
            const bg=lum(Array.from(ctx.getImageData(x,y,1,1).data));
            ratio=Math.min(ratio,(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05));
          }
          return {selector,threshold,ratio:+ratio.toFixed(3)};
        });
      },{data:png.toString("base64"),samples});
      console.log(url,theme,ratios.length,Math.min(...ratios.map(r=>r.ratio)));
      for(const row of ratios.filter(r=>/^#(work|ai)-title/.test(r.selector)))
        console.log(theme,row.selector,row.ratio,row.threshold);
      assert.deepEqual(ratios.filter(r=>!Number.isFinite(r.ratio)||r.ratio<r.threshold),[]);
    }
  }
  await ctx.close();
}

async function saved(browser,baseURL) {
  const ctx=await browser.newContext({baseURL,viewport:{width:1366,height:850}});
  const page=await ctx.newPage();
  const panel=page.locator("#saved-tools");
  const star=page.locator(".xavert-save-tool");
  await page.goto("/");
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  await page.click(".shell-saved");
  assert.match(await panel.innerText(),/Select the star/);
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>document.activeElement.matches(".shell-saved"));
  await page.goto("/tools/merge-pdf.html");
  await star.click();
  await page.goto("/tools/markdown-editor.html");
  await star.click();
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector(".xavert-save-tool[aria-pressed=true]");
  await page.fill("main textarea","draft");
  for (const theme of ["light","dark"]) {
    if (await page.getAttribute("html","data-theme")!==theme) await page.click(".theme-toggle");
    await page.click(".shell-saved");
    assert.equal(await panel.locator("#xsmart-favorites a").count(),2);
    if (!process.argv.includes("--check")) await page.screenshot({path:"screenshots/saved-desktop-"+theme+".png"});
    await page.keyboard.press("Escape");
  }
  await page.setViewportSize({width:320,height:700});
  await page.evaluate(()=>document.documentElement.dir="rtl");
  await page.click("#mobile-tabs :nth-child(3)");
  await panel.locator("#xsmart-favorites button").first().click();
  assert.equal(await star.getAttribute("aria-pressed"),"false");
  assert.equal(await panel.locator("#xsmart-recents a").count(),2);
  assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth));
  let prompted=false;
  page.once("dialog", dialog=>{prompted=true;return dialog.dismiss();});
  await panel.locator("#xsmart-favorites a").click();
  assert.ok(prompted);
  assert.equal(await page.inputValue("main textarea"),"draft");
  await panel.locator(".clear-recent").click();
  assert.equal(await panel.locator("#xsmart-recents a").count(),0);
  page.once("dialog",dialog=>dialog.accept());
  await panel.locator("#xsmart-favorites a").click();
  await page.waitForURL("**/tools/merge-pdf.html");
  await page.waitForSelector(".xavert-save-tool[aria-pressed=true]");
  await ctx.close();
  console.log("Saved PASS on dist, offline, RTL, editor protection and focus");
}
