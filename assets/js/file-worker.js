"use strict";
importScripts("vendor/jszip.min.js","file-core.js","zip-core.js");

async function create(rows) {
  ZipTools.validate(rows.map(r=>({...r,size:r.file?.size||0})));
  const zip=new JSZip();
  for (const {file,name,dir} of rows) {
    zip.file(name,dir?null:await file.arrayBuffer(),{dir:!!dir,createFolders:false});
  }
  // Avoid JSZip's final archive-sized concatenation buffer. Convert each
  // group to an immutable Blob before JSZip can reuse header buffers.
  const blob=await new Promise((resolve,reject)=>{
    const parts=[];
    let last=-1;
    const stream=zip.generateInternalStream({type:"uint8array",compression:"STORE",streamFiles:true});
    stream.on("data",(bytes,meta)=>{
      try { parts.push(new Blob([bytes])); }
      catch (error) { stream.pause(); reject(error); return; }
      const progress=Math.floor(meta.percent);
      if (progress!==last) { last=progress; postMessage({progress}); }
    }).on("error",reject).on("end",()=>{
      try { resolve(new Blob(parts,{type:"application/zip"})); }
      catch (error) { reject(error); }
    }).resume();
  });
  FileTools.check(blob.size<=ZipTools.maxArchive,"Archive exceeds 65 MiB.");
  return {blob};
}

async function processFiles(data) {
  if (data.op==="rename" || data.op==="create") return create(data.rows);
  const {file}=data;
  FileTools.check(/\.zip$/i.test(file.name) && file.size<=ZipTools.maxArchive,"Choose a ZIP up to 65 MiB.");
  const bytes=new Uint8Array(await file.arrayBuffer());
  const rows=ZipTools.inspect(bytes);
  if (data.op==="list") return {rows};
  const selected=new Set(data.indices);
  const files=[];
  for (const [i,row] of rows.entries()) {
    if (!selected.has(i)) continue;
    const blob=await ZipTools.unpack(bytes,row);
    files.push({name:row.name,dir:row.dir,blob});
    postMessage({progress:Math.floor(100*files.length/selected.size)});
  }
  FileTools.check(files.length,"Select entries first.");
  return {files};
}

self.onmessage=async ({data})=>{
  try {postMessage(await processFiles(data));}
  catch(e) {postMessage({error:e.message||"Unable to process these files."});}
};
