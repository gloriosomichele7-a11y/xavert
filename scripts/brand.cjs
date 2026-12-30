// Offline asset regeneration with the existing QA copy of sharp.
const fs = require("node:fs");
const sharp = require("sharp");
const mark = fs.readFileSync("favicon.svg","utf8").match(/<g [^]*?<\/g>/)[0];
const navy = "#112b55";
const logo = `<g transform="scale(.104)">${mark}</g>
<text x="84" y="71" fill="${navy}" font-family="Arial, sans-serif" font-weight="bold" font-size="82" letter-spacing="1">AVERT</text>`;
const svg = (width,height,content) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Xavert">${content}</svg>`;
fs.writeFileSync("logo-hero.svg",svg(370,88,logo)+"\n");
async function render(name,width,height,content) {
  const bg = '<rect width="100%" height="100%" fill="#f7f8fb"/>';
  await sharp(Buffer.from(svg(width,height,bg+content))).png().toFile("assets/images/"+name+".png");
}
(async () => {
  for (const [file,size,ratio] of [["apple-touch-icon",180,.81],["pwa-icon-192",192,.81],
    ["pwa-icon-512",512,.81],["pwa-icon-maskable-512",512,.62]]) {
    const inset = size*(1-ratio)/2;
    await render(file,size,size,`<g transform="translate(${inset} ${inset}) scale(${size*ratio/805})">${mark}</g>`);
  }
  await render("og-image",1200,630,`<g transform="translate(230 227) scale(2)">${logo}</g>`);
})();
