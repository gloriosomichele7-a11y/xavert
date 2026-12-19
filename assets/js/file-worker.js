"use strict";
importScripts("vendor/jszip.min.js","file-core.js","zip-core.js");

async function create(rows) {
  ZipTools.validate(rows.map(r=>({...r,size:r.file?.size||0})));
  const zip=new JSZip();
  for (const {file,name,dir} of rows) {
    zip.file(name,dir?null:await file.arrayBuffer(),{dir:!!dir,createFolders:false});
  }
  const blob=await zip.generateAsync({type:"blob",compression:"STORE"});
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
  }
  FileTools.check(files.length,"Select entries first.");
  return {files};
}

self.onmessage=async ({data})=>{
  try {postMessage(await processFiles(data));}
  catch(e) {postMessage({error:e.message||"Unable to process these files."});}
};
