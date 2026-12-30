const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const pw=require('playwright'), XLSX=require('../assets/js/vendor/xlsx.full.min.js');
const headers=Object.fromEntries(require('../vercel.json').headers[0].headers.map(h=>[h.key,h.value]));
const server=http.createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path!=="/favicon.svg" && !/^\/(tools|assets)\/[\w./-]+$/.test(path)||path.includes('..'))return res.writeHead(404).end();
 fs.readFile('.'+path,(err,data)=>{
  if(err)return res.writeHead(404).end();
  res.writeHead(200,{...headers,'Content-Type':({html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',svg:'image/svg+xml'})[path.split('.').pop()]||'application/octet-stream'});
  res.end(data);
 });
});
server.listen(0,'127.0.0.1',async()=>{
 try {
 for(const engine of (process.argv.find(a=>a.startsWith('--engine='))?.slice(9) || 'chromium,firefox,webkit').split(',')){
 const browser=await pw[engine].launch();
 try {
 const page=await browser.newPage({baseURL:'http://127.0.0.1:'+server.address().port,viewport:{width:1280,height:910}});
 page.setDefaultTimeout(60000);
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('/tools/id-administrative.html#italia',{waitUntil:'commit'});
 await page.waitForURL('**/international-tax-toolkit.html?country=IT');
 await page.waitForLoadState("networkidle");
 assert.equal(await page.locator('.category-return').getAttribute('href'),'/categorie/utilita.html');
 assert.ok(!(await page.title()).includes('?'));
 assert.equal(await page.textContent('h1'),'Tax ID');
 assert.deepEqual(await page.locator('#ops a').allTextContents(),['Calculate','Check','Decode']);
 assert.ok(await page.locator('#advanced-ops a').isHidden());
 await page.click('#ops a[href*="calculate"]');
 await page.waitForURL('**/international-tax-toolkit.html?tool=calculate&country=IT');
 await page.waitForSelector('#birthplace');
 const fields=page.locator('#fields input');
 await fields.nth(0).fill('Rossi');
 await fields.nth(1).fill('Mario Luigi');
 await fields.nth(2).fill('1980-01-01');
 await page.locator('#fields select').first().selectOption('M');
 await page.setViewportSize({width:360,height:800});
 await page.fill('#birthplace','Roma');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.equal(await page.locator('#fields output').textContent(),'H501');
 assert.ok(await page.locator('#fields select').last().isHidden());
 await page.locator('#fields button.primary').evaluate(button=>button.scrollIntoView({block:'center'}));
 await page.click('#fields button.primary');
 if(!await page.locator('#result strong').count()) console.log(engine,page.url(),await page.textContent('#message'),errors);
 assert.match(await page.textContent('#result strong'),/^RSSMLG80A01H501[A-Z]$/);
 await fields.nth(1).fill('Mario');
 await page.locator('#fields button.primary').evaluate(button=>button.scrollIntoView({block:'center'}));
 await page.click('#fields button.primary');
 if(!await page.locator('#result strong').count()) console.log(engine,page.url(),await page.textContent('#message'),errors);
 const id='RSSMRA80A01H501U';
 assert.equal(await page.textContent('#result strong'),id);
 for(const action of ['validate','decode']){
   await page.click('#ops a[href*="'+action+'"]');
   await page.waitForURL('**/international-tax-toolkit.html?tool='+action+'&country=IT');
   await page.locator('#fields input').first().fill(id);
   await page.locator('#fields button.primary').evaluate(button=>button.scrollIntoView({block:'center'}));
   await page.click('#fields button.primary');
   if(!await page.locator('#result strong').count()) console.log(engine,page.url(),await page.textContent('#message'),errors);
   assert.equal(await page.textContent('#result strong'),id);
   assert.equal(await page.locator('#result span').count()>0,action==='decode');
   assert.ok(!(await page.textContent('#result')).includes('Not checked'));
 }
 await page.click('#country');
 await page.fill('#find','España');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.click('#choice-ES');
 assert.deepEqual(await page.locator('#ops a').allTextContents(),['Check']);
 await page.setViewportSize({width:1280,height:910});
 if(engine==='chromium' && process.argv.includes('--capture')){
   await page.evaluate(() => Promise.all(Array.from(document.images).filter(i=>!i.hidden && i.src).map(i=>i.decode())));
   await page.screenshot({path:'screenshots/tax-v53.png'});
 }
 await page.waitForLoadState('networkidle');
 assert.ok(await page.locator('#flag').evaluate(img=>img.naturalWidth>0 && img.src.endsWith('/es.svg')));
 await page.click('#country');
 await page.fill('#find','Italia');
 await page.click('#choice-IT');
 await page.click('#advanced summary');
 await page.click('#advanced-ops a');
 await page.waitForURL('**/international-tax-toolkit.html?tool=batch&country=IT');
 const rows=[['Country','ID'],['Polska','44051401458'],['PL','44051401458']];
 const book=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),'Sheet1');
 for(const ext of ['csv','xlsx']){
   const data=ext==='csv'?Buffer.from(rows.map(r=>r.join(',')).join('\n')):XLSX.write(book,{type:'buffer',bookType:'xlsx',compression:true});
 console.log(engine,ext,'input');
 await page.setInputFiles('input[type=file]',{name:'sample.'+ext,mimeType:'application/octet-stream',buffer:Buffer.from(data)});
 await page.getByText('Validate rows',{exact:true}).click();
 await page.locator('td').filter({hasText:'Duplicate'}).first().waitFor();
 assert.equal(await page.locator('td').filter({hasText:'Formal pass'}).count(),2);
 assert.equal(await page.locator('td[data-state=pass]').count(),2);
 assert.ok(await page.locator('td[data-state=pass]').first().evaluate(cell=>cell.translate));
 assert.ok(!await page.locator('tbody tr:last-child td:nth-child(4), tr:last-child td:nth-child(4)').first().evaluate(cell=>cell.translate));
 const download=page.waitForEvent('download');
 await page.getByText('Export filtered '+ext.toUpperCase()).click();
 const file=await (await download).path();
 const report=XLSX.read(new Uint8Array(fs.readFileSync(file)),{type:'array',raw:true});
 const matrix=XLSX.utils.sheet_to_json(report.Sheets[report.SheetNames[0]],{header:1});
 assert.equal(matrix.length,3);
 assert.equal(String(matrix[1][3]),rows[1][1]);
 console.log(engine,ext,'PASS');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
 }
 }catch(e){console.error(e);process.exitCode=1}finally{server.close();server.closeAllConnections()}
});
