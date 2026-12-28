"use strict";

importScripts("vendor/pdf-lib.min.js");

async function compose({width,height,sheets,sources,items}) {
  const {PDFDocument,pushGraphicsState,popGraphicsState,concatTransformationMatrix:cm,
    rectangle,clip,endPath}=PDFLib;
  const out=await PDFDocument.create();
  const inputs=new Map(), assets=[];
  // Release each parsed source and its copier after its last page.
  const remaining=new Map();
  for (const s of sources) if (s.type==="pdf")
    remaining.set(s.file,(remaining.get(s.file)||0)+1);
  let rasterized=0;
  for (const s of sources) {
    if (s.type==="pdf") {
      try {
        if (!inputs.has(s.file)) {
          const doc=await PDFDocument.load(await s.file.arrayBuffer(),
            {throwOnInvalidObject:true,updateMetadata:false});
          inputs.set(s.file,{doc,copier:PDFLib.PDFObjectCopier.for(doc.context,out.context)});
        }
        const {doc,copier}=inputs.get(s.file);
        const page=doc.getPage(s.index);
        if (!page.node.Contents()) throw new Error("Empty page");
        // Import drawing content only. Page actions, thumbnails, annotations
        // and page-level metadata have no role in a printable form.
        for (const key of page.node.keys()) {
          if (!["Type","Parent","Resources","Contents","MediaBox","CropBox","Rotate"].includes(key.decodeText()))
            page.node.delete(key);
        }
        const [left,bottom,right,top]=s.box;
        // Share resources across pages. Embed immediately so a failed form
        // is never queued for a second attempt during document.save().
        const embedder=await PDFLib.PDFPageEmbedder.for(copier.copy(page.node),
          {left,bottom,right,top},[1,0,0,1,0,0]);
        const form=PDFLib.PDFEmbeddedPage.of(out.context.nextRef(),out,embedder);
        await form.embed();
        assets.push({form});
        continue;
      } catch (error) {
        if (error instanceof RangeError || /memory|allocation/i.test(error.message)) throw error;
        rasterized++;
        s.fallback=await requestFallback(assets.length);
      } finally {
        const count=remaining.get(s.file)-1;
        if (!count) inputs.delete(s.file);
        remaining.set(s.file,count);
      }
    }
    const bytes=await (s.fallback || s.file).arrayBuffer();
    const image=s.type==="jpg" ? await out.embedJpg(bytes) : await out.embedPng(bytes);
    await image.embed();
    assets.push({image});
  }
  const pt=72/25.4;
  for (let n=0; n<sheets; n++) {
    const page=out.addPage([width*pt,height*pt]);
    for (const i of items.filter(item=>item.sheet===n)) {
      const asset=assets[i.source], source=sources[i.source];
      const angle=-i.angle*Math.PI/180;
      const c=Math.cos(angle)*pt, s=Math.sin(angle)*pt;
      const w=i.w*100/(100-i.l-i.r), h=i.h*100/(100-i.t-i.b);
      // Local frame is in mm, centred on the visible rectangle, y upwards.
      page.pushOperators(pushGraphicsState(),cm(c,s,-s,c,(i.x+i.w/2)*pt,(height-i.y-i.h/2)*pt),
        rectangle(-i.w/2,-i.h/2,i.w,i.h),clip(),endPath(),
        cm(w,0,0,h,-i.w/2-w*i.l/100,-i.h/2-h*i.b/100));
      if (asset.form) {
        // PDF.js renders each imported sheet against white.
        page.drawRectangle({x:0,y:0,width:1,height:1,color:PDFLib.rgb(1,1,1)});
        // PDF.js viewport accounts for CropBox offsets, UserUnit and intrinsic rotation.
        const [a,b,c,d,e,f]=source.matrix;
        page.pushOperators(cm(a/source.w,-b/source.h,c/source.w,-d/source.h,e/source.w,1-f/source.h));
        page.drawPage(asset.form);
      } else page.drawImage(asset.image,{width:1,height:1});
      page.pushOperators(popGraphicsState());
    }
  }
  return {bytes:await out.save(),rasterized};
}

// Requests are sequential. A vector-only export needs no preview encoding.
let receive;
function requestFallback(index) {
  return new Promise(resolve=>{
    receive=resolve;
    self.postMessage({fallback:index});
  });
}

self.onmessage=async ({data})=>{
  if (receive) {
    const resolve=receive;
    receive=null;
    resolve(data.blob);
    return;
  }
  try {
    const result=await compose(data);
    self.postMessage(result,[result.bytes.buffer]);
  } catch {
    self.postMessage({error:"Cannot export this document. Check the files or reduce the number of pages."});
  }
};
