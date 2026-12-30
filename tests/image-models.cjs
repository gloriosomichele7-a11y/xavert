const fs=require('fs'),http=require('http'),pw=require('playwright'),assert=require('node:assert/strict');
// Optional isolated model test. See AUDIT-V56.md for inputs and package versions.
const operation=process.argv[2];
assert(['sr','mask'].includes(operation),'Choose sr or mask');
const root='.release/ai56/',modules=root+'node_modules/',model=modules+'@upscalerjs/esrgan-slim/models/x2/';
const files={'/photo.jpg':root+'photo.jpg','/model.json':model+'model.json','/group1-shard1of1.bin':model+'group1-shard1of1.bin','/orm.onnx':'.release/orm56.onnx','/tf.js':modules+'@tensorflow/tfjs/dist/tf.min.js'};
for(const f of ['ort.wasm.min.js','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm'])files['/'+f]=modules+'onnxruntime-web/dist/'+f;
const weights=operation==='mask'?'/orm.onnx':'/group1-shard1of1.bin';
const expected=operation==='mask'
 ? 'ffbcae62a7b675d616e64cb392ee028786c4cf74f83596590fba13733ef00171'
 : '5cb464ae4d390ce0a771afd5feaf60fbfcdb18ab48a56db98cdf6b88202369de';
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(files[weights])).digest('hex'),expected);
const server=http.createServer((req,res)=>{
 if(req.url==='/'){
 for(const {key,value} of require('../vercel.json').headers[0].headers)res.setHeader(key,value);
 res.setHeader('content-type','text/html');return res.end('<script src="'+(operation==='sr'?'/tf.js':'/ort.wasm.min.js')+'"></script><img src="/photo.jpg">')
 }
 if(!Object.hasOwn(files,req.url))return res.writeHead(404).end();
 res.setHeader('content-type',({js:'text/javascript',mjs:'text/javascript',wasm:'application/wasm',json:'application/json',jpg:'image/jpeg'})[req.url.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(files[req.url]).pipe(res)
});
server.listen(0,'127.0.0.1',async()=>{
const b=await pw.chromium.launch();
try{
const p=await b.newPage();p.on('pageerror',console.error);
const base='http://127.0.0.1:'+server.address().port;
await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
await p.goto(base);

const result=await p.evaluate(async op=>{
 const img=document.images[0],c=document.createElement('canvas'),ctx=c.getContext('2d');
 const n=op==='sr'?96:1024;c.width=c.height=n;ctx.drawImage(img,0,0,n,n);
 const t=performance.now();
 if(op==='sr'){
 const m=await tf.loadLayersModel('/model.json'),x=tf.browser.fromPixels(c).toFloat().expandDims(),y=m.predict(x).squeeze().clipByValue(0,255).toInt();
 await tf.browser.toPixels(y,c);
 return [tf.getBackend(),y.shape,performance.now()-t,c.toDataURL()]
 }
 ort.env.wasm.numThreads=1;
 const s=await ort.InferenceSession.create('/orm.onnx',{executionProviders:['wasm']});
 const pixels=ctx.getImageData(0,0,n,n),d=pixels.data,N=n*n;
 const input=Float32Array.from({length:3*N},(_,i)=>d[4*(i%N)+Math.floor(i/N)]/255);
 const a=(await s.run({pixel_values:new ort.Tensor('float32',input,[1,3,n,n])})).alphas.data;
 for(let i=0;i<N;i++)d[i*4+3]=255*a[i];
 ctx.putImageData(pixels,0,0);
 return [a.filter(v=>v<.1).length,a.filter(v=>v>.9).length,performance.now()-t,c.toDataURL()]
},operation);
const png=Buffer.from(result.pop().split(',')[1],'base64');assert(png.length>1000);
fs.writeFileSync(root+operation+'-browser.png',png);console.log(operation,result);
if(operation==='mask')assert(result[0]>0 && result[1]>0);
else assert.deepEqual(result[1],[192,192,3]);
}finally{await b.close();server.close()}
})
