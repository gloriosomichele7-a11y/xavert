// Optional browser QA. See FASE-3E-COMPATIBILITA.md for isolated test dependencies.
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const assert=require("node:assert/strict"), pw=require("playwright");
const headers=Object.fromEntries(require("../vercel.json").headers[0].headers.map(h=>[h.key,h.value]));
const types={html:"text/html; charset=utf-8",css:"text/css",js:"text/javascript",mjs:"text/javascript",wasm:"application/wasm",svg:"image/svg+xml",png:"image/png",json:"application/json",webmanifest:"application/manifest+json"};
const server=http.createServer((req,res)=>{
  let file=new URL(req.url,"http://localhost").pathname.slice(1);
  if(process.argv.includes("--ocr") && /^qa\/(eng|fra)\.traineddata\.gz$/.test(file)){
    const name=path.basename(file);
    const dir=path.dirname(require.resolve("@tesseract.js-data/"+name.slice(0,3)));
    return res.end(fs.readFileSync(path.join(dir,"4.0.0_best_int",name)));
  }
  if(!file||file.endsWith("/"))file+="index.html";
  if(!/^(?:404.html$|assets\/|tools\/|categorie\/|index.html$|sw.js$|favicon.svg$|logo-hero.svg$|site.webmanifest$|offline.html$|(?:terms-of-use|privacy-policy).html$|(?:ai|work)\/index.html$)/.test(file))return res.writeHead(404).end();
  fs.readFile(file,(err,b)=>{
    if(err)return res.writeHead(404).end();
    res.writeHead(200,{...headers,"Content-Type":types[file.split(".").pop()]||"application/octet-stream"});
    res.end(b);
  });
});
const failures=[];
async function check(name,fn){
  try{const result=await fn();console.log(name,JSON.stringify(result??"pass"));}
  catch(e){failures.push(name);console.error(name,e.message.slice(0,320));}
}
async function pixels(page,file,resize=false){
  await page.goto("/tools/"+(resize?"resize":"convert")+"-image.html");
  await page.locator("#imageFile").setInputFiles("tests/fixtures-3e/"+file);
  await page.waitForFunction(()=>!document.querySelector("#processBtn").disabled || !!document.querySelector(".message-error"));
  const info=await page.locator("#fileInfo").textContent();
  if(/\.hei[cf]$/.test(file)){
    assert.equal(await page.locator("#processBtn").isDisabled(),true);
    assert.match(info,/HEIC\/HEIF input is temporarily unavailable/);
    return info;
  }
  if(await page.locator("#processBtn").isDisabled())throw Error(info+" "+await page.locator(".message-error").first().textContent());
  if(resize){
    await page.fill("#resizeWidth","48");await page.fill("#resizeHeight","32");
  }else await page.selectOption("#outputFormat","image/png");
  await page.click("#processBtn");
  const result=await page.locator("#preview img").evaluate(async img=>{
    await img.decode();
    const c=document.createElement("canvas"),ctx=c.getContext("2d");
    c.width=img.naturalWidth;c.height=img.naturalHeight;ctx.drawImage(img,0,0);
    const sample=f=>Array.from(ctx.getImageData(c.width*f,c.height*f,1,1).data);
    return {size:[c.width,c.height],a:sample(.25),b:sample(.75)};
  });
  assert.deepEqual(result.size,resize?[48,32]:file==="orientation.jpg"?[64,96]:[96,64]);
  if(file.startsWith("animated."))
    assert.match(info,/one frame/i);
  const close=(actual,expected)=>expected.forEach((value,i)=>assert.ok(Math.abs(actual[i]-value)<=4,actual.join(",")));
  close(result.a,[228,36,24]);
  if(file!=="alpha.png")close(result.b,[15,89,213]);
  if(file==="alpha.png"){
    assert.equal(result.a[3],128);assert.equal(result.b[3],0);
  }
  return {...result,info};
}
async function audit(page,url){
  await page.goto(url);
  await page.waitForTimeout(300);
  return page.evaluate(async details=>{
    const r=await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});
    const review=details?r.incomplete.map(rule=>[rule.id,rule.nodes.map(node=>[node.target,node.failureSummary])]):undefined;
    return {passes:r.passes.length,incomplete:r.incomplete.length,review,violations:r.violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(-150)])};
  },process.argv.includes("--details"));
}
function distance(a,b){
  const costs=Array.from({length:b.length+1},(_,i)=>i);
  for(const x of a){
    let previous=costs[0]++;
    for(let i=1;i<=b.length;i++){
      const old=costs[i];
      costs[i]=Math.min(costs[i]+1,costs[i-1]+1,previous+(x!==b[i-1]));
      previous=old;
    }
  }
  return costs[b.length];
}
async function ocr(page,language,size){
  const lines={
    ita:["La citt\u00e0 ha tre ponti.","Il treno parte alle 8:45.","Numero di pagina 12345."],
    eng:["The town has three bridges.","The train leaves at 8:45.","Page number 12345."],
    fra:["La ville a trois ponts.","Le train part \u00e0 8:45.","Num\u00e9ro de page 12345."]
  }[language];
  await page.goto("/tools/image-to-text-ocr.html");
  assert.ok(await page.isHidden("#replaceBtn"));
  assert.equal(await page.locator(".ocr-workbench .tool-card-title").count(),0);
  await page.evaluate(async({language,size,lines})=>{
    if(language!=="ita"){
      const options=window.ocrWorkerOptions;
      window.ocrWorkerOptions=k=>({...options(k),langPath:location.origin+"/qa",cacheMethod:"none"});
    }
    for(const box of document.querySelectorAll("[name=ocrLanguage]"))box.checked=box.value===language;
    const c=document.createElement("canvas"),ctx=c.getContext("2d");
    c.width=size*18;c.height=size*7;
    ctx.fillStyle="white";ctx.fillRect(0,0,c.width,c.height);
    ctx.font=size+"px Arial";ctx.fillStyle=size<20?"#555":"black";
    if(size<20)ctx.filter="blur(0.65px)";
    lines.forEach((s,i)=>ctx.fillText(s,size,(2+i*1.7)*size));
    const blob=await new Promise(r=>c.toBlob(r,size<20?"image/jpeg":"image/png",0.45));
    const dt=new DataTransfer();
    dt.items.add(new File([blob],"page."+(size<20?"jpg":"png"),{type:blob.type}));
    const input=document.querySelector("#imageInput");input.files=dt.files;
    input.dispatchEvent(new Event("change",{bubbles:true}));
  },{language,size,lines});
  await page.waitForSelector("#replaceBtn");
  await page.click("#extractBtn");
  await page.waitForFunction(()=>document.querySelector("#textOutput").value||document.querySelector(".message-error"),null,{timeout:45000});
  const actual=(await page.inputValue("#textOutput")).trim().normalize("NFC").replace(/\s+/g," ");
  if(!actual)throw Error(await page.textContent("#message"));
  if(page.viewportSize().width>=900){
    const preview=await page.locator(".ocr-preview-section").boundingBox();
    const text=await page.locator("#textOutput").boundingBox();
    assert.ok(text.height>=220 && preview.x+preview.width<=text.x+1,"Readable side-by-side OCR output");
  }
  const expected=lines.join(" "),errors=distance(expected,actual);
  if(size>=20)assert.ok(errors<=3,actual);
  return {language,size,characters:expected.length,errors,actual};
}
async function run(engine){
  const browser=await pw[engine].launch(engine==="chromium"?{channel:"msedge",args:["--disable-gpu"]}:{});
  try{
    const origin="http://127.0.0.1:"+server.address().port;
    const context=await browser.newContext({baseURL:origin,serviceWorkers:"block",locale:"en-US"});
    const external=new Set();
    await context.route("**/*",route=>{
      const u=new URL(route.request().url());
      if(u.origin===origin)return route.continue();
      external.add(u.origin);return route.abort();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(18000);
    page.on("pageerror",e=>console.log("pageerror",e.message.slice(0,130)));
    page.on("console",m=>{if(m.type()==="error")console.log("console",m.text().slice(0,120));});
    await page.goto("/");
    console.log(engine,browser.version(),await page.evaluate(()=>({
      webp:document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp"),
      dir:!!window.showDirectoryPicker,clipboard:!!navigator.clipboard?.write,dialog:!!window.HTMLDialogElement,
      bitmap:!!window.createImageBitmap,timeout:!!AbortSignal.timeout,
      deflate:(()=>{try{return !!new DecompressionStream("deflate-raw")}catch{return false}})()
    })));
    if(process.argv.includes("--layout")){
      // Check the same document after resizing, including mobile layout restoration.
      const failures=[];
      page.on("pageerror",error=>failures.push([page.url(),error.message]));
      for(const folder of ["categorie","tools"]) for(const file of fs.readdirSync(folder)){
        if(!file.endsWith(".html"))continue;
        const url="/"+folder+"/"+file;
        await page.setViewportSize({width:1366,height:640});
        await page.goto(url);
        for(const [width,height,rtl] of [[1366,640],[768,1024],[390,844],[320,640,true],[640,400],[1280,800]]){
          await page.setViewportSize({width,height});
          const result=await page.evaluate(async rtl=>{
            document.documentElement.dir=rtl?"rtl":"ltr";
            await document.fonts.ready;
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            const visible=selector=>Array.from(document.querySelectorAll(selector)).filter(e=>e.getClientRects().length);
            const cards=visible("main .grid .tool,main .op-card");
            const actions=visible("main .button-grid");
            return {
              overflow:document.documentElement.scrollWidth-innerWidth,
              cards:cards.filter(e=>e.getBoundingClientRect().bottom<=innerHeight).length,
              actionBottom:Math.round(actions[0]?.getBoundingClientRect().bottom||0),
              narrowResult:innerWidth>=960 && visible(".meta-output,.og-output").some(e=>e.offsetWidth<innerWidth/5),
              hiddenPrimary:document.querySelectorAll(".workspace-options [data-primary-action]").length
            };
          },!!rtl);
          if(result.overflow>1||result.hiddenPrimary||result.narrowResult)failures.push([url,width,result]);
          console.log(url,width,JSON.stringify(result));
          if(process.argv.includes("--shots") && [1366,768,390].includes(width) &&
             /^(foto|sviluppo|image-toolkit|image-redact-annotate|international-tax-toolkit|image-to-text-ocr|meta-tag-generator|open-graph-generator|color-palette-extractor|pdf-toolkit)\.html$/.test(file))
            await page.screenshot({path:"screenshots/v55/"+file.slice(0,-5)+"-"+width+"-after.png"});
        }
      }
      assert.deepEqual(failures,[]);
      assert.equal(external.size,0);
      return;
    }
    if(process.argv.includes("--mobile")){
      const model=engine==="webkit"?"iPhone 13":"Pixel 7";
      const mobile=await browser.newContext({...pw.devices[model],baseURL:origin,locale:"ar-EG",serviceWorkers:"block"});
      await mobile.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      const tab=await mobile.newPage();tab.setDefaultTimeout(10000);
      for(const path of ["/","/categorie/documenti.html","/tools/unit-converter.html"]){
        await tab.goto(path);
        await tab.evaluate(()=>{ document.documentElement.dir="rtl";document.documentElement.lang="ar"; });
        const dock=tab.locator("#mobile-tabs");
        await dock.waitFor();
        await dock.locator(":scope > *").last().tap();
        await tab.locator("dialog[open]").first().waitFor();
        await tab.locator("dialog[open] button").first().tap();
        await tab.waitForFunction(()=>!document.querySelector("dialog[open]"));
        const width=await tab.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
        assert.ok(width[1]<=width[0]+1,JSON.stringify(width));
        console.log(model,path,width);
      }
      return;
    }
    if(process.argv.includes("--ocr")){
      for(const lang of ["ita","eng","fra"])for(const size of [36,13])
        await check("ocr "+lang+size,()=>ocr(page,lang,size));
      assert.equal(external.size,0);return;
    }
    if(process.argv.includes("--axe")){
      await page.addInitScript({path:require.resolve("axe-core/axe.min.js")});
      for(const path of process.argv.includes("--full") ? ["/","/work/","/ai/","/404.html","/privacy-policy.html","/terms-of-use.html","/offline.html",
        ...["tools","categorie"].flatMap(dir=>fs.readdirSync(dir).filter(f=>f.endsWith(".html")).map(f=>"/"+dir+"/"+f))] : ["/","/categorie/documenti.html","/tools/convert-image.html","/tools/unit-converter.html","/tools/compose-pdf.html","/tools/image-to-text-ocr.html","/tools/storage-cleaner.html"])
        await check("axe "+path,async()=>{
          const result=await audit(page,path);
          if(result.violations.length)failures.push(path);
          return result;
        });
      return;
    }
    for(const file of ["pair.heic","sequence.heif","orientation.jpg","alpha.png","animated.gif","animated.webp","animated.png"])
      await check(file,()=>pixels(page,file));
    await check("resize",()=>pixels(page,"alpha.png",true));
    await check("unit",async()=>{
      await page.goto("/tools/unit-converter.html");
      await page.selectOption("#fromUnit","meter");await page.selectOption("#toUnit","meter");
      await page.fill("#inputValue","123456789012345");await page.click("#convertBtn");
      const value=()=>page.evaluate(()=>{
        const parts=new Intl.NumberFormat().formatToParts(12345.6);
        const symbol=type=>parts.find(p=>p.type===type)?.value;
        return document.querySelector("#resultTarget").textContent.split(" ")[0]
          .replaceAll(symbol("group")||",","").replace(symbol("decimal"),".");
      });
      assert.equal(await value(),"123456789012345");
      const convert=async(category,from,to,number)=>{
        await page.selectOption("#category",category);
        await page.selectOption("#fromUnit",from);await page.selectOption("#toUnit",to);
        await page.fill("#inputValue",number);await page.click("#convertBtn");
        return value();
      };
      assert.equal(await convert("data-storage","byte","bit","9007199254740993"),"72057594037927944");
      assert.ok((await page.textContent("#historyList")).includes("72057594037927944"));
      assert.equal(await convert("temperature","fahrenheit","celsius","32"),"0");
      assert.equal(await convert("length","mile","meter","1"),"1609.344");
      assert.equal(await convert("data-storage","kibibyte","byte","1"),"1024");
      await convert("length","meter","kilometer","1e-322");
      assert.ok(await page.locator("#copyBtn").isDisabled());
      assert.ok(await page.locator("#resultBox").isHidden());
    });
    await check("calendar",async()=>{
      await page.goto("/tools/date-time-toolkit.html");
      const results=await page.evaluate(()=>{
        const byId=id=>document.getElementById(id);
        byId("dateStart").value="2024-02-28";
        byId("dateEnd").value="2024-03-01";
        document.querySelector('[data-action="calculate-difference"]').click();
        const zone=time=>{
          byId("timezoneFrom").value="America/New_York";
          byId("timezoneTo").value="UTC";
          byId("timezoneDateTime").value="2024-"+time;
          document.querySelector('[data-action="convert-timezone"]').click();
        };
        zone("03-10T02:30");
        const gap=byId("timezoneMessage").textContent;
        zone("11-03T01:30");
        return [byId("differenceResult").textContent,gap,byId("timezoneResult").textContent];
      });
      assert.match(results[0],/Total Days\D*2/);
      assert.match(results[1],/does not exist/);
      assert.match(results[2],/Ambiguous source time/);
    });
    await check("reflow",async()=>{
      await page.setViewportSize({width:320,height:640});
      for (const url of ["/","/tools/unit-converter.html","/tools/convert-image.html"]){
        await page.goto(url);
        await page.evaluate(()=>document.documentElement.style.fontSize="200%");
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(overflow<=1,url+" overflow "+overflow);
      }
    });
    await page.setViewportSize({width:1280,height:720});
    await check("keyboard",async()=>{
      await page.goto("/categorie/documenti.html");await page.locator("#header-search").focus();
      await page.keyboard.press("Enter");await page.locator("#universal-search[open]").waitFor();
      const inside=await page.evaluate(()=>!!document.activeElement.closest("#universal-search"));
      assert.match(await page.locator("#universal-search").ariaSnapshot(),/dialog/i);
      await page.keyboard.press("Escape");await page.locator("#universal-search[open]").waitFor({state:"hidden"});
      const restored=await page.evaluate(()=>document.activeElement.id);
      assert.ok(inside);assert.equal(restored,"header-search");return {inside,restored};
    });
    assert.equal(external.size,0,Array.from(external).join(","));
  }finally{await browser.close();}
}
server.listen(0,"127.0.0.1",async()=>{
  for(const name of (process.argv[2]||"chromium,firefox,webkit").split(","))await check(name,()=>run(name));
  server.close();server.closeAllConnections();
  if(failures.length){console.error(failures);process.exitCode=1;}
});
