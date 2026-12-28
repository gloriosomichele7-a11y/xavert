const fs = require("node:fs");
module.exports = async function contact(call, navigate, disconnect) {
  const run = async expression => {
    const response = await call("Runtime.evaluate", {
      expression, awaitPromise:true, returnByValue:true
    });
    if(response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
    return response.result.value;
  };
  for (const [width,height,path] of [[1366,850,"/"],[390,844,"/"],[360,800,"/tools/word-toolkit.html"],
    [768,1024,"/tools/compose-pdf.html"],[320,480,"/offline.html"]]) {
    const mobile = width <= 768;
    await call("Emulation.setTouchEmulationEnabled",{enabled:mobile});
    await call("Emulation.setDeviceMetricsOverride",{width,height,mobile,deviceScaleFactor:1});
    if(width===320) {
      await call("Network.setCacheDisabled",{cacheDisabled:true});
      disconnect();
    }
    await navigate(path);
    await run("navigator.serviceWorker.ready.then(()=>true)");
    for (const theme of ["light","dark"]) {
      await run(`(async()=>{
        const $=q=>document.querySelector(q);
        if(document.documentElement.dataset.theme!=="${theme}") $(".theme-toggle").click();
        const menu=${mobile};
        if(menu) {
          await import("/assets/js/mobile.js");
          $("#mobile-tabs button").click();
        }
        window.originButton=menu?$("#mobile-tabs button"):$(".xavert-site-footer a[href^=mailto]");
        (menu?$("#mobile-more a[href^=mailto]"):originButton).click();
        window.d=$("#xavert-contact");
        if(!d?.open || $("dialog[open]:not(#xavert-contact)") || document.activeElement!==d.querySelector("[autofocus]"))throw Error("open");
        const field=d.querySelector("input");
        if(d.querySelector("a") || d.querySelectorAll("button").length!==2 || d.querySelectorAll("p").length!==2)throw Error("unexpected controls or instructions");
        if(field.value!=="support@xavert.com" || !field.readOnly || field.translate || field.dir!=="ltr")throw Error("email");
      })()`);
      if(path==="/" && !process.argv.includes("--check")) {
        const shot=await call("Page.captureScreenshot",{format:"png"});
        fs.writeFileSync("screenshots/contact-"+(mobile?"mobile":"desktop")+"-"+theme+".png",Buffer.from(shot.data,"base64"));
      }
      await call("Input.dispatchKeyEvent",{type:"keyDown",modifiers:8,key:"Tab",code:"Tab",windowsVirtualKeyCode:9});
      await call("Input.dispatchKeyEvent",{type:"keyUp",modifiers:8,key:"Tab",code:"Tab",windowsVirtualKeyCode:9});
      await run(`(async()=>{
        const field=d.querySelector("input"), btn=d.querySelector("[autofocus]");
        if(document.activeElement!==field)throw Error("tab order");
        Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:s=>window.copied=s}});
        window.copied=null;
        btn.click();
        await Promise.resolve();
        if(window.copied!==field.value || !d.querySelector("[role=status]").textContent)throw Error("copy");
        navigator.clipboard.writeText=()=>Promise.reject(Error("denied"));
        btn.click();
        await Promise.resolve();
        if(document.activeElement!==field || field.selectionEnd-field.selectionStart!==field.value.length)throw Error("selection");
        if(${width}===320) {
          d.dir="rtl";
          btn.querySelector("span").textContent="E-Mail-Adresse kopieren";
        }
        if(${width}===1366)d.style.zoom="200%";
        if([d,btn,field].some(el=>el.scrollWidth>el.clientWidth+1))throw Error("overflow");
        d.style.zoom="";
      })()`);
      await call("Input.dispatchKeyEvent",{type:"keyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
      await call("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
      await run("new Promise(r=>requestAnimationFrame(()=>r(true)))");
      if(!await run("!d.open && document.activeElement===originButton"))throw Error("restore "+width);
      console.log(width,theme,"OK");
    }
  }
};
