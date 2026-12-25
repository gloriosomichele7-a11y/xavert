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
  disconnect();
  await visit("/categorie/foto.html");
  await visit(path);
  const fixture = async ()=>{
    const $=id=>document.getElementById(id);
    const check=(v,m)=>{if(!v)throw Error(m+" / "+$("status").textContent+" / "+$("category").textContent);};
    const choose=(id,value)=>{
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
    const data=[a,file(a,"Lake copy.png","image/png"),await photo("Lake edit.png",0,12),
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
    choose("category","Possible blur");
    check($("list").textContent.includes("Plain.png"),"flat false positive");
    choose("category","All files");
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
    boxes()[0].click();
    check(boxes()[1].disabled,"last copy");
    choose("minimum",0);
    choose("category","Large files");
    check(boxes().length===8 && boxes().filter(b=>b.checked).length===1 && boxes().find(b=>b.value==="1").disabled,"overlap");
    choose("kind","Videos");
    check(boxes().length===1 && $("list").querySelector("video"),"video");
    boxes()[0].click();
    $("review").click();
    check(boxes().length===2 && !$("save").hidden,"review");
    let exported;
    const click=HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click=function(){exported=this.href;};
    $("save").click();
    HTMLAnchorElement.prototype.click=click;
    const content=await (await fetch(exported)).text();
    check(content.includes("Clip.mp4") && content.includes("Lake.png") && !content.includes("copy"),"export");
    $("clear").click();
    choose("kind","All types");
    choose("category","Unchecked");
    check(boxes().length===1,"decode fallback");
    choose("category","Possible screenshots");
    check(boxes().length===1,"name heuristic");
    choose("category","Similar photos");
    check(boxes().length===3 && $("list").querySelectorAll("strong").length===1,"rotation and edit");
    choose("threshold",0);
    check($("distance").textContent==="0 / 64 bits" && boxes().length>=2,"rotation under strict threshold");
    choose("threshold",6);
    check(JSON.stringify(localStorage)===before,"storage");
    check(!performance.getEntriesByType("resource").some(r=>/^https?:/.test(r.name)&&!r.name.startsWith(location.origin+"/")),"remote request");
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
  await evaluate(`(async()=>{
    const url=document.querySelector("#list img").src;
    document.getElementById("reset").click();
    if(await fetch(url).then(()=>true,()=>false))throw Error("preview retained");
    document.querySelector("#mobile-tabs button").click();
    if(!document.getElementById("mobile-more").open)throw Error("mobile menu");
    document.querySelector("#mobile-more form button").click();
    document.querySelector('#mobile-tabs a[href="/#search"]').click();
  })()`);
  await new Promise(resolve=>setTimeout(resolve,900));
  if(!await evaluate('location.hash==="#search" && !!document.getElementById("toolSearch")')) throw Error("offline mobile search");
  console.log("PASS storage");
};
