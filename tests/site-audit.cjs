// Run from the repository root. No user files or external HTTP services needed.
const fs=require("node:fs"), path=require("node:path"), http=require("node:http");
const {spawn}=require("node:child_process");
const os=require("node:os");
const pages=["/",...fs.readdirSync("categorie").map(f=>"/categorie/"+f),"/work/","/ai/",...fs.readdirSync(".").filter(f=>f.endsWith(".html")&&f!=="index.html").map(f=>"/"+f),
  ...fs.readdirSync("tools").filter(f=>f.endsWith(".html")).map(f=>"/tools/"+f)];
const source=fs.readFileSync("assets/js/index.js","utf8");
const aliases=JSON.parse(source.split("const operationAliases = ")[1].split(/;\r?\n/)[0]);
const actions=Object.entries(aliases).map(([id,[title,it]])=>{
  const [slug,key]=id.split("/");
  return {title,it,href:"tools/"+slug+".html?tool="+key};
});
const online=process.argv.includes("--cdn");
const profile=fs.mkdtempSync(path.join(os.tmpdir(),"xavert-audit-"));
const missing=new Set();
function observe() {
  window.problems=[];
  window.addEventListener("securitypolicyviolation",e=>problems.push("CSP "+e.effectiveDirective+" "+e.blockedURI.slice(0,100)));
  window.addEventListener("error",e=>{if(e.message) problems.push(e.message+" @"+e.lineno)});
  window.addEventListener("unhandledrejection",e=>problems.push(String(e.reason)));
  console.error=(...args)=>problems.push(args.map(String).join(" ").slice(0,160));
  window.confirm=()=>false;
  window.alert=()=>{};
  window.downloads=[];
  const create=URL.createObjectURL.bind(URL);
  const sizes=new Map(); window.exportsToCheck=[];
  URL.createObjectURL=b=>{const url=create(b);sizes.set(url,b);return url;};
  HTMLAnchorElement.prototype.click=function(){const blob=sizes.get(this.href); if(blob)exportsToCheck.push([this.download,blob]); downloads.push([this.download,blob?.size||this.href.length]);};
  const add=EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener=function(name,...args){
    if(name==="click")this._click=true;
    return add.call(this,name,...args);
  };
}
async function inspect(pages,actions,online) {
  const report={},frame=document.querySelector("iframe");
  const sleep=n=>new Promise(r=>setTimeout(r,n));
  const links=[];
  const canonical=p=>p.replace(/\/index\.html$/,"/");
  const sitemap=[...new DOMParser().parseFromString(await (await fetch("/sitemap.xml")).text(),"application/xml").querySelectorAll("loc")].map(e=>e.textContent);
  const load=async p=>{
    await new Promise(resolve=>{frame.onload=resolve;frame.src=p;});
    await sleep(p.includes("pdf-toolkit")?80:12);
    // Dynamic imports need not finish before load. Do not tear down a frame
    // while it is still requesting the shared search module.
    if (frame.contentDocument.getElementById("header-search")) {
      const url = location.origin + "/assets/js/header-search.js";
      const ready = () => frame.contentWindow.performance.getEntriesByName(url).length;
      for(let n=0;n<100 && !ready();n++) await sleep(20);
      if(!ready()) throw Error("Missing search module on "+p);
    }
  };
  const broken=[],search=[],deep=[],seo=[];
  for(const p of pages){
    frame.width=1366;
    await load(p);
    const w=frame.contentWindow,d=w.document,$=q=>d.querySelector(q),all=q=>[...d.querySelectorAll(q)];
    const row=report[p]={errors:w.problems,alerts:[],related:all(".related-tool-card").length,downloads:w.downloads};
    const direct={
      "/tools/compose-pdf.html":"#composeTool",
      "/tools/image-redact-annotate.html":"#redactOptions",
      "/tools/bulk-rename.html":"#renamePanel",
      "/tools/zip-manager.html":"#zipPanel",
      "/tools/smart-spreadsheet-compare.html":"#compareOpen",
      "/tools/merge-pdf.html":"#mergeBtn",
      "/tools/split-pdf.html":"#splitMode",
      "/tools/compress-pdf.html":"#compressLevel",
      "/tools/pdf-to-jpg.html":"#pdfToJpgBtn",
      "/tools/resize-image.html":"#resizeWidth",
      "/tools/compress-image.html":"#compressQuality",
      "/tools/convert-image.html":"#outputFormat",
      "/tools/csv-to-excel.html":"[data-input=csvXlsxFile]",
      "/tools/excel-to-csv.html":"[data-input=xlsxCsvFile]",
      "/tools/format-json.html":"#jsonInput",
      "/tools/compare-json.html":"#compareA",
      "/tools/age-calculator.html":"#birthDate",
      "/tools/password-generator.html":"#passwordLength",
      "/tools/encode-url.html":"#encodeInput",
      "/tools/decode-url.html":"#decodeInput"
    }[p];
    if(direct && (!$(direct)?.getClientRects().length || w.problems.length))row.alerts.push("direct access "+direct);
    if(d.body.dataset.startOperation && (!direct || !$(".op-menu")?.hidden || !$(".op-bar a")?.offsetHeight))
      row.alerts.push("standalone operation");
    const ids=all("[id]").map(e=>e.id);
    row.ids=ids;
    const dup=ids.filter((id,i)=>ids.indexOf(id)!==i);
    if(dup.length)row.alerts.push("duplicate IDs "+dup);
    const miss=all("label[for]").filter(e=>!e.control).map(e=>e.htmlFor);
    if(miss.length)row.alerts.push("label targets "+miss);
    row.labels=all("input:not([type=hidden]),textarea,select").filter(e=>!e.labels.length&&!e.getAttribute("aria-label")&&!e.getAttribute("aria-labelledby")&&!e.title).map(e=>e.id||e.type);
    row.buttons=all("button").filter(b=>!b._click&&!b.onclick&&!b.closest("form")&&!Object.keys(b.dataset).length).map(b=>b.id||b.textContent.trim().slice(0,20));
    if(all("h1").length!==1||all("main").length!==1)row.alerts.push("h1/main "+all("h1").length+"/"+all("main").length);
    if(!$("html").lang||!d.title||!$("meta[name=viewport]"))row.alerts.push("missing document metadata");
    const url="https://xavert.com"+p;
    const indexable=!$("meta[name=robots]")?.content.includes("noindex");
    if(indexable!==sitemap.includes(url))seo.push([p,"sitemap",indexable]);
    if(indexable){
      if($("link[rel=canonical]")?.href!==url)seo.push([p,"canonical",$("link[rel=canonical]")?.href]);
      if(!$("meta[name=description]")?.content)seo.push([p,"description"]);
      if($("meta[property='og:url']")?.content!==url)seo.push([p,"og:url"]);
    }
    for(const script of all("script[type='application/ld+json']"))try{JSON.parse(script.textContent)}catch{seo.push([p,"JSON-LD"])}
    for(const a of all("a[href],link[rel=stylesheet],img[src],script[src],link[rel=icon]")){
      const u=new URL(a.href||a.src,w.location);
      if(u.origin===location.origin)links.push([p,canonical(u.pathname),u.hash]);
    }
    if(p==="/"){
      const cards=all(".card-link");
      if($("#xavert-smart-start,#quick-start-title"))row.alerts.push("obsolete homepage section");
      const operations=w.xavertOperations;
      if(!operations?.length || new Set(operations.map(o=>o.slug)).size!==16)row.alerts.push("missing operation catalog");
      const previous=actions.splice(0);
      actions.push(...operations);
      const field=$("#toolSearch");
      for(const query of ["pdf","image","convert","rotate pages"]){
        field.value=query;
        field.dispatchEvent(new w.Event("input"));
        if(all(".search-result-item").length<2)search.push(query);
        field.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Enter",bubbles:true}));
        if($("#searchResults").hidden)search.push("ambiguous "+query);
      }
      field.focus();
      field.value="Compose PDF";
      field.dispatchEvent(new w.Event("input"));
      field.dispatchEvent(new w.KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true}));
      if(!d.getElementById(field.getAttribute("aria-activedescendant"))?.href.endsWith("/tools/compose-pdf.html"))row.alerts.push("keyboard search");
      field.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
      if(!$("#searchResults").hidden||field.getAttribute("aria-expanded")!=="false")row.alerts.push("Escape");
      row.cards=cards.map(a=>a.pathname);
      for(const entry of [...cards.map(a=>({title:a.querySelector("h3").textContent.trim(),href:a.getAttribute("href")})),...actions,...previous,...previous.map(a=>({title:a.it,href:a.href}))]){
        const field=$("#toolSearch");
        field.value=entry.title;
        field.dispatchEvent(new w.Event("input"));
        const route=entry.href.slice(6).replace(".html?tool=","/");
        const destination=cards.find(card=>card.dataset.operation===route)?.getAttribute("href")||entry.href;
        if(!all(".search-result-item").some(a=>a.getAttribute("href")===destination))search.push(entry.title);
      }
      $("#toolSearch").value="";
      $("#toolSearch").dispatchEvent(new w.Event("input"));
      if(all(".tile").length!==7)row.alerts.push("category links");
      for(const [query,target] of [["unisci pdf","merge-pdf.html"],["rimuovi sfondo","background-remover.html"]]){
        field.value=query;
        field.dispatchEvent(new w.Event("input"));
        if(!all(".search-result-item").some(a=>a.href.endsWith(target)))search.push(query);
      }
      field.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Escape"}));
      $(".theme-toggle").click();
      if(d.documentElement.dataset.homeTheme!=="dark")row.alerts.push("theme");
      $(".theme-toggle").click();
    }
    row.contrast=[];
    const toggle=$(".theme-toggle");
    if(!toggle)row.alerts.push("missing theme");
    else {
      for(const dark of [true,false]){
        toggle.click();
        await new Promise(resolve => w.requestAnimationFrame(resolve));
        if((dark && w.getComputedStyle(d.body).backgroundColor!=="rgb(17, 26, 42)") ||
           toggle.getAttribute("aria-pressed")!==String(dark))row.alerts.push("theme state");
        const luminance=rgb=>rgb.slice(0,3).reduce((sum,c,i)=>{
          const v=c/255;
          return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
        },0);
        for(const e of all("body *")){
          if(!e.getClientRects().length||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
          const style=w.getComputedStyle(e);
          let bg;
          for(let el=e;el;el=el.parentElement){
            const cs=w.getComputedStyle(el);
            if(cs.backgroundImage!=="none")break;
            const parts=cs.backgroundColor.match(/[\d.]+/g)?.map(Number);
            if(parts?.length===3){bg=luminance(parts);break;}
          }
          if(bg===undefined||!style.color.startsWith("rgb("))continue;
          const fg=luminance(style.color.match(/\d+/g).map(Number));
          if((Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)<4.5)row.contrast.push((dark?"dark ":"light ")+e.tagName+"."+e.className+" "+style.color+" "+bg.toFixed(2));
        }
      }
    }
    if(row.contrast.length)row.alerts.push("contrast "+row.contrast[0]);
    row.widths=[];
    if(d.documentElement.lang!=="en")row.alerts.push("native language");
    const mode=$(".theme-toggle");
    const widths=[320,375,390,430,768,1024,1366,1920];
    const sample=$(".xe-header h1, .tile.foto strong, .tool strong, .tool-hero h1, main h1");
    const leaf=sample && [...sample.childNodes].find(n=>n.nodeType===3 && n.textContent.trim());
    const saved=leaf?.textContent;
    const footerLabels=all(".xavert-site-footer__link span");
    const nativeLabels=footerLabels.map(label=>label.textContent);
    const translatedLabels=["Informativa sulla privacy","Termini e condizioni di utilizzo","Kontaktaufnahme"];
    row.matrix=[];
    for(const dark of [false,true]){
      if(dark)mode.click();
      for(const width of widths){
        frame.width=width;
        for(const extended of [false,true]){
          if(leaf)leaf.textContent=extended?saved+" · Translated heading with additional words":saved;
          const root=d.documentElement;
          if(width<=768){
            footerLabels.forEach((label,i)=>label.textContent=extended?translatedLabels[i]:nativeLabels[i]);
            for(const label of footerLabels){
              const link=label.closest("a"),icon=link.querySelector("svg");
              const bounds=link.getBoundingClientRect();
              if(bounds.width>link.parentElement.clientWidth+1 || link.scrollWidth>link.clientWidth+1 ||
                 label.scrollWidth>label.clientWidth+1 || icon.getBoundingClientRect().width<17 ||
                 (!label.textContent.includes(" ") && label.offsetHeight>parseFloat(w.getComputedStyle(label).lineHeight)+1))
                row.alerts.push("footer "+width+" "+label.textContent);
            }
          }
          if(root.scrollWidth>width+2)row.widths.push([width,root.scrollWidth,dark,extended]);
          for(const el of all(".xe-header,.xe-bar,.xe-view,.site-header")){
            if(!el.getClientRects().length)continue;
            const boxes=[...el.children].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect());
            if(boxes.some((a,i)=>boxes.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2 &&
              Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)))row.alerts.push("overlap "+width+" "+el.className);
          }
          row.matrix.push([width,dark,extended]);
        }
      }
      if(leaf)leaf.textContent=saved;
      footerLabels.forEach((label,i)=>label.textContent=nativeLabels[i]);
      if(dark)mode.click();
    }
    const badge=p==="/" ? $('.tile.foto strong') : $(".tool strong, .tool-hero h1");
    if(badge && !badge.translate)row.alerts.push("translation disabled");
    if(p==="/" && (!badge || !badge.translate))row.alerts.push("image shortcut translation");
    const original=badge?.textContent;
    if(badge)badge.textContent="Immagini e contenuti multimediali";
    for(const width of widths){
      frame.width=width;
      const root=d.documentElement;
      if(root.scrollWidth>width+2)row.widths.push([width,root.scrollWidth]);
      if(badge && (!badge.clientWidth || badge.scrollWidth>badge.clientWidth ||
        badge.scrollHeight>badge.clientHeight
        )){
        row.alerts.push("translated heading at "+width);
      }
    }
    if(badge)badge.textContent=original;
    frame.width=375;
    const slug=p.split("/").pop().split(".")[0];
    const visible=e=>e&&!e.disabled&&e.getClientRects().length;
    const picker=$(".op-menu");
    if(visible(picker)){
      const cards=all(".op-card");
      if(cards.length<2 || !cards.every(c=>c.querySelector("svg path") && c.querySelector("strong") && c.querySelector("span")))row.alerts.push("operation cards");
      cards[0].click();
      if(visible(picker) || !visible($(".op-back")))row.alerts.push("operation navigation");
    }
    const upload=(selector,data,name,type)=>{
      const dt=new w.DataTransfer();
      dt.items.add(new w.File([data],name,{type}));
      $(selector).files=dt.files;
      $(selector).dispatchEvent(new w.Event("change",{bubbles:true}));
    };
    if(slug==="agenda-assistiti"){
      const session={format:"xavert-agenda-session",version:1,sources:[{id:"1",fileName:"test.pdf",
        operator:"Example",warnings:[],visits:[{patient:"Demo",date:"2026-01-01",time:"13:00"}]}]};
      upload("#session-file",JSON.stringify(session),"test.json","application/json");
      await sleep(70);
      session.sources[0].visits[0].date="2026-02-31";
      upload("#session-file",JSON.stringify(session),"bad.json","application/json");
      await sleep(70);
      if(!$("#status").classList.contains("is-error")||$("#stat-visits").textContent!=="1")row.alerts.push("session validation");
    }
    if(slug==="data-converter")upload("#csvXlsxFile","A,B,C\n1,2,3","test.csv","text/csv");
    if(slug==="file-hash-checker")upload("#fileInput","Example","test.txt","text/plain");
    if(["pdf-toolkit","image-toolkit","qr-generator"].includes(slug)){
      if (slug==="pdf-toolkit") await w.loadPdfEncoder();
      else await w.loadToolLibrary("jspdf");
      const pdf=new w.jspdf.jsPDF();
      const canvas=d.createElement("canvas");
      canvas.width=canvas.height=8;
      pdf.addImage(canvas.toDataURL("image/jpeg"),"JPEG",0,0,8,8);
      pdf.addPage();
      pdf.addImage(canvas.toDataURL("image/png"),"PNG",0,0,8,8);
      if(!pdf.output().startsWith("%PDF-")||pdf.getNumberOfPages()!==2)row.alerts.push("PDF image export");
    }
    if(["markdown-editor","svg-toolkit"].includes(slug)){
      const clean=w.DOMPurify.sanitize('<svg><circle r="2" onclick="void 0"/></svg>');
      if(!clean.includes("circle")||clean.includes("onclick"))row.alerts.push("SVG sanitization");
    }
    if(slug==="yaml-json-converter"){
      const yaml=w.jsyaml;
      if(yaml.load(yaml.dump({items:[1,2]})).items[1]!==2)row.alerts.push("YAML round trip");
    }
    if(slug==="image-toolkit"){
      const decoder=await import("/assets/js/vendor/heic-to@1.6.7/heic-to.mjs");
      if(typeof decoder.heicTo!=="function" || await decoder.isHeic(new Blob(["example"])))row.alerts.push("HEIC decoder");
    }
    if(slug==="open-graph-generator"){
      const field=$("#imageUrl");
      field.value="https://example.invalid/private-test.png";
      field.dispatchEvent(new w.Event("input",{bubbles:true}));
      if($("#previewImage").style.backgroundImage!=="none")row.alerts.push("Remote preview requested");
      field.value="";
      field.dispatchEvent(new w.Event("input",{bubbles:true}));
    }
    if(slug==="background-remover"){
      const lib=await import("/assets/js/vendor/@huggingface-transformers@3.7.6/transformers.mjs");
      if(typeof lib.pipeline!=="function"||typeof lib.RawImage?.fromBlob!=="function"||!lib.env?.backends?.onnx?.wasm)row.alerts.push("Transformers import");
    }
    if(slug==="image-upscaler"){
      const loadLibrary=path=>new Promise((resolve,reject)=>{
        const script=d.createElement("script");
        script.src="/assets/js/vendor/"+path;
        script.onload=resolve;
        script.onerror=()=>reject(Error(path));
        d.head.append(script);
      });
      await loadLibrary("@tensorflow-tfjs@4.22.0/tf.min.js");
      if(typeof w.tf?.ready!=="function")row.alerts.push("TensorFlow import");
      for(const profile of ["Slim","Medium"])for(const scale of [2,3,4]){
        await loadLibrary("@upscalerjs-esrgan-"+profile.toLowerCase()+"@1.0.0/"+scale+"x.min.js");
        if(w["ESRGAN"+profile+scale+"x"]?.scale!==scale)row.alerts.push(profile+scale);
      }
      await loadLibrary("upscaler@1.0.0/upscaler.min.js");
      if(typeof w.Upscaler!=="function")row.alerts.push("Upscaler import");
    }
    if(slug==="pdf-workspace"){
      await w.loadToolLibrary("PDFLib");
      const pdf=await w.PDFLib.PDFDocument.create();
      pdf.addPage().drawText("Example");
      upload("#xw-file",await pdf.save(),"test.pdf","application/pdf");
    }
    if(slug==="word-toolkit"){
      await w.loadToolLibrary("JSZip");
      const zip=new w.JSZip();
      zip.file("[Content_Types].xml",'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
      zip.file("word/document.xml",'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Example</w:t></w:r></w:p></w:body></w:document>');
      upload("#docxInput",await zip.generateAsync({type:"blob"}),"example.docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    }
    if(["image-redact-annotate","color-palette-extractor","image-toolkit","image-metadata-exif-cleaner","qr-code-scanner-reader","background-remover"].includes(slug)){
      const c=d.createElement("canvas");
      c.width=c.height=160;
      c.getContext("2d").fillRect(0,0,80,160);
      if(slug==="qr-code-scanner-reader"){
        const script=d.createElement("script");
        script.src="/assets/js/vendor/qrcode.min.js";
        await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;d.head.append(script)});
        await w.QRCode.toCanvas(c,"XAVERT smoke test");
      }
      upload("input[type=file]",await new Promise(r=>c.toBlob(r)),"sample.png","image/png");
    }
    if(slug==="unit-converter")$("#inputValue").value="42";
    if(slug==="markup-generator")for(const e of all("#schemaFields input"))e.value=e.type==="url"?"https://example.org":"Example";
    row.samples=0;
    for(const b of all("[data-sample-loader],#sampleBtn,#briefExampleBtn,#reviewExampleBtn")){
      if(!b.disabled&&b.getClientRects().length){b.click();row.samples++;}
    }
    await sleep(85);
    if(slug==="image-toolkit"){$("#resizeWidth").value="100";$("#resizeHeight").value="100";}
    if(slug==="image-redact-annotate"){
      for(let n=0;n<100&&$("#processBtn").disabled;n++)await sleep(50);
      $("#markAdd").click();
    }
    const libraryTool=["image-metadata-exif-cleaner","javascript-formatter-minifier","qr-code-scanner-reader","svg-toolkit"].includes(slug);
    if(libraryTool)await sleep(800);
    // Wait for synthetic image decoding before triggering generation.
    if(slug==="favicon-generator"){
      for(let n=0;n<100&&$("#generateBtn").disabled;n++)await sleep(50);
    }
    if(slug==="pdf-workspace"){
      for(let n=0;n<100&&!visible($(".op-card"));n++)await sleep(30);
      $(".op-card").click();
    }
    const primary=all("button[data-primary-action],#xw-apply,#export-xlsx").find(visible);
    const outputs=()=>JSON.stringify(all("textarea,input").map(e=>e.value))+d.body.innerText;
    const before=outputs();
    if(primary&& !["pdf-toolkit","image-to-text-ocr","background-remover","image-upscaler"].includes(slug)){
      row.primary=primary.id||primary.textContent.trim();
      primary.click();
      await sleep(libraryTool?1500:225);
      if (slug==="word-toolkit") {
        for(let n=0;n<150 && primary.disabled;n++) await sleep(50);
        if(primary.disabled)row.alerts.push("DOCX extraction timeout");
      }
      row.changed=outputs()!==before;
    }
    if(slug==="javascript-formatter-minifier"){
      const waitForWorker=async()=>{
        for(let n=0;n<100 && $("#processBtn").disabled;n++)await sleep(50);
      };
      await waitForWorker();
      if(!$("#outputCode").value.trim().includes("\n"))row.alerts.push("JS beautify");
      $("#operationSelect").value="minify";
      $("#operationSelect").dispatchEvent(new w.Event("change"));
      $("#processBtn").click();
      await waitForWorker();
      if(!$("#outputCode").value.trim()||$("#outputCode").value.trim().includes("\n"))row.alerts.push("JS minify");
    }
    if(slug==="favicon-generator"){
      for(let n=0;n<100&&!visible($("#downloadZipBtn"));n++)await sleep(50);
    }
    const save=all("button").find(b=>visible(b)&&/^(download|scarica)/i.test(b.textContent.trim())&&b!==primary);
    if(save){
      const previous=row.downloads.length;
      save.click();
      await sleep(140);
      if(slug==="favicon-generator"){
        for(let n=0;n<100&&row.downloads.length===previous;n++)await sleep(50);
        if(row.downloads.length===previous)row.alerts.push("favicon download timeout");
      }
    }
    if(slug==="image-redact-annotate"&&!row.downloads.length)row.alerts.push("redaction download");
    if(slug==="markdown-editor"){
      $("#markdownInput").value="![Example](/preview-request.png)";
      $("#updateBtn").click();
      if($("#previewBox img[src]"))row.alerts.push("Markdown external media");
    }
    if(slug==="json-toolkit"){
      $("#jsonInput").value="{broken";
      $("#validateBtn").click();
      await sleep(25);
      if(!all(".message-error,.error,[role=alert]").some(e=>e.textContent.trim()))row.alerts.push("invalid JSON feedback");
    }
    row.messages=all(".message,[role=status]").filter(visible).map(e=>e.textContent.trim().slice(0,90)).filter(Boolean).slice(0,3);
    row.after=d.documentElement.scrollWidth;
    if(row.after>377)row.alerts.push("mobile overflow after action");
    if(row.downloads.some(([name,size])=>!name||!(size>0)))row.alerts.push("empty download");
    if (slug==="qr-code-scanner-reader"&&$("#decodedText").value!=="XAVERT smoke test")row.alerts.push("QR decode");

    if (libraryTool&&row.messages.some(m=>/could not|failed|not available/i.test(m)))row.alerts.push("Local library processing");
    if (slug==="word-toolkit"&&!$("#textOutput").value.includes("Example")) row.alerts.push("DOCX extraction");
    if (slug==="agenda-assistiti"&&!row.downloads.some(([name])=>name.endsWith(".xlsx")))row.alerts.push("Agenda XLSX");
    row.outputs=all("textarea[readonly]").filter(e=>e.value).map(e=>e.id);
    row.verified=[];
    for(const [name,blob] of w.exportsToCheck){
      try {
        if(/\.xlsx$/i.test(name) && w.XLSX){
          const book=w.XLSX.read(await blob.arrayBuffer(),{type:"array"});
          if(!book.SheetNames.length||!book.Sheets[book.SheetNames[0]]["!ref"])throw Error("empty workbook");
        }else if(/\.pdf$/i.test(name) && slug==="pdf-workspace"){
          const pdf=await w.PDFLib.PDFDocument.load(await blob.arrayBuffer());
          if(pdf.getPageCount()!==1||pdf.getPage(0).getRotation().angle!==90)throw Error("rotation");
        }else if(/\.json$/i.test(name))JSON.parse(await blob.text());
        else if(/\.png$/i.test(name)){
          const bmp=await createImageBitmap(blob);
          if(!bmp.width||!bmp.height)throw Error("dimensions");
          bmp.close();
        }else if(/\.csv$/i.test(name)){
          const csv=await blob.text();
          if(!csv.trim() || (slug==="csv-viewer-editor"&&!csv.includes("Alice,Developer,USA,92")) ||
            (slug==="spreadsheet-toolkit"&&!csv.includes('"Notebook","Office","18","126"')))throw Error("CSV values");
        }else continue;
        row.verified.push(name);
      }catch(err){row.alerts.push(name+" "+err.message);}
    }
    if(slug==="pdf-workspace"&&!row.verified.some(n=>n.endsWith(".pdf")))row.alerts.push("PDF not verified");
    row.errors=[...w.problems];
    row.alerts.push(...row.errors.filter(e=>e.startsWith("CSP ")));
    if(row.errors.length)row.alerts.push("runtime error");
    if(p.startsWith("/tools/")&&!["agenda-assistiti","pdf-workspace"].includes(slug)&&!row.related)row.alerts.push("missing related");
  }
  for(const [from,to,hash] of links){
    if(!pages.includes(to)&&!to.startsWith("/assets/")&&!/\.(svg|png|ico)$/.test(to))broken.push([from,to]);
    else if(hash&&report[to]&&!report[to].ids.includes(decodeURIComponent(hash.slice(1))))broken.push([from,to,hash]);
  }
  const legacy=["pdf-toolkit.html?tool=compose","image-toolkit.html?tool=redact",
    "file-toolkit.html?tool=rename","file-toolkit.html?tool=zip","spreadsheet-toolkit.html#compare"];
  for(const entry of [...actions,...legacy.map(path=>({href:"tools/"+path}))]){
    await load("/"+entry.href);
    const d=frame.contentDocument, target=new URL(frame.src).searchParams.get("tool");
    const selectors=[...d.querySelectorAll("select")].filter(s=>[...s.options].some(o=>o.value===target));
    if(new URL(frame.src).hash==="#compare") {
      if(!d.querySelector("#compare:target #compareOpen"))deep.push([entry.href,"missing compare target"]);
      continue;
    }
    const button=[...d.querySelectorAll(".op-card")].find(b=>b.dataset.operationKey===target);
    const preferred=[...d.querySelectorAll("[data-mode-link]")].find(a=>a.dataset.modeLink===target);
    if(preferred && d.querySelector("link[rel=canonical]").href!=="https://xavert.com"+preferred.pathname)
      deep.push([entry.href,"wrong preferred URL"]);
    if(!button || d.querySelector(".op-bar")?.hidden!==false ||
      d.querySelector(".op-current")?.textContent!==button.querySelector("strong").textContent)
      deep.push([entry.href,"wrong active operation"]);
    if(selectors.length && !selectors.some(s=>s.value===target))deep.push([entry.href,selectors.map(s=>s.id+"="+s.value)]);
    const page=report[new URL(frame.src).pathname],w=frame.contentWindow;
    const visible=e=>!e.disabled&&e.getClientRects().length;
    const get=id=>d.getElementById(id);
    if(entry.href.includes("image-toolkit")){
      const c=d.createElement("canvas");
      c.width=c.height=160;
      c.getContext("2d").fillRect(0,0,80,160);
      const dt=new w.DataTransfer();
      dt.items.add(new w.File([await new Promise(r=>c.toBlob(r))],"example.png",{type:"image/png"}));
      get("imageFile").files=dt.files;
      get("imageFile").dispatchEvent(new w.Event("change"));
      await sleep(120);
      for(const field of ["resizeWidth","resizeHeight","cropWidth","cropHeight"])get(field).value="90";
      get("watermarkText").value="Test";
      if(target==="redact")get("markAdd").click();
      get("processBtn").click();
      for(let n=0;n<40&&get("downloadBtn").disabled;n++)await sleep(50);
      if(get("downloadBtn").disabled)page.alerts.push("image "+target);
      else {
        get("downloadBtn").click();
        await sleep(80);
        if(!w.downloads.some(([name,size])=>name&&size>0))page.alerts.push("image download "+target);
      }
    }
    if(/(text|url)-toolkit/.test(entry.href)){
      const sample=[...d.querySelectorAll("[data-sample-loader]")].find(visible);
      if(sample)sample.click();
      if(target==="slug")get("slugInput").value="XAVERT Example";
      await sleep(35);
      const action=[...d.querySelectorAll("[data-primary-action]")].find(visible);
      if(!action)page.alerts.push("primary "+target);
      else action.click();
      await sleep(35);
      if([...d.querySelectorAll(".message-error")].some(visible))page.alerts.push("sample "+target);
      if(target==="slug"&&get("slugOutput").value!=="xavert-example")page.alerts.push("slug output");
    }
    if(w.problems.length)page.alerts.push("deep link "+target+" "+w.problems[0]);
  }
  const count=Object.values(report).reduce((n,row)=>n+row.downloads.length,0);
  if(count<51)report["/"].alerts.push("fewer than 51 downloads");
  for(const row of Object.values(report))delete row.ids;
  return {report,broken,seo,search,deep,actionCount:actions.length,links:links.length,sitemap:sitemap.length};
}
let child,done=false;
const timeout=setTimeout(()=>finish("timeout"),540000);
function finish(error){
  if(done)return;
  done=true;
  clearTimeout(timeout);
  if(error){console.error(error);process.exitCode=1;}
  child?.kill();
  server.close();
  server.closeAllConnections();
}
const server=http.createServer((req,res)=>{
  const p=new URL(req.url,"http://localhost").pathname;
  if(p==="/audit"){
    res.setHeader("Content-Type","text/html; charset=utf-8");
    return res.end('<!doctype html><iframe height="900"></iframe><script>('+inspect+')('+JSON.stringify(pages)+','+JSON.stringify(actions)+','+online+').catch(e=>({error:e.stack})).then(x=>fetch("/report",{method:"POST",body:JSON.stringify(x)}))</script>');
  }
  if(p==="/report"&&req.method==="POST"){
    let data="";
    req.on("data",b=>data+=b);
    req.on("end",()=>{
      res.end();
      const result=JSON.parse(data);
      for(const [p,row] of Object.entries(result.report||{})) {
        if(row.alerts.length||row.widths.length||row.labels.length)console.log(p,row.alerts,row.errors,row.labels,row.messages);
      }
      result.missing=[...missing];
      const file=path.join(os.tmpdir(),online?"xavert-audit-cdn.json":"xavert-audit-result.json");
      fs.writeFileSync(file,JSON.stringify(result,null,2));
      console.log(file, Object.keys(result.report||{}).length,"pages",result.actionCount,"actions",result.links,"links");
      finish(result.error||Object.values(result.report).some(row=>row.alerts.length||row.widths.length||row.labels.length)||result.broken.length||result.seo.length||result.search.length||result.deep.length||missing.size);
    });
    return;
  }
  if(!pages.includes(p)&&!/^\/(assets\/|favicon\.svg|logo-hero\.svg|site\.webmanifest|sitemap\.xml|sw\.js)/.test(p)&&!pages.includes(p.replace(/index\.html$/,"")))return res.writeHead(404).end();
  const file="."+p+(p.endsWith("/")?"index.html":"");
  const type={".html":"text/html",".css":"text/css",".js":"text/javascript",".mjs":"text/javascript",".svg":"image/svg+xml",".wasm":"application/wasm",".webmanifest":"application/manifest+json"}[path.extname(file)];
  fs.readFile(file,(err,b)=>{
    if(err){missing.add(p);return res.writeHead(404).end();}
    if(type)res.setHeader("Content-Type",type);
    // Test the production policy. Only the test frame and its observer
    // require additional permission. Neither exception ships in vercel.json.
    const hash=require("node:crypto").createHash("sha256").update(("("+observe+")()").replace(/\r\n/g,"\n")).digest("base64");
    const policy=require("../vercel.json").headers[0].headers.find(h=>h.key==="Content-Security-Policy").value
      .replace("frame-ancestors 'none'","frame-ancestors 'self'")
      .replace("script-src 'self'", "script-src 'self' 'sha256-"+hash+"'")
      .replace(online ? "unused" : " https://cdn.jsdelivr.net/npm/@tesseract.js-data/","");
    res.setHeader("Content-Security-Policy",policy);
    if(type==="text/html")b=b.toString().replace(/<head>/i,"<head><script>("+observe+")()</script>");
    res.end(b);
  });
});
server.listen(0,"127.0.0.1",()=>{
  child=spawn(process.env.CHROME||"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    ["--headless=new","--disable-gpu","--no-first-run","--disable-background-networking","--disable-extensions","--user-data-dir="+profile,
      "http://127.0.0.1:"+server.address().port+"/audit"],{windowsHide:true,stdio:"ignore"});
  child.on("error",finish);
  child.on("exit",()=>finish("Browser closed early"));
  child.on("close",()=>fs.rm(profile,{recursive:true,force:true,maxRetries:5},()=>{}));
});
