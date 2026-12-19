"use strict";
importScripts("vendor/jszip.min.js","file-core.js");

async function create(rows) {
  FileTools.limits(rows.map(r=>r.file));
  const zip=new JSZip();
  const names=new Set();
  for (const {file,name} of rows) {
    FileTools.segment(name);
    const id=FileTools.key(name);
    FileTools.check(!names.has(id),"Duplicate name");
    names.add(id);
    zip.file(name,await file.arrayBuffer());
  }
  return zip.generateAsync({type:"blob",compression:"STORE"});
}
self.onmessage=async ({data})=>{
  try {
    postMessage({blob:await create(data.rows)});
  } catch(e) {postMessage({error:e.message||"Unable to process these files."});}
};
