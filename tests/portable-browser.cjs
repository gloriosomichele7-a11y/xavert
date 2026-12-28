// Optional Playwright smoke test. Serve only the eight demo files on loopback.
const http = require("node:http");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const files = fs.readdirSync("portable");
const server = http.createServer((req,res)=>{
  const file = req.url.slice(1) || "index.html";
  if (!files.includes(file)) return res.writeHead(404).end();
  res.setHeader("Content-Type",({"html":"text/html","css":"text/css","js":"text/javascript","webmanifest":"application/manifest+json"})[file.split(".").pop()]);
  res.end(fs.readFileSync("portable/"+file));
});
async function run(){
  const browser = await chromium.launch({channel:"msedge",args:["--disable-gpu"]});
  try {
    const context = await browser.newContext({viewport:{width:360,height:720}});
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto("http://127.0.0.1:"+server.address().port+"/");
    await page.waitForFunction(()=>navigator.serviceWorker.controller !== null);
    assert.equal(await page.title(),"Lime Atlas");
    assert.equal(await page.getAttribute("footer a","href"),"mailto:hello@atlas.invalid");
    await page.fill("[type=search]","cafe");
    assert.equal(await page.locator("main nav a").count(),1);
    await page.click("#about");
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>document.activeElement.id==="about");
    const theme=()=>page.getAttribute("html","data-theme");
    const initial=await theme();
    await page.click("#theme");
    const chosen=await theme();
    assert.notEqual(chosen,initial);
    const upload=buffer=>page.setInputFiles("[type=file]",{name:"private.txt",mimeType:"text/plain",buffer});
    await upload(Buffer.from("synthetic"));
    await page.waitForSelector("#save:enabled");
    const [download]=await Promise.all([page.waitForEvent("download"),page.click("#save")]);
    assert.equal(fs.readFileSync(await download.path(),"utf8"),"synthetic");
    await upload(Buffer.from([255]));
    await page.waitForSelector("#save:disabled");
    await page.waitForFunction(()=>document.querySelector("[role=status]").textContent.includes("Cannot read"));
    const paths=await page.evaluate(async()=> {
      const cache=await caches.open((await caches.keys())[0]);
      return (await cache.keys()).map(req=>new URL(req.url).pathname).sort();
    });
    assert.deepEqual(paths,["/",...files.filter(f=>f!=="sw.js").map(f=>"/"+f)].sort());
    await context.setOffline(true);
    await page.reload();
    assert.equal(await theme(),chosen);
    assert.equal(await page.locator("main nav a").count(),2);
    await page.locator("main nav a").first().click();
    await page.click("header button");
    await page.reload();
    assert.equal(await page.getAttribute("header button","aria-pressed"),"true");
    await page.click(".shell-saved");
    assert.equal(await page.getAttribute("#xsmart-favorites a","href"),"#notes");
    await page.click("#xsmart-favorites button");
    assert.equal(await page.getAttribute("header button","aria-pressed"),"false");
    assert.equal(await page.locator("#xsmart-recents a").count(),1);
    assert.deepEqual(errors,[]);
    console.log("PASS independent shell, search, dialog, theme, UTF-8 import, export, eight offline assets");
  } finally { await browser.close(); }
}
server.listen(0,"127.0.0.1",()=>run().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close()));
