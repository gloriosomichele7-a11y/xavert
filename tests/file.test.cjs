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
  assert.throws(()=>rename(["a"],{number:true,pad:1,start:-1}));
  assert.throws(()=>tools.limits([{size:tools.maxBytes+1}]));
  assert.throws(()=>rename(Array(501).fill("a")));
});
