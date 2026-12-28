// Browser-only fixtures. Production UI strings and user data are never translated here.
const fs = require("node:fs");
const {cachePrefix, release} = require("./site.json");
module.exports = async function international({call, navigate, disconnect}) {
  const evaluate = async expression => (await call("Runtime.evaluate", {
    expression, awaitPromise:true, returnByValue:true
  })).result.value;
  const settle = () => evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))");
  const viewport = async (width,height) => {
    await call("Emulation.setTouchEmulationEnabled",{enabled:width<1000});
    await call("Emulation.setDeviceMetricsOverride",{width,height,mobile:width<1000,deviceScaleFactor:1});
  };
  const screenshot = async name => {
    if(process.argv.includes("--check"))return;
    const {data}=await call("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync("screenshots/"+name+".png",Buffer.from(data,"base64"));
  };
  // Seed the previous cache on a page without a registration script.
  await navigate("/favicon.svg");
  await evaluate(`caches.open("xavert-shell-20261227-v42").then(cache=>cache.addAll([
    "/tools/file-toolkit.html","/assets/js/file-core.js","/assets/js/zip-core.js",
    "/assets/js/file-toolkit.js","/assets/js/file-worker.js","/assets/js/vendor/jszip.min.js",
    "/assets/js/toolkit-navigation.js","/assets/css/toolkit-navigation.css",
    "/assets/js/utils.js","/assets/js/related-tools.js"
  ])).then(()=>true)`);
  await navigate("/");
  // Only probe installed browser models. Never download a language pack or send page data.
  const translations = await evaluate(`(async()=>{
    if (!globalThis.Translator?.availability) return "Translator API unavailable";
    const results = {};
    for (const targetLanguage of ["it","fr","es","de","pt","ar","zh","ja","hi","ru"]) {
      const options = {sourceLanguage:"en", targetLanguage};
      try {
        const status = await Translator.availability(options);
        results[targetLanguage] = status;
        if (status !== "available") continue;
        const model = await Translator.create(options);
        try { results[targetLanguage] = await model.translate("Free up storage space"); }
        finally { model.destroy(); }
      } catch (error) { results[targetLanguage] = error.name; }
    }
    return results;
  })()`);
  console.log("Browser language models (separate from page translation)", translations);
  await evaluate(`(async()=>{
    await navigator.serviceWorker.ready;
    for(let i=0;i<100 && !navigator.serviceWorker.controller;i++)await new Promise(r=>setTimeout(r,50));
    const keys=await caches.keys();
    if(!keys.includes(${JSON.stringify(cachePrefix + release)}) || keys.includes("xavert-shell-20261227-v42"))throw Error("Cache update "+keys);
  })()`);
  const samples=[
    ["it","ltr","Informativa sulla privacy","Condizioni di utilizzo","Contatti"],
    ["fr","ltr","Confidentialité","Conditions d’utilisation","Contact"],
    ["es","ltr","Privacidad","Condiciones de uso","Contacto"],
    ["pt","ltr","Privacidade","Termos de utilização","Contato"],
    ["zh","ltr","隐私政策","使用条款","联系我们"],
    ["hi","ltr","गोपनीयता नीति","उपयोग की शर्तें","संपर्क करें"],
    ["ru","ltr","Конфиденциальность","Условия использования","Контакты"],
    ["de","ltr","Datenschutz","Nutzungsbedingungen","Kontaktaufnahme"],
    ["ja","ltr","個人情報の保護","サービス利用規約","お問い合わせ"],
    ["ar","rtl","سياسة الخصوصية","شروط الاستخدام","اتصل بنا"],
    ["he","rtl","מדיניות פרטיות","תנאי שימוש","יצירת קשר"]
  ];
  for(const [width,height] of [[320,568],[375,812],[390,844],[430,932],[768,1024],[844,390],[1024,768],[1366,768],[1920,1080]]){
    await viewport(width,height);
    for(const path of ["/","/tools/unit-converter.html","/tools/merge-pdf.html"]){
      await navigate(path);
      await settle();
      for(const theme of ["light","dark"]){
        await evaluate(`(()=>{
          const root=document.documentElement;
          if((root.dataset.homeTheme||root.dataset.theme)!=="${theme}")document.querySelector(".theme-toggle").click();
        })()`);
        await settle();
        if(path==="/" && [768,1366].includes(width))await screenshot("home-"+(width===768?"tablet":"desktop")+"-"+theme);
        for(const [lang,dir,...words] of samples){
          await evaluate(`(()=>{
            const root=document.documentElement;
            root.dir="${dir}";root.lang="${lang}";
            const words=${JSON.stringify(words)};
            document.querySelectorAll(".xavert-site-footer__link span").forEach((el,i)=>{
              const outer=document.createElement("font"),inner=document.createElement("font");
              inner.textContent=words[i];outer.append(inner);el.replaceChildren(outer);
            });
            for(const el of document.querySelectorAll(".tile strong,.tool-title,main .form-group > label,main button.btn,.op-current,.op-back,.category-return")){
              if(el.children.length || !el.offsetWidth)continue;
              el.dataset.original??=el.textContent.trim();
              el.textContent=el.dataset.original+" "+el.dataset.original;
            }
          })()`);
          await settle();
          await evaluate(`(()=>{
            const root=document.documentElement;
            const context="${path} ${width} ${theme} ${lang}";
            const sidebar=document.querySelector("nav.xavert-shell-actions");
            if(sidebar.offsetWidth){
              const rail=sidebar.getBoundingClientRect();
              const header=document.querySelector("#top").getBoundingClientRect();
              if(root.dir==="rtl" ? rail.left<header.right-1 : rail.right>header.left+1)
                throw Error("Sidebar overlap "+context);
            }
            if(root.scrollWidth>innerWidth+1)throw Error("Overflow "+context);
            for(const el of document.querySelectorAll("#top nav,#top nav > a,nav.xavert-shell-actions,.xavert-site-footer__link,.xavert-site-footer__link span,.tool-title,.op-current,.tile strong,main button.btn,.category-return")){
              if(!el.offsetWidth)continue;
              if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)throw Error("Clipped "+context+" "+el.className);
              if(el.matches(".xavert-site-footer__link span")&&!el.textContent.includes(" ")&&el.offsetHeight>parseFloat(getComputedStyle(el).lineHeight)+1)
                throw Error("Split word "+context);
            }
          })()`);
        }
        await evaluate(`(()=>{
          document.documentElement.dir="ltr"; document.documentElement.lang="en";
          document.querySelectorAll("[data-original]").forEach(el=>el.textContent=el.dataset.original);
          document.querySelectorAll(".xavert-site-footer__link span").forEach((el,i)=>el.textContent=["Privacy","Terms","Contact"][i]);
        })()`);
      }
    }
    console.log("International layouts",width,height);
  }
  for(const width of [390,1366]){
    await viewport(width,844);
    for(const [query,target,click] of [
      ["JPG to PDF","pdf-toolkit.html?tool=images"],["JPEG to PDF","pdf-toolkit.html?tool=images"],
      ["PNG to PDF","pdf-toolkit.html?tool=images"],["PDF to JPG","pdf-to-jpg.html"],
      ["PDF to JPEG","pdf-to-jpg.html"],["PDF to PNG","pdf-toolkit.html?tool=png"],
      ["Compare PDF files","pdf-toolkit.html?tool=compare"],
      ["merge pdf","merge-pdf.html"],["pdf merge","merge-pdf.html"],["unzip","file-toolkit.html?tool=open"],
      ["compare JSON","compare-json.html",true],["minify js","javascript-formatter-minifier.html?tool=minify"],
      ["yaml to json","yaml-json-converter.html?tool=yaml-json"],["unisci pdf","merge-pdf.html"]
    ]){
      await navigate("/");
      await evaluate(`(()=>{
        const input=document.querySelector("#toolSearch");
        input.focus();
        input.value=${JSON.stringify(query)};
        input.dispatchEvent(new Event("input"));
        input.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",isComposing:true}));
      })()`);
      await settle();
      if(!await evaluate('location.pathname==="/" && !!document.querySelector(".search-result-item")'))throw Error("Premature navigation "+query);
      await navigate(null,click?'document.querySelector(".search-result-item").click()':'document.querySelector("#toolSearch").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter"}))');
      if(!await evaluate(`location.href.endsWith("/tools/${target}") && !document.querySelector(".op-bar").hidden`))throw Error("Direct search "+query);
    }
    console.log("Direct search",width);
  }
  await navigate("/tools/markdown-editor.html#downloadMarkdownBtn");
  await settle();
  await evaluate(`(async()=>{
    // Fragment navigation and history restoration can both scroll smoothly.
    async function settledScroll(){
      let last=scrollY, stable=0;
      for(let i=0;i<100 && stable<5;i++){
        await new Promise(resolve=>setTimeout(resolve,30));
        stable=last===scrollY ? stable+1 : 0;
        last=scrollY;
      }
      if(stable<5)throw Error("Scroll did not settle");
    }
    await settledScroll();
    const button=document.getElementById("downloadMarkdownBtn");
    if(!scrollY || button.getBoundingClientRect().top>=innerHeight)throw Error("Section link");
    const previous=scrollY;
    history.pushState(null,"",location.pathname);
    scrollTo({top:0,behavior:"instant"});
    const restored=new Promise(resolve=>addEventListener("popstate",resolve,{once:true}));
    history.back();
    await restored;
    await settledScroll();
    if(Math.abs(scrollY-previous)>1)throw Error("History scroll restoration "+previous+" to "+scrollY);
  })()`);
  await disconnect();
  await navigate("/tools/file-toolkit.html?tool=open");
  if(!await evaluate('document.querySelector("#zipTask")?.value==="open" && !document.querySelector(".op-bar").hidden'))throw Error("Offline operation");
  console.log("Cache update and offline operation OK");
};
