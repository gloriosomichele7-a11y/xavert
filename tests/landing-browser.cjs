const fs = require("node:fs");

async function checkPage(zoom) {
  const frame = () => new Promise(requestAnimationFrame);
  await document.fonts.ready;
  await frame();
  await frame();
  const errors = [];
  if (scrollY) errors.push([scrollY, document.activeElement.id]);
  const root = document.documentElement;
  if (root.dataset.homeTheme !== "dark" && root.dataset.theme !== "dark")
    document.querySelector(".theme-toggle")?.click();
  await frame();
  await frame();
  await Promise.allSettled(document.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished));
  const luminance = color => color.match(/[\d.]+/g).slice(0,3).reduce((sum,value,i) => {
    const c = value/255;
    return sum + [0.2126,0.7152,0.0722][i]*(c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4);
  },0);
  const links = document.querySelectorAll(".xavert-site-footer__link");
  if (!links.length || (root.dataset.homeTheme || root.dataset.theme) !== "dark") errors.push("theme/footer");
  for (const link of links) {
    const bg = luminance(getComputedStyle(link).backgroundColor);
    const fg = luminance(getComputedStyle(link.querySelector("span")).color);
    if ((fg+0.05)/(bg+0.05) < 4.5) errors.push([fg,bg]);
  }
  if (zoom) {
    root.style.zoom = "200%";
    // Let the workspace ResizeObserver schedule and apply the narrow layout.
    await frame();
    await frame();
    await frame();
    if (root.scrollWidth > root.clientWidth+1) errors.push(["zoom",root.scrollWidth,root.clientWidth]);
  }
  return errors;
}

module.exports = async (call,navigate) => {
  const paths = ["/","/404.html","/offline.html","/ai/","/work/","/privacy-policy.html","/terms-of-use.html",
    ...["categorie","tools"].flatMap(dir => fs.readdirSync(dir).filter(f => f.endsWith(".html")).map(f => "/"+dir+"/"+f))];
  const failures = [];
  for (const width of [1280,390]) {
    await call("Emulation.setDeviceMetricsOverride",{width,height:844,mobile:width<600,deviceScaleFactor:1});
    for (const path of paths) {
      await navigate(path);
      const {result} = await call("Runtime.evaluate",{expression:"("+checkPage+")("+(width===1280)+")",awaitPromise:true,returnByValue:true});
      if (result.value.length) failures.push([width,path,result.value]);
    }
    console.log("Landing pages",width,paths.length,JSON.stringify(failures));
  }
  if (failures.length) throw Error("Landing checks failed");
};
