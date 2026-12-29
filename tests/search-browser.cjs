const fs = require("node:fs");
module.exports = async function search(call, navigate, disconnect) {
  async function run(expression) {
    const response = await call("Runtime.evaluate", {expression, awaitPromise:true, returnByValue:true});
    if (response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description);
    return response.result.value;
  }
  await navigate("/");
  await run(`(async()=>{
    await navigator.serviceWorker.ready;
    document.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true}));
    if (document.activeElement.id!=="toolSearch" || document.querySelector("#header-search,.search kbd")) throw Error("Home");
  })()`);
  for (const [width,path] of [[1366,"/categorie/documenti.html"],[1024,"/privacy-policy.html"],[768,"/tools/word-toolkit.html"],[390,"/tools/markdown-editor.html"],[320,"/offline.html"]]) {
    await call("Emulation.setDeviceMetricsOverride",{width,height:800,mobile:width<768,deviceScaleFactor:1});
    if(width===320) {
      await call("Network.setCacheDisabled",{cacheDisabled:true});
      disconnect();
    }
    await navigate(path);
    await run(`(async()=>{
      await import("/assets/js/header-search.js");
      await import("/assets/js/mobile.js");
      const $=q=>document.querySelector(q);
      window.trigger=$("${width<=768?"#mobile-tabs a:nth-child(2)":"#header-search"}");
      if(${width===390}){
        window.editor=$("main textarea");
        editor.value="draft";
        editor.dispatchEvent(new Event("input",{bubbles:true}));
      }
      trigger.click();
      window.panel=$("#universal-search");
      window.field=panel.querySelector("input");
      if(!panel.open || document.activeElement!==field)throw Error("Focus");
      window.query=value=>{field.value=value;field.dispatchEvent(new Event("input",{bubbles:true}))};
      window.key=key=>field.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,cancelable:true}));
      query("Juntar PDF");
      for(let i=0;i<150&&!$("#header-results a");i++)await new Promise(r=>setTimeout(r,40));
      if($("#header-results a")?.pathname!=="/tools/merge-pdf.html")throw Error("Alias "+panel.innerText);
      query("pdf");
      key("ArrowDown");
      if(!field.getAttribute("aria-activedescendant") || !panel.querySelector('[aria-selected=true]'))throw Error("Keyboard");
    })()`);
    for(const theme of ["light","dark"]) {
      await run(`if(document.documentElement.dataset.theme!=="${theme}")document.querySelector(".theme-toggle").click()`);
      if(!process.argv.includes("--check") && [1366,390].includes(width)){
        const {data}=await call("Page.captureScreenshot",{format:"png"});
        fs.writeFileSync("screenshots/search-"+width+"-"+theme+".png",Buffer.from(data,"base64"));
      }
    }
    await run(`(async()=>{
      document.documentElement.dir="rtl";
      panel.querySelector(".search-result-title").textContent="البحث في الأدوات Dokumentenverarbeitungswerkzeuge".repeat(3);
      if([panel,document.querySelector("#header-results")].some(el=>el.scrollWidth>el.clientWidth+1))throw Error("RTL");
      query("jpg to pdf");
      if(!panel.querySelector("a").href.endsWith("/tools/pdf-toolkit.html?tool=images"))throw Error("Route");
      if(${width===390}){
        let prompts=0;
        window.confirm=()=>{prompts++;return false};
        key("Enter");
        panel.querySelector("a").click();
        if(prompts!==2 || !panel.open || editor.value!=="draft")throw Error("Expected two cancellation prompts and an intact draft");
      }
      key("Escape");
      await new Promise(r=>setTimeout(r,80));
      if(panel.open || document.activeElement!==trigger)throw Error("Restore");
      if(${width===390}){
        const leave=new MouseEvent("click",{bubbles:true,cancelable:true});
        document.querySelector("#mobile-tabs a").dispatchEvent(leave);
        if(!leave.defaultPrevented || editor.value!=="draft")throw Error("Home discarded draft");
      }
      document.dispatchEvent(new KeyboardEvent("keydown",{key:"k",metaKey:true}));
      if(!panel.open || field.value)throw Error("Shortcut");
      query("jpg to pdf");
    })()`);
    if(width===1366){
      await navigate(null,'key("Enter")');
      if(!await run('location.search==="?tool=images" && location.pathname==="/tools/pdf-toolkit.html"'))throw Error("Navigation");
    }
    console.log("Search OK",width);
  }
};
