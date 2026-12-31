"use strict";

const PdfCompose = (() => {
  const papers = { A4:[210,297], A3:[297,420], A5:[148,210], Letter:[215.9,279.4], Legal:[215.9,355.6] };
  const maxItems = 80;
  const maxBytes = 48 * 1024 ** 2;
  const maxPixels = 12000000;
  const emptyCrop = { l:0, r:0, t:0, b:0 };
  const radians = i => i.angle * Math.PI / 180;
  const round = x => Math.round(x * 10000) / 10000;

  function check(condition, message = "Invalid or unsupported file.") {
    if (!condition) throw new Error(message);
  }

  function bounds(i) {
    const c = Math.abs(Math.cos(radians(i))), s = Math.abs(Math.sin(radians(i)));
    return [i.w*c + i.h*s, i.h*c + i.w*s];
  }

  function validate(i) {
    check([i.w,i.h].every(n => n >= 0.01 && n <= 5000) &&
      [i.x,i.y].every(n => Math.abs(n) <= 5000) && Math.abs(i.angle) <= 360,
      "Check dimensions (0.01–5000 mm), coordinates (±5000 mm) and angle (±360°).");
  }

  function crop(i, margins) {
    const next = {...i, ...margins};
    check([next.l,next.r,next.t,next.b].every(n => n >= 0) &&
      next.l + next.r <= 99 && next.t + next.b <= 99, "Keep at least 1% on each axis.");
    // Keep source points fixed on the sheet as the visible box changes.
    const sx=i.w/(100-i.l-i.r), sy=i.h/(100-i.t-i.b);
    next.w=i.w*(100-next.l-next.r)/(100-i.l-i.r);
    next.h=i.h*(100-next.t-next.b)/(100-i.t-i.b);
    const dx=(next.l-i.l-next.r+i.r)*sx/2;
    const dy=(next.t-i.t-next.b+i.b)*sy/2;
    const c=Math.cos(radians(i)), s=Math.sin(radians(i));
    next.x+=(i.w-next.w)/2+c*dx-s*dy;
    next.y+=(i.h-next.h)/2+s*dx+c*dy;
    validate(next);
    return next;
  }

  function trim({data,width,height}) {
    let l=width, t=height, r=-1, b=-1;
    for (let y=0, p=0; y<height; y++) {
      for (let x=0; x<width; x++, p+=4) {
        if ((255-Math.min(data[p],data[p+1],data[p+2]))*data[p+3] <= 12*255) continue;
        l=Math.min(l,x); r=Math.max(r,x); t=Math.min(t,y); b=Math.max(b,y);
      }
    }
    check(r>=0, "No visible content found.");
    const percent = (n,size) => Math.floor(10000*Math.max(0,n-2)/size)/100;
    return {l:percent(l,width),r:percent(width-r-1,width),t:percent(t,height),b:percent(height-b-1,height)};
  }

  function layout(items, count, width, height, first=0) {
    check(Number.isInteger(count) && count>=1 && count<=16, "Choose 1 to 16 items per sheet.");
    // Choose the grid with the largest printed area for each group.
    const result=[];
    for (let start=0; start<items.length; start+=count) {
      const group=items.slice(start,start+count);
      let best=-1, placed;
      for (let cols=1; cols<=group.length; cols++) {
        const cw=width/cols, ch=height/Math.ceil(group.length/cols);
        let area=0;
        const trial=group.map((i,k) => {
          const [bw,bh]=bounds(i);
          const scale=Math.min(cw/bw,ch/bh)*0.94;
          const w=i.w*scale, h=i.h*scale;
          area+=w*h;
          return {...i,w,h,x:(k%cols+0.5)*cw-w/2,y:(Math.floor(k/cols)+0.5)*ch-h/2,
            sheet:first+start/count};
        });
        if (area>best) { best=area; placed=trial; }
      }
      placed.forEach(validate);
      result.push(...placed);
    }
    return result;
  }

  // Read dimensions before asking the browser to allocate decoded pixels.
  function identify(bytes) {
    const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
    check(bytes.length>=24);
    if (v.getUint32(0)===0x25504446 && bytes[4]===45) {
      const trailer=new TextDecoder().decode(bytes.subarray(-4096));
      check(/startxref\s+\d+\s+%%EOF/.test(trailer),"Invalid or truncated PDF trailer.");
      return "pdf";
    }
    function image(type,w,h) {
      check(w && h && w*h<=maxPixels && Math.max(w,h)<=8192, "Image limit: 12 MP and 8192 px per side.");
      return type;
    }
    if (v.getUint32(0)===0x89504e47 && v.getUint32(4)===0x0d0a1a0a) {
      check(v.getUint32(8)===13 && v.getUint32(12)===0x49484452);
      image("png",v.getUint32(16),v.getUint32(20));
      let pixels=false;
      for (let offset=33; offset+12<=bytes.length;) {
        const size=v.getUint32(offset), chunk=v.getUint32(offset+4);
        offset+=size+12;
        check(offset<=bytes.length,"Truncated PNG chunk.");
        check(chunk!==0x6163544c,"Animated PNG is unsupported. Choose a still image.");
        if (chunk===0x49444154 && size) pixels=true;
        if (chunk===0x49454e44 && pixels && !size) return "png";
      }
      throw new Error("Incomplete PNG image.");
    }
    check(v.getUint16(0)===0xffd8);
    let p=2;
    while (p+9<bytes.length) {
      check(bytes[p++]===255);
      while (bytes[p]===255) p++;
      check(p+3<=bytes.length);
      const marker=bytes[p++];
      const length=v.getUint16(p);
      check(length>=2 && p+length<=bytes.length && marker!==0xda);
      if ([192,193,194].includes(marker)) {
        check(length>=8);
        return image("jpg",v.getUint16(p+5),v.getUint16(p+3));
      }
      p+=length;
    }
    throw new Error("Missing JPEG dimensions.");
  }

  function preview(w,h) {
    check(Number.isFinite(w+h) && Math.min(w,h)>0 && Math.max(w,h)/Math.min(w,h)<=100,
      "Invalid page dimensions or extreme aspect ratio.");
    const canvas=document.createElement("canvas");
    const scale=Math.min(1100/Math.max(w,h),Math.sqrt(650000/(w*h)));
    canvas.width=Math.round(w*scale);
    canvas.height=Math.round(h*scale);
    return canvas;
  }

  function active(signal) {
    check(!signal.aborted,"Operation cancelled.");
  }

  async function decodeImage(source,type) {
    // Decode the validated format even when a file picker supplied the wrong MIME type.
    const file=source.slice(0,source.size,type==="png" ? "image/png" : "image/jpeg");
    if (typeof createImageBitmap==="function") {
      try { return await createImageBitmap(file); }
      catch (error) {
        if (error.name!=="NotSupportedError") throw error;
      }
    }
    // Older WebKit exposes image decoding without ImageBitmap.
    const url=URL.createObjectURL(file);
    try {
      const img=new Image();
      img.src=url;
      await img.decode();
      return img;
    } finally { URL.revokeObjectURL(url); }
  }

  async function readFile(file, remaining, renderer, signal, pending) {
    let bytes=new Uint8Array(await file.arrayBuffer());
    active(signal);
    const type=identify(bytes);
    if (type!=="pdf") {
      bytes=null;
      const bitmap=await decodeImage(file,type);
      try {
        active(signal);
        const {width:w,height:h}=bitmap;
        check(w*h<=maxPixels && Math.max(w,h)<=8192);
        const canvas=preview(w,h);
        pending.add(canvas);
        canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
        return [{canvas,w,h,file,type,name:file.name}];
      } finally { bitmap.close?.(); }
    }
    const pdfjs=await renderer();
    active(signal);
    const task=pdfjs.getDocument({...window.__xavertPdfJsConfig,data:bytes,stopAtErrors:true,
      enableScripting:false,enableXfa:false,cMapPacked:true,isEvalSupported:false,maxImageSize:maxPixels,canvasMaxAreaInBytes:48000000});
    let rendering, destroyed, timedOut=false;
    const stop=()=>{
      rendering?.cancel();
      destroyed ??= task.destroy().catch(()=>{});
      return destroyed;
    };
    signal.addEventListener("abort",stop,{once:true});
    const timer=setTimeout(()=>{ timedOut=true; void stop(); },45000);
    try {
      const pdf=await task.promise;
      active(signal);
      check(pdf.numPages>0 && pdf.numPages<=remaining, "Too many pages for the remaining capacity.");
      const pages=[];
      for (let index=0; index<pdf.numPages; index++) {
        const page=await pdf.getPage(index+1);
        active(signal);
        const view=page.getViewport({scale:1});
        const {width:w,height:h}=view;
        const canvas=preview(w,h);
        pending.add(canvas);
        check(view.transform.every(Number.isFinite) && page.view.every(Number.isFinite),
          "Invalid PDF coordinates.");
        rendering=page.render({canvasContext:canvas.getContext("2d"),viewport:view,
          transform:[canvas.width/w,0,0,canvas.height/h,0,0],annotationMode:pdfjs.AnnotationMode.DISABLE});
        await rendering.promise;
        rendering=null;
        active(signal);
        pages.push({canvas,w,h,file,type,index,box:page.view,matrix:view.transform,
          name:file.name+" · "+(index+1)});
        page.cleanup();
      }
      return pages;
    } catch (error) {
      if (timedOut) throw new Error("PDF import timed out. Try a smaller document.");
      if (error.name==="PasswordException") throw new Error("Password-protected PDFs are unsupported.");
      if (error.name!=="Error") throw new Error("Invalid or unsupported PDF.");
      throw error;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort",stop);
      await stop();
    }
  }

  function encode(canvas,type) {
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) :
      reject(new Error("Cannot encode image.")),type,0.97));
  }

  async function exportPdf(items,width,height,sheets,signal) {
    const sources=[...new Set(items.map(i=>i.source))];
    const payload=[];
    let size=0;
    for (const {canvas,...s} of sources) {
      active(signal);
      if (s.type!=="pdf") {
        // Apply EXIF orientation and discard metadata before embedding.
        const bitmap=await decodeImage(s.file,s.type);
        const full=document.createElement("canvas");
        try {
          active(signal);
          full.width=s.w; full.height=s.h;
          full.getContext("2d").drawImage(bitmap,0,0);
          s.file=await encode(full,s.type==="jpg"?"image/jpeg":"image/png");
          size+=s.file.size;
        } finally { bitmap.close?.(); full.width=0; }
      }
      check(size<=maxBytes,"Encoded assets exceed 48 MiB. Export fewer sheets.");
      payload.push(s);
    }
    active(signal);
    const worker=new Worker("../assets/js/pdf-compose-worker.js");
    let timeout, cancel;
    try {
      return await new Promise((resolve,reject)=>{
        cancel=()=>reject(new Error("Export cancelled."));
        signal.addEventListener("abort",cancel,{once:true});
        timeout=setTimeout(()=>reject(new Error("Export timed out. Try fewer pages.")),60000);
        worker.onmessageerror=worker.onerror=()=>reject(new Error("PDF worker failed. Reload and retry."));
        worker.onmessage=async({data})=>{
          if (Number.isInteger(data.fallback)) {
            try {
              active(signal);
              const blob=await encode(sources[data.fallback].canvas,"image/png");
              active(signal);
              size+=blob.size;
              check(size<=maxBytes,"Encoded assets exceed 48 MiB. Export fewer sheets.");
              worker.postMessage({blob});
            } catch (error) { reject(error); }
            return;
          }
          clearTimeout(timeout);
          if (data.error) reject(new Error(data.error));
          else resolve(data);
        };
        worker.postMessage({width,height,sheets,sources:payload,
          items:items.map(i=>({...i,source:sources.indexOf(i.source)}))});
      });
    } finally {
      signal.removeEventListener("abort",cancel);
      clearTimeout(timeout);
      worker.terminate();
    }
  }

  function init(pdfjs, download) {
    const el=id=>document.getElementById("cp"+id);
    const controls=document.getElementById("composeControls");
    const files=document.getElementById("composeFiles");
    let dark=matchMedia("(prefers-color-scheme: dark)").matches;
    try {
      const theme=localStorage.getItem("xavert-home-theme-v1");
      if (theme) dark=theme==="dark";
    } catch { /* Optional preference */ }
    document.getElementById("composeTool").classList.toggle("cp-dark",dark);
    const canvas=el("Canvas"), ctx=canvas.getContext("2d");
    check(ctx && typeof Worker==="function","Canvas and worker support required.");
    let width=210,height=297,items=[],sheet=0,sheets=1,current=null,drag=null;
    window.addEventListener("beforeunload", event => {
      if (items.length) {
        event.preventDefault();
        event.returnValue = true;
      }
    });
    const fields=["x","y","w","h","angle","l","r","t","b"];
    const input=key=>el(key[0].toUpperCase()+key.slice(1));
    const status=message=>el("Status").textContent=message;
    const visible=()=>items.filter(i=>i.sheet===sheet);
    const select=i=>{current=i; if (i) sheet=i.sheet;};

    // The standalone editor adds view-only interactions. Toolkit keeps the original controls.
    const editor=window.createComposeInteractions?.({
      canvas,controls,bounds,validate,refresh,draw,point,status,
      state:()=>({width,height,sheet,sheets,items,current}),
      restore:s=>{
        ({width,height,sheet,sheets,items}=s);
        current=items[s.index] || null;
        el("Format").value=s.format;
        refresh();
      }
    });
    function draw() {
      editor?.render();
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      ctx.clearRect(0,0,width,height);
      for (const i of visible()) {
        const src=i.source.canvas;
        ctx.save();
        ctx.translate(i.x+i.w/2,i.y+i.h/2);
        ctx.rotate(radians(i));
        ctx.drawImage(src,src.width*i.l/100,src.height*i.t/100,
          src.width*(100-i.l-i.r)/100,src.height*(100-i.t-i.b)/100,
          -i.w/2,-i.h/2,i.w,i.h);
        if (i===current) {
          ctx.strokeStyle="#dc2626";
          ctx.lineWidth=4*width/canvas.width;
          ctx.strokeRect(-i.w/2,-i.h/2,i.w,i.h);
        }
        ctx.restore();
      }
    }

    function refresh() {
      const measure=value=>editor?value.toFixed(2):value;
      el("Summary").textContent="Sheet "+(sheet+1)+" of "+sheets+" | "+measure(width)+" × "+measure(height)+
        " mm | "+visible().length+" items on sheet | "+items.length+" total.";
      drag=null;
      editor?.hideGuides();
      const scale=1600/Math.max(width,height);
      const w=Math.round(width*scale), h=Math.round(height*scale);
      if (canvas.width!==w || canvas.height!==h) {
        canvas.width=w;
        canvas.height=h;
      }
      el("Width").value=width;
      el("Height").value=height;
      for (const id of ["Sheet","Move"]) {
        el(id).replaceChildren(...Array.from({length:sheets},(_,n)=>new Option((n+1)+" / "+sheets,n)));
        el(id).value=sheet;
      }
      el("Item").replaceChildren(...items.map((i,n)=>new Option((n+1)+". "+i.source.name+" (sheet "+(i.sheet+1)+")",n)));
      el("Item").value=items.indexOf(current);
      el("Editor").disabled=!current;
      el("Item").disabled=!items.length;
      el("Delete").disabled=sheets===1 || visible().length>0;
      el("Export").disabled=!items.length;
      for (const key of fields) input(key).value=current ? round(current[key]) : "";
      editor?.format();
      draw();
    }

    function on(id,action,event="click") {
      el(id).addEventListener(event,()=>{
        if (controls.disabled) return;
        status("");
        if (editor && id==="Clear" && !window.confirm("Clear all sheets, files and undo history? This cannot be undone.")) return;
        const before=editor?.snapshot();
        try {
          action(el(id));
          if (id==="Clear") editor?.reset();
          else editor?.record(before);
        }
        catch (error) { status(error.message); }
        refresh();
      });
    }

    let operation;
    const cancel=()=>operation?.abort();
    el("Cancel").onclick=cancel;
    document.getElementById("toolSelector").addEventListener("change",cancel);
    window.addEventListener("pagehide",cancel);

    async function run(label,action) {
      if (controls.disabled) return;
      const pending=new Set();
      operation=new AbortController();
      const {signal}=operation;
      drag=null;
      const previousFocus=document.activeElement;
      controls.disabled=true;
      controls.setAttribute("aria-busy","true");
      el("Cancel").hidden=false;
      el("Cancel").focus({preventScroll:true});
      status(label);
      try {
        await action(signal,pending);
      } catch (error) {
        for (const canvas of pending) canvas.width=0;
        status(signal.aborted ? "Operation cancelled." :
          error instanceof DOMException ? "Could not process this file. Check its format and available memory." :
          error.message || "Operation failed. Check your files.");
      } finally {
        operation=null;
        controls.disabled=false;
        controls.removeAttribute("aria-busy");
        const restoreFocus=document.activeElement===el("Cancel");
        el("Cancel").hidden=true;
        refresh();
        if (restoreFocus) previousFocus?.focus({preventScroll:true});
      }
    }

    const count=()=>el("Count").valueAsNumber;
    on("Count",field=>{
      if (!field.checkValidity() || !Number.isInteger(count())) {
        field.value=4;
        status("Choose 1 to 16 items per sheet. Reset to 4.");
      }
    },"change");
    files.onchange=()=>{
      const batch=Array.from(files.files);
      files.value="";
      if (!batch.length) return;
      void run("Reading files locally…",async(signal,pending)=>{
        const sources=new Set(items.map(i=>i.source));
        const retained=new Set(Array.from(sources,s=>s.file));
        check(batch.length+items.length<=maxItems && batch.every(f=>f.size>0) &&
          [...retained,...batch].reduce((n,f)=>n+f.size,0)<=maxBytes,
          "Choose non-empty files. Limit: 48 MiB and 80 items.");
        const incoming=[];
        let pixels=Array.from(sources).reduce((n,s)=>n+s.canvas.width*s.canvas.height,0);
        let imagePixels=Array.from(sources).reduce((n,s)=>n+(s.type==="pdf"?0:s.w*s.h),0);
        for (const file of batch) {
          status("Reading file "+(batch.indexOf(file)+1)+" of "+batch.length+"...");
          const capacity=Math.min(maxItems-items.length-incoming.length,Math.floor((24000000-pixels)/650000));
          check(capacity>0,"Preview memory limit reached. Try fewer pages.");
          active(signal);
          const pages=await readFile(file,capacity,pdfjs,signal,pending);
          active(signal);
          for (const source of pages) {
            pixels+=source.canvas.width*source.canvas.height;
            if (source.type!=="pdf") imagePixels+=source.w*source.h;
            check(imagePixels<=24000000,"Combined image limit: 24 MP.");
            incoming.push({source,w:source.w,h:source.h,angle:0,...emptyCrop});
          }
        }
        const first=visible().length || sheet!==sheets-1 ? sheets : sheet;
        const placed=layout(incoming,count(),width,height,first);
        const total=Math.max(sheets,placed.at(-1).sheet+1);
        check(total<=maxItems,"Too many sheets.");
        sheets=total;
        editor?.reset();
        items.push(...placed);
        select(placed[0]);
        status(placed.length+(placed.length===1?" item added.":" items added.")+
          (editor?" Use Arrange automatically to regroup items.":" Use Auto-layout all to regroup imports."));
      });
    };

    on("Format",field=>{
      if (papers[field.value]) [width,height]=papers[field.value];
    },"change");
    for (const key of ["Width","Height"]) {
      el(key).step="any";
      on(key,field=>{
        const n=field.valueAsNumber;
        check(n>=20 && n<=1200,"Paper sides must be between 20 and 1200 mm.");
        if (key==="Width") width=n; else height=n;
        el("Format").value="Custom";
      },"change");
    }
    on("Swap",()=>{[width,height]=[height,width]; el("Format").value="Custom";});
    on("Arrange",()=>{
      items=layout(items,count(),width,height);
      sheets=(items.at(-1)?.sheet ?? 0)+1;
      sheet=0;
      select(items[0] || null);
    });
    on("Add",()=>{
      check(sheets<maxItems,"Sheet limit reached.");
      sheet=sheets++;
      select(null);
    });
    on("Delete",()=>{
      for (const i of items) if (i.sheet>sheet) i.sheet--;
      sheet=Math.min(sheet,--sheets-1);
      select(visible()[0] || null);
    });
    on("Sheet",field=>{sheet=+field.value; select(visible()[0] || null);},"change");
    on("Item",field=>select(items[+field.value]),"change");
    on("Move",field=>{current.sheet=+field.value; select(current);},"change");
    for (const key of fields) {
      input(key).step="any";
      on(input(key).id.slice(2),field=>{
        const value=field.valueAsNumber;
        check(Number.isFinite(value),"Enter a valid number.");
        if (["l","r","t","b"].includes(key)) {
          Object.assign(current,crop(current,{[key]:value}));
          return;
        }
        const next={...current,[key]:value};
        if (el("Lock").checked) {
          if (key==="w") next.h*=value/current.w;
          if (key==="h") next.w*=value/current.h;
        }
        validate(next);
        Object.assign(current,next);
      },"change");
    }
    on("Trim",()=>{
      const src=current.source.canvas;
      const data=src.getContext("2d").getImageData(0,0,src.width,src.height);
      Object.assign(current,crop(current,trim(data)));
    });
    on("Reset",()=>Object.assign(current,crop(current,emptyCrop)));
    on("Apply",()=>{
      const i=current, [bw,bh]=bounds(i), mode=el("Align").selectedIndex;
      if ([0,1,2,5].includes(mode)) i.x=([width,bw,2*width-bw][mode] ?? width)/2-i.w/2;
      if ([0,3,4,6].includes(mode)) i.y=(mode===3 ? bh : mode===4 ? 2*height-bh : height)/2-i.h/2;
    });
    on("Copy",()=>{
      check(items.length<maxItems,"Item limit reached.");
      const copy={...current,x:current.x+4,y:current.y+4};
      validate(copy);
      items.push(copy);
      select(copy);
    });
    on("Remove",()=>{
      const {source}=current;
      items.splice(items.indexOf(current),1);
      if (!editor && !items.some(i=>i.source===source)) source.canvas.width=0;
      select(visible().at(-1) || null);
    });
    on("Clear",()=>{
      for (const source of new Set(items.map(i=>i.source))) source.canvas.width=0;
      items=[]; sheet=0; sheets=1; select(null);
    });
    el("Export").onclick=()=>run("Creating PDF locally…",async signal=>{
      const {bytes,rasterized}=await exportPdf(items,width,height,sheets,signal);
      active(signal);
      download(new Blob([bytes],{type:"application/pdf"}),"composition.pdf");
      status("Exported "+sheets+" sheets. PDF pages converted to preview images: "+rasterized+".");
    });

    function point(event) {
      const rect=canvas.getBoundingClientRect();
      return [(event.clientX-rect.left)*width/rect.width,(event.clientY-rect.top)*height/rect.height];
    }
    canvas.onpointerdown=e=>{
      if (controls.disabled || !e.isPrimary || e.button!==0) return;
      const [x,y]=point(e);
      const hit=visible().reverse().find(i=>{
        const dx=x-i.x-i.w/2, dy=y-i.y-i.h/2;
        const c=Math.cos(radians(i)),s=Math.sin(radians(i));
        return Math.abs(dx*c+dy*s)<=i.w/2 && Math.abs(dy*c-dx*s)<=i.h/2;
      });
      if (!hit) { if(editor){select(null); refresh();} return; }
      select(hit);
      refresh();
      canvas.setPointerCapture?.(e.pointerId);
      drag={id:e.pointerId,x:x-hit.x,y:y-hit.y,before:editor?.snapshot()};
    };
    canvas.onpointermove=e=>{
      if (drag?.id!==e.pointerId) return;
      const [x,y]=point(e);
      current.x=Math.max(-current.w/2,Math.min(width-current.w/2,x-drag.x));
      current.y=Math.max(-current.h/2,Math.min(height-current.h/2,y-drag.y));
      editor?.snap(e);
      el("X").value=round(current.x);
      el("Y").value=round(current.y);
      editor?.format();
      draw();
    };
    canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{
      if (drag?.id===e.pointerId) {
        editor?.record(drag.before);
        editor?.hideGuides();
        drag=null;
      }
    };
    controls.disabled=false;
    refresh();
  }
  return {init,layout,validate,identify,crop,trim,bounds};
})();
if (typeof module!=="undefined") module.exports=PdfCompose;
else window.PdfCompose=PdfCompose;
