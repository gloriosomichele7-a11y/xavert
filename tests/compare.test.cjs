const test=require("node:test"), assert=require("node:assert/strict");
global.XLSX=require("../assets/js/vendor/xlsx.full.min.js");
global.JSZip=require("../assets/js/vendor/jszip.min.js");
require("../assets/js/csv-safe.js");
const {csv,cell,compare,run,openFile}=require("../assets/js/compare-worker.js");
const parse=s=>csv(new TextEncoder().encode(s));
const pairs=[{a:0,b:0,key:true},{a:1,b:1}];
const sheets=(...lists)=>lists.map(rows=>({rows:rows.map((values,line)=>({values,line}))}));
test("CSV dialects, quoted newlines, leading zeros and invalid records",()=>{
  assert.deepEqual(parse('a;b\r\n001;"a;""b\nc"\r\n'),[["a","b"],["001",'a;"b\nc']]);
  assert.deepEqual(parse("x\ty\n1\t=1"),[["x","y"],["1","=1"]]);
  for(const s of ['"a','a\0b',",".repeat(101),"x".repeat(32768)])assert.throws(()=>parse(s));
});
test("Composite keys do not collide, duplicates on either side stay separate",()=>{
  const keys=pairs.map(p=>({...p,key:true}));
  const r=compare(sheets([["a|b","c"],["x","1"],["X","1"],["x"," "]],
    [["a","b|c"],["x","1"]]),keys,{fold:true,tol:0});
  assert.deepEqual(r.map(x=>x.status).sort(),["Added","Duplicate","Duplicate","Duplicate","Missing","Missing key"]);
  assert.ok(r.every(x=>!x.a||!x.b));
});
test("Cell semantics, normalization, tolerance and formula literals",()=>{
  const a=["001","0","a B","=A1","1.25","001","1"];
  const b=["1","","ab","=a1","1.35","1","-2"];
  const r=compare(sheets(a.map((x,i)=>[String(i),x]),b.map((x,i)=>[String(i),x])),pairs,{fold:true,space:true,tol:.1});
  assert.deepEqual(r.map(x=>x.status),["Modified","Modified","Identical","Modified","Identical","Modified","Modified"]);
  assert.equal(r[6].deltas[1],-3);
  const boundary=compare(sheets([["a","100.10"]],[["a","100.11"]]),pairs,{tol:.01});
  assert.equal(boundary[0].status,"Identical");
  assert.equal(boundary[0].deltas[1],.01);
  assert.equal(cell({t:"n",v:1,z:"0000"}),"0001");
  assert.equal(cell({t:"n",v:1,z:"yyyy-mm-dd"},true),"1904-01-02");
  assert.equal(cell({t:"n",v:45292.5,z:"yyyy-mm-dd hh:mm"}),"2024-01-01T12:00:00");
});
test("Invalid file signatures, size and compressed expansion",async()=>{
  for(const file of [new File(["x"],"x.xlsx"),new File(["x"],"x.xls"),new File([],"x.csv"),{size:6000000,name:"x.csv"}])
    await assert.rejects(openFile(file));
  const zip=new JSZip();
  zip.file("xl/workbook.xml","x").file("[Content_Types].xml","x").file("xl/a.xml",new Uint8Array(17*1024*1024));
  await assert.rejects(openFile(new File([await zip.generateAsync({type:"uint8array",compression:"DEFLATE"})],"x.xlsx")),/16 MB/);
});
test("Synthetic XLSX to CSV, no formula execution or injection on export",async()=>{
  const ws=XLSX.utils.aoa_to_sheet([["code","text"],["001",""],["002","safe"]]);
  ws.B2={f:"1+2"};
  const book=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book,ws,"Data");
  const files=[new File([XLSX.write(book,{type:"array",bookType:"xlsx"})],"a.xlsx"),
    new File(["code,text\n001, @SUM(A1)\n002,safe"],"b.csv")];
  await run({op:"open",files});
  await run({op:"sheet",index:[0,0],header:[true,true]});
  const result=await run({op:"compare",pairs,tol:0});
  assert.deepEqual(result.stats,{Modified:1,Identical:1});
  assert.equal((await run({op:"filter",col:0,q:"sum"})).total,1);
  const rows=parse(await (await run({op:"export",format:"csv"})).blob.text());
  assert.equal(rows.length,2);
  assert.deepEqual(rows[1].slice(7,9),["'=1+2","' @SUM(A1)"]);
  const output=XLSX.read(await (await run({op:"export",format:"xlsx",all:true})).blob.arrayBuffer()).Sheets.Compare;
  assert.equal(output.H2.v,"=1+2");
  assert.equal(output.H2.f,undefined);
  assert.equal(output.E2.v,"001");
  assert.equal(output.A3.v,"Identical");
});
test("25,000 synthetic pairs with numeric changes",()=>{
  const rows=Array.from({length:25000},(_,i)=>[String(i),"1"]);
  const input=sheets(rows,rows.map(([id])=>[id,"2"]));
  const start=performance.now();
  const r=compare(input,pairs,{tol:0});
  console.log("25000 pairs ms",Math.round(performance.now()-start));
  assert.ok(performance.now()-start<10000);
  assert.equal(r.filter(x=>x.status==="Modified").length,25000);
});

test("End-to-end CSV performance, pagination, headerless data and filtering",async()=>{
  const make=(offset)=>new File([Array.from({length:10000},(_,i)=>
    [String(i).padStart(6,"0"),i+offset].join(",")).join("\n")],"data.csv");
  const files=[make(0),make(1)];
  const start=performance.now();
  await run({op:"open",files});
  const setup=await run({op:"sheet",index:[0,0],header:[false,false]});
  assert.deepEqual(setup.counts,[10000,10000]);
  assert.deepEqual((await run({op:"compare",pairs,tol:0})).stats,{Modified:10000});
  const view=await run({op:"filter",col:8,q:"",desc:true});
  assert.equal(view.total,10000);
  assert.equal(view.rows.length,50);
  assert.equal(view.rows[0][0][8],"10000");
  assert.equal((await run({op:"page",page:199})).rows[49][0][8],"1");
  const {blob}=await run({op:"export",format:"csv"});
  assert.equal((await blob.text()).split("\r\n").length,10002);
  const elapsed=performance.now()-start;
  console.log("10k CSV import through export ms",Math.round(elapsed));
  assert.ok(elapsed<15000);
});
test("Invalid key mappings, sheet dimensions and large reports fail explicitly",async()=>{
  assert.throws(()=>compare([],[],{tol:0}),/key/);
  assert.throws(()=>compare([],pairs,{tol:-1}),/tolerance/);
  assert.throws(()=>parse("a\n".repeat(30001)),/Limit/);
  const content=Array.from({length:25000},(_,i)=>[i,1,2,3,4,5,6,7].join(",")).join("\n");
  const file=new File([content],"wide.csv");
  await assert.rejects(run({op:"open",files:[file,file]}),/150,000/);
  const small=new File([content.split("\n").slice(0,16000).join("\n")],"small.csv");
  const other=new File([(await small.text()).replace(/^/gm,"X")],"other.csv");
  await run({op:"open",files:[small,other]});
  await run({op:"sheet",index:[0,0],header:[false,false]});
  const columns=Array.from({length:8},(_,i)=>({a:i,b:i,key:i===0}));
  await run({op:"compare",pairs:columns,tol:0});
  await assert.rejects(run({op:"export",format:"csv",all:true}),/600,000/);
  await run({op:"filter",col:0,q:"",status:"Added"});
  assert.ok((await run({op:"export",format:"csv"})).blob.size);
});
