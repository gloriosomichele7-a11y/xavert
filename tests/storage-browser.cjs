/* Run with node scripts/screenshots.cjs --storage */
module.exports = async (call,server,disconnect)=>{
  const evaluate = async expression=>(await call("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true})).result.value;
  const visit = async path=>{
    await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+path});
    for(let i=0;i<100;i++){
      await new Promise(resolve=>setTimeout(resolve,100));
      if(await evaluate('location.pathname==='+JSON.stringify(path)+' && document.readyState==="complete"'))return;
    }
    throw Error("Navigation "+path);
  };
  const path="/tools/storage-cleaner.html";
  await visit(path);
  await evaluate("navigator.serviceWorker.ready.then(()=>true)");
  await evaluate(`navigator.serviceWorker.ready.then(registration=>new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    channel.port1.onmessage=e=>e.data.ok ? resolve(true) : reject(Error("Offline preparation"));
    registration.active.postMessage("prepare",[channel.port2]);
  }))`);
  disconnect();
  await visit("/categorie/foto.html");
  await visit(path);
  const fixture = async ()=>{
    const $=id=>document.getElementById(id);
    const check=(v,m)=>{if(!v)throw Error(m+" / "+$("status").textContent+" / "+$("category").textContent);};
    const choose=(id,value)=>{
      if(id==="category") return document.querySelector('[data-category="'+value+'"]').click();
      $(id).value=value;
      $(id).dispatchEvent(new Event("change",{bubbles:true}));
    };
    const load=files=>{
      const dataTransfer=new DataTransfer();
      files.forEach(f=>dataTransfer.items.add(f));
      $("drop").dispatchEvent(new DragEvent("drop",{dataTransfer}));
    };
    const finish=async()=>{
      for(let i=0;i<500 && $("results").hidden;i++)await new Promise(r=>setTimeout(r,15));
      check(!$("results").hidden,"results");
    };
    const file=(bytes,name,type="")=>new File([bytes],name,{type,lastModified:1704067200000});
    const photo=async(name,rotation,shift)=>{
      const c=document.createElement("canvas");
      c.width=480;c.height=480;
      const ctx=c.getContext("2d");
      ctx.translate(240,240);
      ctx.rotate(rotation);
      ctx.fillStyle="#a9e3fa";ctx.fillRect(-240,-240,480,480);
      ctx.fillStyle="#ffb747";ctx.beginPath();ctx.arc(95+shift,-110,53,0,Math.PI*2);ctx.fill();
      for(const [x,y,color] of [[-90,-80,"#356599"],[130,0,"#467bbb"],[-160,60,"#123957"]]){
        ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+290,250);ctx.lineTo(x-290,250);ctx.fill();
      }
      return file(await new Promise(resolve=>c.toBlob(resolve)),name,"image/png");
    };
    const a=await photo("Lake.png",0,0);
    const canvas=document.createElement("canvas");
    const stream=canvas.captureStream(10);
    const recorder=new MediaRecorder(stream,{mimeType:"video/webm"});
    const recorded=new Promise(resolve=>recorder.ondataavailable=e=>resolve(e.data));
    recorder.start();
    canvas.getContext("2d").fillRect(0,0,300,150);
    await new Promise(resolve=>setTimeout(resolve,300));
    recorder.stop();
    const video=file(await recorded,"Movie.webm","video/webm");
    stream.getTracks().forEach(track=>track.stop());
    const flat=file(await new Promise(resolve=>canvas.toBlob(resolve)),"Plain.png","image/png");
    const data=[a,file(a,"Lake copy.png","image/png"),await photo("湖-אב-بحيرة-"+"ü".repeat(90)+".png",0,12),
      await photo("Lake rotated.png",Math.PI/2,0),file("abc","same"),file("def","same"),
      file("invalid","Screenshot.heic","image/heic"),file(new Uint8Array(1200000),"Clip.mp4","video/mp4")];
    const before=JSON.stringify(localStorage);
    const header=new DataView(new ArrayBuffer(24));
    header.setUint32(0,0x89504e47);
    header.setUint32(16,12000);
    header.setUint32(20,12000);
    load([file(header,"Oversized.png","image/png")]);
    await finish();
    check($("list").textContent.includes("Over 32 MP"),"dimension guard");
    load(Array.from({length:26},(_,i)=>file("x","sample-"+i)));
    await finish();
    check(document.querySelectorAll("#list article").length===24,"page cap");
    $("more").click();
    check(document.querySelectorAll("#list article").length===2,"second page");
    $("previous").click();
    check($("previous").hidden,"back");
    const transfer=new DataTransfer();
    for (const item of [flat,video]) transfer.items.add(item);
    $("files").files=transfer.files;
    $("files").dispatchEvent(new Event("change"));
    await finish();
    choose("category","blur");
    check($("list").textContent.includes("Plain.png"),"flat false positive");
    choose("category","all");
    const player=$("list").querySelector("video");
    player.muted=true;
    await player.play();
    check(player.videoWidth===300,"WebM playback");
    load(Array(501).fill(a));
    check($("status").textContent.includes("500"),"batch cap");
    const big=file(new Uint8Array(12*1024*1024),"large.bin");
    load([big,big]);
    $("cancel").click();
    check($("results").hidden && $("status").textContent.includes("canceled"),"cancel");
    let start=performance.now();
    load([big,big]);
    await finish();
    check($("summary").textContent.startsWith("12.58 MB"),"chunk check");
    const elapsed=performance.now()-start;
    start=performance.now();
    load(data);
    await finish();
    const scan=performance.now()-start;
    const boxes=()=>Array.from(document.querySelectorAll("#list input"));
    check(boxes().length===2 && $("stats").textContent.includes("Imported 8"),"exact only");
    const exactCard=document.querySelector("[data-category=exact]");
    check(exactCard.querySelector("small").textContent.startsWith("2 · ") && $("summary").textContent.startsWith((a.size/1000).toLocaleString("en-US",{maximumFractionDigits:2})+" KB"),"candidate count and recoverable size");
    boxes()[0].click();
    check(boxes()[1].disabled,"last copy");
    choose("minimum",0);
    choose("category","large");
    check(boxes().length===8 && boxes().filter(b=>b.checked).length===1 && boxes().find(b=>b.value==="1").disabled,"overlap");
    choose("kind","video");
    check(boxes().length===1 && $("list").querySelector("video"),"video");
    boxes()[0].click();
    $("review").click();
    check(boxes().length===2 && !$("save").hidden,"review");
    let exported;
    const click=HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click=function(){exported=this.href;};
    $("save").click();
    const txt=exported;
    exported=null;
    $("pdf").click();
    for(let i=0;i<100 && !exported;i++)await new Promise(r=>setTimeout(r,20));
    check(exported,"PDF "+$("exportStatus").textContent);
    const pdf=await (await fetch(exported)).text();
    check(pdf.startsWith("%PDF") && (pdf.match(/\/Subtype \/Image/g)||[]).length===3,"two labels and one thumbnail");
    exported=txt;
    HTMLAnchorElement.prototype.click=click;
    const content=await (await fetch(exported)).text();
    check(content.includes("Clip.mp4") && content.includes("Lake.png") && !content.includes("copy"),"export");
    $("clear").click();
    choose("kind","all");
    choose("category","unchecked");
    check(boxes().length===1,"decode fallback");
    choose("kind","video");
    check(!document.querySelector('[data-category="unchecked"]') &&
      document.querySelector('[data-category="all"][aria-pressed=true]'),"clear filtered unchecked card");
    choose("kind","all");
    check(document.querySelector('[data-category="unchecked"] small').textContent.startsWith("1 "), "restore unchecked count");
    choose("category","screenshots");
    check(boxes().length===1,"name heuristic");
    choose("category","similar");
    check(boxes().length===3 && $("list").querySelectorAll("strong").length===1,"rotation and edit");
    document.querySelector(".preview").click();
    check($("zoom").open && $("photos").querySelectorAll("img").length===2,"comparison");
    check(document.activeElement===$("zoom").querySelector("button"),"dialog focus");
    await Promise.all([...$("photos").querySelectorAll("img")].map(img=>img.decode()));
    check($("photos").querySelector("img").naturalWidth===480,"original resolution");
    $("photos").querySelector("button").click();
    check($("photos").lastElementChild.hidden,"single enlarged photo");
    $("zoom").close();
    choose("preset","12");
    check($("threshold").value==="12","flexible");
    choose("threshold",0);
    check($("distance").textContent==="0 / 64 bits" && boxes().length>=2,"rotation under strict threshold");
    choose("threshold",6);
    check(JSON.stringify(localStorage)===before,"storage");
    check(!performance.getEntriesByType("resource").some(r=>/^https?:/.test(r.name)&&!r.name.startsWith(location.origin+"/")),"remote request");
    window.translateFixture=async(lang,label)=>{
      document.documentElement.lang=lang;
      document.documentElement.dir=["ar","he"].includes(lang)?"rtl":"ltr";
      const rename=()=>{
        for(const el of document.querySelectorAll("#cleaner :is(option,button,span,small,p,summary,h2,h3,label,strong),footer span")){
          if(!el.translate) continue;
          for(const text of el.childNodes)if(text.nodeType===3 && text.data.trim())text.data=label;
        }
      };
      rename();
      check($("kind").options[1].textContent===label && $("kind").options[1].value==="image",lang+" stable option");
      const observer=new MutationObserver(rename);
      observer.observe($("results"),{childList:true,subtree:true});
      const tick=()=>new Promise(r=>setTimeout(r,0));
      choose("category","videos");await tick();
      check(boxes().length===1 && $("list").querySelector("video"),lang+" videos");
      choose("kind","image");await tick();
      check(!boxes().length,lang+" image");
      choose("category","all");await tick();
      check(boxes().length===5,lang+" all");
      choose("order","name");await tick();
      choose("category","exact");await tick();
      boxes()[0].click();await tick();
      check(boxes()[1].disabled && $("list").querySelector("bdi").textContent.includes("Lake"),lang+" protection");
      $("review").click();await tick();
      check(boxes().length===1 && !$("pdf").hidden,lang+" cleanup");
      $("clear").click();await tick();
      choose("kind","other");await tick();
      choose("category","all");await tick();
      check(boxes().length===2,lang+" other");
      choose("kind","all");await tick();
      choose("category","similar");await tick();
      check(boxes().length===3 && document.querySelector("[data-category=similar]").ariaPressed==="true",lang+" similar");
      observer.disconnect();
      $("filters").querySelector("details").open=true;
      for(const el of document.querySelectorAll("#cleaner, #category, #list, footer, #cleaner button, #cleaner article")){
        check(el.scrollWidth<=el.clientWidth+2,lang+" overflow "+el.tagName+" "+el.id);
      }
      check(document.documentElement.scrollWidth<=innerWidth,lang+" page");
    };
    return {elapsed,scan};
  };
  console.log("Offline checks passed (ms)",await evaluate("("+fixture+")()"));
  for(const [theme,width,height] of [["light",1280,1080],["dark",390,844],["rtl",320,720]]){
    await call("Emulation.setDeviceMetricsOverride",{width,height,mobile:width<600,deviceScaleFactor:1});
    await evaluate(theme==="rtl"?'document.documentElement.dir="rtl"':'document.documentElement.dataset.theme="'+theme+'"');
    await evaluate('document.getElementById("'+(width<600?"filters":"results")+'").scrollIntoView({behavior:"instant"}); new Promise(r=>setTimeout(r,450))');
    if(await evaluate('document.documentElement.scrollWidth>innerWidth || document.getElementById("list").scrollWidth>document.getElementById("list").clientWidth+1'))throw Error("Overflow "+theme);
    if(theme!=="rtl"){
      const shot=await call("Page.captureScreenshot",{format:"png"});
      require("node:fs").writeFileSync("screenshots/storage-"+theme+".png",Buffer.from(shot.data,"base64"));
    }
  }
  const samples={hi:"परिणामों की समीक्षा करें",ru:"Проверить результаты",it:"Rivedi i risultati",fr:"Examiner les résultats",es:"Revisar resultados",de:"Speicherplatzüberprüfungsergebnisse",pt:"Rever resultados",zh:"查看检查结果",ja:"検査結果を確認する",ar:"مراجعة النتائج",he:"סקירת תוצאות"};
  for(const [width,zoom] of [[1280,1],[320,1],[1280,2]]){
    await call("Emulation.setDeviceMetricsOverride",{width,height:900,mobile:width<600,deviceScaleFactor:1});
    await evaluate("document.body.style.zoom="+zoom);
    for(const [lang,label] of Object.entries(samples)){
      await evaluate("translateFixture("+JSON.stringify(lang)+","+JSON.stringify(label+" "+label)+")");
    }
  }
  await evaluate("document.body.style.zoom=1");
  await call("Emulation.setDeviceMetricsOverride",{width:320,height:720,mobile:true,deviceScaleFactor:1});
  await evaluate(`(async()=>{
    const url=document.querySelector("#list img").src;
    document.getElementById("reset").click();
    if(await fetch(url).then(()=>true,()=>false))throw Error("preview retained");
    document.querySelector("#mobile-tabs button").click();
    if(!document.getElementById("mobile-more").open)throw Error("mobile menu");
    document.querySelector("#mobile-more form button").click();
    document.querySelector('#mobile-tabs a[href="/#search"]').click();
  })()`);
  if(!await evaluate(`(async()=>{
    const field=document.querySelector("#universal-search[open] input");
    if(!field || document.activeElement!==field || !location.pathname.endsWith("/storage-cleaner.html"))return false;
    field.value="duplicate files";
    field.dispatchEvent(new Event("input",{bubbles:true}));
    for(let i=0;i<100&&!document.querySelector("#header-results a");i++)
      await new Promise(resolve=>setTimeout(resolve,50));
    return document.querySelector("#header-results a")?.pathname===location.pathname;
  })()`)) throw Error("offline mobile search");
  console.log("PASS storage");
};
