const fs = require("node:fs");
const assert = require("node:assert/strict");
const pw = require("playwright");
const spaces = require("../scripts/workspaces.json");
const catalog = require("../scripts/catalog.json");
const headers = Object.fromEntries(require("../vercel.json").headers[0].headers.map(h=>[h.key,h.value]));
const types = {js:"text/javascript",mjs:"text/javascript",css:"text/css",html:"text/html; charset=utf-8",svg:"image/svg+xml",png:"image/png",wasm:"application/wasm",webmanifest:"application/manifest+json",json:"application/json"};
const server = require("node:http").createServer((req,res)=>{
  const path = new URL(req.url,"http://localhost").pathname.slice(1) || "index.html";
  if (!/^(categorie\/|ai\/|work\/|(?:privacy-policy|terms-of-use|404|offline)\.html$|assets\/|tools\/|index.html|favicon.svg|logo-hero.svg|site.webmanifest)/.test(path)) return res.writeHead(404).end();
  fs.readFile(path,(err,body)=>{
    if (err) return res.writeHead(404).end();
    res.writeHead(200,{...headers,"Content-Type":types[path.split(".").pop()]||"application/octet-stream"});
    res.end(body);
  });
});
async function check(engine) {
  const browser = await pw[engine].launch();
  try {
    const page = await browser.newPage({baseURL:"http://127.0.0.1:"+server.address().port,serviceWorkers:"block"});
    page.setDefaultTimeout(5000);
    page.on("pageerror",err=>{ console.error(page.url(),err.message);process.exitCode=1; });
    if (process.argv.includes("--back")) {
      const pages = require("../scripts/inventory.json").files
        .map(file=>file.name).filter(name=>name.endsWith(".html"));
      await page.setViewportSize({width:320,height:640});
      const errors = [];
      for (const name of pages) {
        await page.goto("/"+name);
        if (name==="index.html") {
          assert.equal(await page.locator(".shell-back").count(),0);
          continue;
        }
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const problem = await page.evaluate(()=>{
          document.documentElement.dir="rtl";
          const buttons = document.querySelectorAll(".shell-back");
          if (buttons.length !== 1) return "count " + buttons.length;
          const el = buttons[0];
          const {x,y,width,height} = el.getBoundingClientRect();
          if (width < 44 || height < 44 || !el.contains(document.elementFromPoint(x+width/2,y+height/2)))
            return {x,y,width,height};
          if (!el.title || el.getAttribute("aria-label")!==el.title) return "label";
          el.focus();
          if (document.activeElement!==el) return "focus";
        });
        if (problem) errors.push({name,problem});
      }
      console.log(engine,pages.length,"pages",errors);
      assert.deepEqual(errors,[]);
      return;
    }
    let cancelLeave = false;
    page.on("dialog",dialog=>cancelLeave ? dialog.dismiss() : dialog.accept());
    const shots = process.argv.includes("--shots") && engine==="chromium";
    await page.setViewportSize({width:1366,height:768});
    await page.goto("/tools/markdown-editor.html");
    await page.waitForSelector(".ws-nav .shell-back");
    await page.fill("#markdownInput","Keep this draft");
    cancelLeave = true;
    const warning = page.waitForEvent("dialog");
    await page.click(".shell-back");
    assert.equal((await warning).type(),"beforeunload");
    assert.equal(await page.inputValue("#markdownInput"),"Keep this draft");
    cancelLeave = false;
    await page.fill("#markdownInput","");
    await page.click(".shell-back");
    await page.waitForURL("/");
    await page.locator(".tile.pdf").click();
    await page.waitForSelector(".ws-nav .shell-back");
    await page.evaluate(()=>document.documentElement.dir="rtl");
    assert.ok(await page.locator(".shell-back svg").evaluate(el=>getComputedStyle(el).transform.startsWith("matrix(-1")));
    await page.click(".shell-back");
    await page.waitForURL("/");
    console.log(engine,"editor protection, direct entry, RTL and internal back PASS");
    await page.goto("/tools/text-toolkit.html?tool=case");
    await page.fill("#caseInput","two words");
    const filter = page.getByPlaceholder("Find an operation");
    await filter.fill("case");
    await filter.press("Enter");
    assert.ok(await filter.evaluate(el=>document.activeElement===el));
    assert.equal(await page.inputValue("#caseOutput"),"");
    await page.press("#caseInput","Enter");
    assert.equal(await page.inputValue("#caseOutput"),"TWO WORDS");
    console.log(engine,"workspace search Enter PASS");
    if (process.argv.includes("--extra")) {
      await page.goto("/tools/compare-json.html");
      await page.fill("#compareA",'{"value":12}');
      await page.fill("#compareB",'{"value":35}');
      await page.click("#compareBtn");
      const diff = await page.innerText("#compareResult");
      assert.ok(diff.includes("value") && diff.includes("12") && diff.includes("35"),diff);
      await page.goto("/tools/regex-tester.html");
      await page.fill("#inputText","one two");
      await page.fill("#pattern","two");
      await page.click("details:has(#replacementInput) > summary");
      await page.fill("#replacementInput","three");
      await page.click("#testBtn");
      await page.waitForFunction(()=>document.querySelector("#replaceOutput").value==="one three");
      await page.goto("/tools/csv-viewer-editor.html");
      await page.click("#sampleBtn");
      assert.equal(await page.locator("#csvTable tbody input").first().inputValue(),"Alice");
      const downloaded=page.waitForEvent("download");
      await page.click("#downloadBtn");
      const csv=fs.readFileSync(await (await downloaded).path(),"utf8");
      assert.match(csv,/Alice,Developer,USA,92/);
      console.log(engine,"JSON comparison, regex substitution and CSV export PASS");
      return;
    }
    if (process.argv.includes("--reuse")) {
      await page.setViewportSize({width:1366,height:640});
      await page.goto("/tools/text-toolkit.html?tool=case");
      await page.fill("#caseInput","two  words");
      await page.click("#caseBtn");
      assert.equal(await page.inputValue("#caseOutput"),"TWO  WORDS");
      await page.click('.ws-nav [data-operation-key="spaces"]');
      await page.click(".ws-reuse");
      await page.click("#spacesBtn");
      assert.equal(await page.inputValue("#spacesOutput"),"TWO WORDS");
      await page.click(".shell-back");
      await page.waitForURL(/tool=case/);
      assert.equal(await page.inputValue("#caseInput"),"two  words");
      await page.goto("/tools/pdf-toolkit.html?tool=split");
      const pdf = await page.evaluate(async () => {
        await window.loadToolLibrary("PDFLib");
        const doc=await PDFLib.PDFDocument.create();
        doc.addPage();
        return Array.from(await doc.save());
      });
      await page.setInputFiles("#splitFile",{name:"fixture.pdf",mimeType:"application/pdf",buffer:Buffer.from(pdf)});
      await page.fill(".ws-nav input","rotate");
      await page.click('.ws-nav [data-operation-key="rotate"]');
      await page.click(".ws-reuse");
      assert.equal(await page.locator("#rotateFile").evaluate(el=>el.files[0].size),pdf.length);
      await page.goto("/tools/image-toolkit.html");
      await page.setInputFiles("#imageFile","assets/images/apple-touch-icon.png");
      await page.fill("#resizeWidth","60");
      await page.fill("#resizeHeight","60");
      await page.click("#processBtn");
      await page.getByText("Use result as input",{exact:true}).click();
      await page.waitForFunction(()=>!document.querySelector("#processBtn").disabled);
      assert.equal(await page.locator("#imageFile").evaluate(async el=>(await createImageBitmap(el.files[0])).width),60);
      console.log(engine,"text, PDF and image reuse PASS");
      return;
    }
    for (const width of shots?[1366,768,390]:[1366,320]) {
      await page.setViewportSize({width,height:width>900?640:844});
      for (const theme of shots?["light","dark"]:["light"]) {
        await page.goto("/");
        await page.evaluate(t=>localStorage.setItem("xavert-home-theme-v1",t),theme);
        await page.reload();
        const snap = async name=>{
          const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
          if (overflow>1) throw Error(name+" overflow "+overflow);
          if (shots) await page.screenshot({path:"screenshots/v59/"+width+"-"+theme+"-"+name+".png",fullPage:name==="home"});
        };
        assert.equal(await page.locator(".shell-back").count(),0);
        await snap("home");
        assert.equal(await page.locator(".tile").count(),8);
        if (width <= 390) {
          const cards = await page.locator(".tile").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
          assert.equal(new Set(cards.map(c=>c.y)).size,4);
          for (const [i,c] of cards.entries()) {
            assert.equal(c.y,cards[i-i%2].y);
            assert.equal(c.x,cards[i%2].x);
            assert.ok(Math.abs(c.width-cards[0].width)<1);
            assert.ok(Math.abs(c.height-cards[0].height)<1);
          }
        }
        if (shots && width===1366) await page.locator("#top .brand").screenshot({path:"screenshots/v59/logo-"+theme+".png"});
        for (const [id,[title,,,keys]] of Object.entries(spaces)) {
          await page.locator(".tile."+id).click();
          await page.waitForSelector(".ws-nav."+id);
          const active=page.locator(".ws-nav [aria-current]");
          assert.equal(await active.count(),1,title);
          assert.ok(await page.locator("main input:visible,main textarea:visible,main button:visible,main select:visible").count(),title);
          console.log(engine,width,theme,title,await active.textContent());
          const back = page.getByRole("button",{name:"Go back",exact:true});
          assert.equal(await back.count(),1);
          const box = await back.evaluate(el => {
            const rect = el.getBoundingClientRect();
            return [rect.width,rect.height,el.offsetWidth,el.offsetHeight];
          });
          console.log("Back target",id,box);
          assert.ok(box.every(size => size >= 44), JSON.stringify(box));
          await snap(id);
          await page.goto("/");
        }
      }
    }
    if (engine!=="chromium" || shots) return;
    await page.setViewportSize({width:1366,height:640});
    for (const [slug,tool] of Object.entries(catalog)) {
      if (tool.suspended) continue;
      await page.goto("/tools/"+slug+".html");
      await page.waitForSelector(".ws-nav");
      const info=await page.evaluate(()=>{
        const adapter=window.workspaceAdapter;
        const items=window.xavertOperations.filter(o=>o.slug===adapter?.engine && !adapter.fixed);
        for (const o of items) {
          const el=[...document.querySelectorAll(".ws-nav a")].find(a=>new URL(a.href).searchParams.get("tool")===o.key && a.pathname.endsWith("/"+o.slug+".html"));
          if (!el) throw Error(o.slug+"/"+o.key);
          el.click();
          if (adapter.current()!==o.key || !el.matches("[aria-current]")) throw Error(o.key);
        }
        return [items.length,!!document.querySelector(".ws-nav [aria-current]"),document.documentElement.scrollWidth-innerWidth];
      });
      console.log(slug,...info);
      if (!info[1] || info[2]>1) process.exitCode=1;
    }
    for (const sample of ["Compare costs for 2026","Résumé 東京 — 42%","Always verify https://example.org"]) {
      await page.goto("/tools/ai-brief-builder.html");
      await page.fill("#briefGoal",sample);
      await page.click("#buildBriefBtn");
      assert.ok((await page.inputValue("#briefOutput")).includes(sample));
      await page.goto("/tools/ai-response-reviewer.html");
      await page.fill("#reviewResponse",sample);
      await page.click("#reviewBtn");
      assert.equal(await page.locator("#reviewResults .review-item").count(),6);
      console.log(sample,await page.innerText("#reviewSummary"));
    }
  } finally {await browser.close();}
}
server.listen(0,"127.0.0.1",async()=>{
  for (const engine of (process.argv[2]||"chromium,firefox,webkit").split(",")) {
    try {await check(engine);} catch (err) {console.error(engine,err);process.exitCode=1;}
  }
  server.close();
});
