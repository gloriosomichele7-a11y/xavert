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
  fs.readFile(path.join(base,file),(error,body)=>{
    if(error){missing.push(file);return res.writeHead(404).end();}
    res.writeHead(200,{...headers.get(base),"Content-Type":types[file.split(".").pop()]||"application/octet-stream",...(file==="sw.js"?{"Cache-Control":"no-cache"}:{})});
    res.end(body);
  });
});
async function upgrade(browser,baseURL){
  const ctx=await browser.newContext({baseURL});
  const page=await ctx.newPage();
  const old="xavert-shell-20261226-v36",next=site.cachePrefix+site.release;
  const settings={"xavert-home-theme-v1":"dark","xavert-favs-v1":JSON.stringify(["tools/merge-pdf.html"]),
    "xavert-recent-v1":JSON.stringify(["tools/format-json.html"]),
    "xavert-color-toolkit-palettes":JSON.stringify([["#ABCDEF","#123456","#445566","#FFFFFF","#000000"]])};
  await page.goto("/");
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  const oldKeys=await page.evaluate(async({old,settings})=>{
    if(!(await caches.keys()).includes(old))throw Error("Expected v36");
    for(const [key,value] of Object.entries(settings))localStorage.setItem(key,value);
    return (await (await caches.open(old)).keys()).map(r=>r.url);
  },{old,settings});
  async function check(tab){
    assert.deepEqual(await tab.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(settings)),settings);
    assert.equal(await tab.getAttribute("html","data-theme"),"dark");
    assert.equal(await tab.getAttribute("#xsmart-favorites a","href"),"tools/merge-pdf.html");
    assert.equal(await tab.getAttribute("#xsmart-recents a","href"),"tools/format-json.html");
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
async function main(){
  const browser=await chromium.launch({channel:"msedge",args:["--disable-gpu"]});
  try {
    const run={upgrade,vitals,review}[mode];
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
  for(const url of ["/work/","/ai/","/tools/agenda-assistiti.html","/tools/compose-pdf.html","/tools/image-to-text-ocr.html"]){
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
        const result=await axe.run({runOnly:["color-contrast"]});
        const nodes=result.incomplete.flatMap(r=>r.nodes.map(n=>n.target[0]));
        if(document.querySelector("#xePlus"))nodes.push("#xePlus");
        const rows=[];
        for(const selector of new Set(nodes)){
          const node=document.querySelector(selector);
          const css=getComputedStyle(node);
          const rect=node.getBoundingClientRect();
          rows.push({selector,color:css.color,rect:[rect.left,rect.top,rect.right,rect.bottom],
            threshold:parseFloat(css.fontSize)>=(Number(css.fontWeight)>=700?18.67:24)?3:4.5});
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
      assert.deepEqual(ratios.filter(r=>!Number.isFinite(r.ratio)||r.ratio<r.threshold),[]);
    }
  }
  await ctx.close();
}
