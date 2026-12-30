const fs = require("node:fs");
module.exports = async function headers(call,navigate) {
  const pages = ["/","/ai/","/work/", ...["","categorie/","tools/"].flatMap(dir =>
    fs.readdirSync(dir || ".").filter(f=>f.endsWith(".html") && f!=="index.html").map(f=>"/"+dir+f))];
  const errors = [];
  let previous;
  for (const width of [1366,320]) {
    await call("Emulation.setDeviceMetricsOverride",{width,height:800,mobile:width<768,deviceScaleFactor:1});
    for (const path of pages) {
      await navigate(path);
      const {result} = await call("Runtime.evaluate",{expression:`(async()=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        // theme.js imports the mobile navigation asynchronously after parsing.
        if(innerWidth<769){
          for(let i=0;i<100 && !document.querySelector("#mobile-tabs");i++)
            await new Promise(resolve=>setTimeout(resolve,30));
        }
        const bar=document.querySelector("#top.site-header"), root=document.documentElement;
        const issues=[];
        if (!bar) return ["missing header"];
        if(document.querySelector('a[href$="/work/"],a[href$="/ai/"],nav.related'))issues.push("redundant navigation");
        const actions=document.querySelector("nav.xavert-shell-actions");
        if(bar.querySelector("button:not(.xavert-save-tool)") || !actions || (innerWidth<769 ? actions.offsetWidth : actions.offsetWidth!==64 || getComputedStyle(actions).position!=="fixed"))issues.push("sidebar");
        const toggle=actions.querySelector(".theme-toggle");
        if("${previous}"!=="undefined" && root.dataset.theme!=="${previous}")issues.push("persistence");
        if(document.querySelectorAll(".theme-toggle").length!==1 || toggle.textContent.trim())issues.push("theme");
        const search=actions.querySelector(".shell-search");
        if(search?.previousElementSibling?.ariaLabel!=="Home" || search.nextElementSibling?.ariaLabel!=="Saved" || search.nextElementSibling.nextElementSibling!==toggle)issues.push("search");
        if((actions.firstElementChild.ariaCurrent==="page")!==(location.pathname==="/"))issues.push("home");
        const logo=bar.querySelector("img").getBoundingClientRect();
        const rail=bar.clientWidth;
        if(Math.abs(logo.left-bar.getBoundingClientRect().left-(rail-Math.min(1112,rail*.92))/2)>1 ||
          Math.abs(logo.top + logo.height/2 - bar.getBoundingClientRect().height/2)>1 || bar.querySelector(".brand").ariaLabel!=="Xavert")issues.push(["logo",logo.left,logo.top]);
        if(innerWidth<769 && !document.querySelector("#mobile-tabs"))issues.push("tabs");
        if(innerWidth>768)for(const el of document.querySelectorAll(".xavert-shell-actions > *")){
          if(!el.title || !el.ariaLabel || el.offsetWidth!==44 || el.offsetHeight!==44)issues.push(el.outerHTML.slice(0,100));
        }
        await window.savedTools;
        const star=document.querySelector(".xavert-save-tool");
        const suspended = ["/tools/background-remover.html","/tools/image-upscaler.html"].includes(location.pathname);
        if (suspended && star) issues.push("suspended favorite");
        if (!suspended && location.pathname.startsWith("/tools/") && (!star || star.offsetWidth<44 || star.offsetHeight<44)) issues.push("star");
        const bookmark=innerWidth<769 ? document.querySelector("#mobile-tabs :nth-child(3)") : actions.querySelector(".shell-saved");
        bookmark.click();
        await Promise.resolve();
        const panel=document.querySelector("#saved-tools");
        if (!panel?.open || panel.scrollWidth>panel.clientWidth) issues.push("saved panel");
        panel?.close();
        if(location.pathname==="/tools/storage-cleaner.html"){
          if(!star)issues.push("missing favorite");
          else {
            const saved=star.ariaPressed;
            star.click();
            if(saved===star.ariaPressed)issues.push("save");
            star.click();
            if(saved!==star.ariaPressed)issues.push("restore");
          }
        }
        for(const mode of ["dark","light"]){
          if(root.dataset.theme!==mode)toggle.click();
          if(innerWidth>768 && [...toggle.querySelectorAll("svg")].filter(e=>e.getClientRects().length).length!==1 ||
             toggle.ariaPressed!==String(mode==="dark"))issues.push(mode);
        }
        if(${width}===320)toggle.click();
        return issues;
      })()`,awaitPromise:true,returnByValue:true});
      previous=width===320?"dark":"light";
      if(result.value.length)errors.push([width,path,result.value]);
      if(!process.argv.includes("--check") && ["/","/tools/storage-cleaner.html","/tools/compose-pdf.html"].includes(path)){
        const {data}=await call("Page.captureScreenshot",{format:"png"});
        fs.writeFileSync("screenshots/header-"+(path.split("/").pop().split(".")[0]||"home")+"-"+width+".png",Buffer.from(data,"base64"));
      }
    }
    console.log("Headers",width,pages.length,errors.length);
  }
  if(errors.length)throw Error(JSON.stringify(errors.slice(0,15)));
};
