const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const read=file=>fs.readFileSync(file,"utf8");
const {canvasToBlob}=vm.runInNewContext(read("assets/js/document-media.js")+"\nDocumentMedia");

test("Reject empty or substituted images instead of naming a PNG as WebP",async()=>{
  for(const blob of [null,new Blob([],{type:"image/webp"}),new Blob(["wrong"],{type:"image/png"})]){
    await assert.rejects(canvasToBlob({toBlob:callback=>callback(blob)},"image/webp"));
  }
  const valid=new Blob(["data"],{type:"image/webp"});
  assert.equal(await canvasToBlob({toBlob:callback=>callback(valid)},"image/webp"),valid);
  for(const name of ["image-metadata-exif-cleaner","pdf-toolkit","image-toolkit"]){
    const html=read("tools/"+name+".html");
    const shared=html.indexOf("js/document-media.js");
    assert.ok(shared>=0 && shared<html.indexOf("js/"+name+".js"),name);
    assert.match(read("assets/js/"+name+".js"),/DocumentMedia/);
  }
});

test("Converted files disclose single-frame output in a live status",()=>{
  for(const file of ["convert-image","image-toolkit","resize-image","compress-image","image-redact-annotate"]){
    assert.match(read("tools/"+file+".html"),/id="fileInfo"[^>]+role="status"/);
  }
});