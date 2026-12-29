const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const pw=require('playwright'), crypto=require('node:crypto');
const base=path.resolve(process.argv[2]||'.release/final');
const json=name=>JSON.parse(fs.readFileSync(path.join(base,name+'.json')));
const files=new Map(json('inventory').files.map(f=>['/'+f.name,f]));
const removed=Object.keys(json('excluded').excluded).map(p=>'/'+p);
const headers=Object.fromEntries(JSON.parse(fs.readFileSync(path.join(base,'site/vercel.json'))).headers[0].headers.map(h=>[h.key,h.value]));
const errors=[];
const server=http.createServer((req,res)=>{
  let p=new URL(req.url,'http://localhost').pathname;
  if(p.endsWith('/'))p+='index.html';
  if(!files.has(p)){errors.push(p);return res.writeHead(404).end();}
  let type=({html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',webmanifest:'application/manifest+json',png:'image/png',wasm:'application/wasm',json:'application/json'})[p.split('.').pop()];
  res.writeHead(200,{...headers,'Content-Type':type||'application/octet-stream'}).end(fs.readFileSync(path.join(base,'site',p)));
});
async function run(browser){
  const origin='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(7500);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))errors.push(r.url())});
  await page.goto(origin+'/tools/image-upscaler.html');
  await page.evaluate(async paths=>{
    const old=await caches.open('xavert-shell-20261227-v43');
    for(const p of paths) await old.put(p,new Response('old'));
    await navigator.serviceWorker.register('/sw.js');
  },removed);
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  const state=await page.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready;
    const channel=new MessageChannel();
    const response=new Promise(resolve=>channel.port1.onmessage=e=>resolve(e.data));
    reg.active.postMessage('prepare',[channel.port2]);
    return [await response,await caches.keys()];
  });
  assert.deepEqual(state,[{ok:true},[require('../scripts/site.json').cachePrefix + require('../scripts/site.json').release]]);
  for(const slug of ['image-upscaler','background-remover']){
    await page.goto(origin+'/tools/'+slug+'.html');
    assert.match(await page.innerText('main'),/Temporarily unavailable/);
    assert.equal(await page.locator('input').count(),0);
    assert(files.has(new URL(await page.locator('main a').last().evaluate(a=>a.href)).pathname));
  }
  for(const slug of ['image-toolkit','resize-image','convert-image','compress-image','image-redact-annotate']){
    await page.goto(origin+'/tools/'+slug+'.html');
    await page.setInputFiles('#imageFile',{name:'sample.heic',mimeType:'image/heic',buffer:Buffer.from('test')});
    await page.waitForFunction(()=>document.querySelector('#fileInfo').textContent.includes('temporarily unavailable'));
    assert(await page.isDisabled('#processBtn'));
  }
  await page.goto(origin+'/tools/convert-image.html');
  const png=await page.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1]);
  await page.setInputFiles('#imageFile',{name:'sample.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.click('#processBtn');
  await page.waitForSelector('#downloadBtn:enabled');
  await page.context().setOffline(true);
  for(const slug of ['background-remover','image-upscaler']){
    await page.goto(origin+'/tools/'+slug+'.html');
    assert.match(await page.innerText('main'),/Temporarily unavailable/);
  }
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),browser.version(),'OK');
}
server.listen(0,'127.0.0.1',async()=>{
  try{
    for(const [p,f] of files)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(base,'site',p))).digest('hex'),f.sha256);
    for(const p of removed)assert(!fs.existsSync(path.join(base,'site',p)));
    for(const engine of ['chromium','webkit']){
      const browser=await pw[engine].launch(engine==='chromium'?{channel:'msedge'}:{});
      try{await run(browser)}finally{await browser.close()}
    }
  }catch(e){console.error(errors,e);process.exitCode=1}finally{server.close()}
});
