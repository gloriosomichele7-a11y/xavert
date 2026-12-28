const test=require("node:test");
const assert=require("node:assert/strict");
const tools=require("../assets/js/file-core.js");
const rename=(names,o={})=>tools.rename(names.map(name=>({name,size:1})),{prefix:"",suffix:"",...o});
test("Bulk rename applies literal replacement and preserves extensions",()=>{
  const rows=rename(["AaAa.TXT",".env","Test.tar.gz"],{prefix:"P",suffix:"!",mode:"lower",find:"Aa",replace:"$&",number:true,start:9,pad:2});
  assert.deepEqual(rows.map(r=>r.name),["P09-$&$&!.TXT","P10-.env!","P11-test.tar!.gz"]);
  assert.ok(rows.every(r=>!r.error));
});
test("Rename refuses ambiguous or unsafe paths",()=>{
  assert.ok(rename(["a.txt","A.TXT","é","e\u0301"]).every(r=>r.error));
  for (const bad of [".","..","a/../b","a\\b","a:b","CON.txt","nul","aux ","x.","lpt1.log","x\u202e","x\0","__proto__","a".repeat(256)])
    assert.throws(()=>tools.segment(bad),bad);
  assert.ok(rename(["a.txt"],{prefix:"\uff0f"})[0].error);
  assert.throws(()=>rename(["a"],{number:true,pad:1,start:-1}));
  assert.throws(()=>tools.limits([{size:tools.maxBytes+1}]));
  assert.throws(()=>rename(Array(501).fill("a")));
});

const JSZip=require("../assets/js/vendor/jszip.min.js");
const zip=require("../assets/js/zip-core.js");
async function sample(name="a.txt",value="abc",compression="STORE",streamFiles=false) {
  const z=new JSZip();
  z.file(name,value,{createFolders:false});
  return z.generateAsync({type:"uint8array",compression,streamFiles});
}
test("ZIP round trips Unicode paths, data descriptors, stored and compressed data",async()=>{
  for (const method of ["STORE","DEFLATE"]) for (const stream of [false,true]) {
    const bytes=await sample("région/a.txt","test",method,stream);
    const [r]=zip.inspect(bytes);
    assert.equal(r.name,"région/a.txt");
    assert.equal(await (await zip.unpack(bytes,r)).text(),"test");
  }
});
test("ZIP refuses unsafe raw paths, aliases and directory conflicts",async()=>{
  for (const path of ["../evil","/absolute","a\\b","x:y","a//b","./a","a/../b","x/\u202eabc","a/\uFF0E\uFF0E/z"])
    {const bytes=await sample(path);assert.throws(()=>zip.inspect(bytes),undefined,path);}
  for (const paths of [["ABC","abc"],["a","a/b"],["a/","a"],["a/b","A/c"],["x","x"]])
    assert.throws(()=>zip.validate(paths.map(name=>({name,dir:name.endsWith("/"),size:0}))));
  const z=new JSZip();
  z.file("a","1").file("A","2");
  const bytes=await z.generateAsync({type:"uint8array"});
  assert.throws(()=>zip.inspect(bytes),/conflicting/);
});
test("ZIP rejects truncated, encrypted, mismatched and symbolic entries",async()=>{
  const data=await sample();
  const view=new DataView(data.buffer);
  const c=view.getUint32(data.length-6,true);
  for(const [offset,value] of [[0,0],[6,1],[30,90],[c+8,1],[c+41,0xa0],[c+42,1],[c+24,0],[data.length-12,9]]) {
    const bad=data.slice();
    bad[offset]=value;
    assert.throws(()=>zip.inspect(bad),undefined,"offset "+offset);
  }
  assert.throws(()=>zip.inspect(data.slice(0,-2)));
  const [row]=zip.inspect(data);
  data[row.start]^=1;
  await assert.rejects(zip.unpack(data,row),/CRC/);
});
test("ZIP enforces declared size, actual stream limit and expansion ratio",async()=>{
  const large=await sample("huge",new Uint8Array(2*1024*1024),"DEFLATE");
  assert.throws(()=>zip.inspect(large),/ratio/);
  const bytes=await sample("lie","test".repeat(20000),"DEFLATE");
  const view=new DataView(bytes.buffer);
  view.setUint32(22,5,true);
  view.setUint32(view.getUint32(bytes.length-6,true)+24,5,true);
  const [row]=zip.inspect(bytes);
  await assert.rejects(zip.unpack(bytes,row),/declared/);
  assert.throws(()=>zip.validate([{name:"a",size:tools.maxBytes},{name:"b",size:1}]),/64 MiB/);
});
