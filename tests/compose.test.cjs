const test=require("node:test");
const assert=require("node:assert/strict");
const {layout,crop,trim,identify,validate,bounds}=require("../assets/js/pdf-compose.js");
const item={x:0,y:0,w:210,h:297,angle:0,t:0,r:0,b:0,l:0};

test("layouts 1-16 fit all rotated bounds on custom sheets",()=>{
  const items=Array.from({length:35},(_,n)=>({...item,angle:n*10}));
  for(let n=1;n<=16;n++){
    const result=layout(items,n,308,194);
    assert.equal(result.length,35);
    result.forEach((i,k)=>{
      assert.equal(i.sheet,Math.floor(k/n));
      const [w,h]=bounds(i),x=i.x+i.w/2,y=i.y+i.h/2;
      assert.ok(x>=w/2 && x+w/2<=308 && y>=h/2 && y+h/2<=194);
    });
  }
});
test("reject invalid dimensions and counts",()=>{
  for(const n of [NaN,Infinity,-1,0,5001]) assert.throws(()=>validate({...item,w:n}));
  for(const n of [0,1.5,17,NaN]) assert.throws(()=>layout([item],n,210,297));
});
test("crop preserves source scale and is reversible",()=>{
  const clipped=crop(item,{l:10,r:20,b:25});
  assert.equal(clipped.w,147);
  assert.equal(clipped.h,222.75);
  assert.equal(crop(clipped,{l:0,r:0}).w,210);
  assert.throws(()=>crop(clipped,{l:80}));
  assert.throws(()=>crop(item,{b:-1}));
});
test("trim ignores near white and transparent pixels",()=>{
  const data=new Uint8ClampedArray(40000).fill(250);
  data.set([0,0,0,0],0);
  assert.throws(()=>trim({data,width:100,height:100}));
  data.set([0,0,0,255],4*5050);
  assert.deepEqual(trim({data,width:100,height:100}),{l:48,r:47,t:48,b:47});
});
test("reject spoofed headers, broken JPEG lengths and oversized PNG",()=>{
  for(const data of [[],[255,216,255,224,0,0,...Array(24).fill(0)],Array(32).fill(0)])
    assert.throws(()=>identify(Uint8Array.from(data)));
  const png=Buffer.from("89504e470d0a1a0a0000000d494844520000100000001000","hex");
  assert.throws(()=>identify(png),/12 MP/);
  png.writeUInt32BE(500,16);
  assert.throws(()=>identify(png),/Incomplete/);
  const still=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64");
  assert.equal(identify(still),"png");
  still.write("acTL",37);
  assert.throws(()=>identify(still),/Animated/);
});

test("asymmetric crop preserves centre of source after arbitrary rotation",()=>{
  for (const angle of [0,90,-90,180,270,37.5]) {
    const original={...item,angle,x:12.34,y:-9.876};
    const next=crop(original,{l:10,t:20,r:5,b:25});
    const theta=angle*Math.PI/180, c=Math.cos(theta),s=Math.sin(theta);
    const dx=original.w*0.025,dy=-original.h*0.025;
    assert.ok(Math.abs(next.x+next.w/2-original.x-original.w/2-(c*dx-s*dy))<1e-9);
    assert.ok(Math.abs(next.y+next.h/2-original.y-original.h/2-(s*dx+c*dy))<1e-9);
    const reset=crop(next,{t:0,b:0,l:0,r:0});
    for (const key of ["x","y","w","h"]) assert.ok(Math.abs(original[key]-reset[key])<1e-9);
  }
});
test("reject truncated PDF containers and malformed crop values",()=>{
  assert.throws(()=>identify(Buffer.from("%PDF-1.7\ntruncated data here\n%%EOF")));
  for(const n of [NaN,Infinity,-0.01,100]) assert.throws(()=>crop(item,{l:n}));
});
test("Compose source has no upload or persistence API",()=>{
  const fs=require("node:fs");
  for(const name of ["pdf-compose","pdf-compose-worker"]) {
    const source=fs.readFileSync("assets/js/"+name+".js","utf8");
    assert.doesNotMatch(source,/\b(fetch|sendBeacon|XMLHttpRequest|WebSocket|indexedDB|sessionStorage|setItem)\b|https?:\/\//);
  }
});
