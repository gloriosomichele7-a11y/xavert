const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const lib = require("../assets/js/vendor/pdf-lib.min.js");
const { merge,shareStreams } = require("../assets/js/pdf-merge-worker.js");
const JSZip = require("../assets/js/vendor/jszip.min.js");
const zip = require("../assets/js/zip-core.js");

async function source(size, value) {
  const doc = await lib.PDFDocument.create();
  const page = doc.addPage([180,240]);
  const raw = doc.context.stream(new Uint8Array(size).fill(value),{Type:"XObject",Subtype:"Image",
    ColorSpace:"DeviceGray",Width:1024,Height:size/1024,BitsPerComponent:8});
  page.node.setXObject(lib.PDFName.of("Im"),doc.context.register(raw));
  page.node.addContentStream(doc.context.register(doc.context.stream("q 100 0 0 100 0 0 cm /Im Do Q")));
  return {doc,raw};
}

test("Large streams share immutable bytes, never dictionaries or global prototypes", async()=>{
  const {doc,raw} = await source(1024*1024,123);
  const clone = lib.PDFRawStream.prototype.clone;
  shareStreams(lib,doc);
  const copy = raw.clone(doc.context);
  assert.equal(copy.getContents(),raw.getContents());
  assert.notEqual(copy.dict,raw.dict);
  copy.dict.delete(lib.PDFName.of("Width"));
  assert.ok(raw.dict.has(lib.PDFName.of("Width")));
  assert.equal(lib.PDFRawStream.prototype.clone,clone);
});

test("Large PDF merges preserve order, bytes and caller files after failure and reuse",async()=>{
  const files = [];
  for (const n of [17,241]) {
    const {doc} = await source(5*1024*1024,n);
    files.push(new File([await doc.save()],"same.pdf"));
  }
  await assert.rejects(merge(lib,[files[0],new File(["broken"],"bad.pdf")],()=>{}));
  for (let i=0;i<3;i++) {
    const progress=[];
    const bytes=await merge(lib,files,n=>progress.push(n));
    assert.deepEqual(progress,[1,2]);
    const pages=(await lib.PDFDocument.load(bytes)).getPages();
    assert.equal(pages.length,2);
    for(const [index,page] of pages.entries()) {
      const img=page.node.Resources().lookup(lib.PDFName.of("XObject")).lookup(lib.PDFName.of("Im"));
      assert.equal(img.getContents().length,5*1024*1024);
      assert.ok(img.getContents().every(x=>x===[17,241][index]));
    }
  }
});

test("Storage reuses chunk space without hashing stale bytes in a short last chunk",async()=>{
  const scope={self:{postMessage(){}},crypto};
  vm.runInNewContext(fs.readFileSync("assets/js/storage-worker.js","utf8"),scope);
  const bytes=new Uint8Array(2*1024*1024+3).fill(41);
  const file=new Blob([bytes]);
  const key=await scope.fingerprint(file,1);
  let hash=new Uint8Array(32);
  for(let i=0;i<bytes.length;i+=1024*1024) {
    hash=new Uint8Array(await crypto.subtle.digest("SHA-256",
      Buffer.concat([hash,bytes.subarray(i,i+1024*1024)])));
  }
  assert.equal(key,hash.join("."));
  bytes[bytes.length-1]++;
  assert.equal(await scope.equal(file,new Blob([bytes]),1),false);
});

test("Repeated ZIP decoding checks exact length and CRC across many deflate chunks",async()=>{
  const data=Buffer.alloc(3*1024*1024);
  for(let i=0;i<data.length;i++) data[i]=(i*i>>9)&255;
  const bytes=await new JSZip().file("folder/data.bin",data,{createFolders:false})
    .generateAsync({type:"uint8array",compression:"DEFLATE"});
  const [row]=zip.inspect(bytes);
  for(let i=0;i<4;i++) {
    const blob=await zip.unpack(bytes,row);
    assert.ok(data.equals(Buffer.from(await blob.arrayBuffer())));
  }
  await assert.rejects(zip.unpack(bytes,{...row,size:row.size-1}),/expanded/i);
  await assert.rejects(zip.unpack(bytes,{...row,crc:row.crc^1}),/CRC/);
});
