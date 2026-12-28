const fs = require("node:fs");
const path = require("node:path");

const {email, labels} = require("./site.json");
const footer = `<footer class="xavert-site-footer">
  <nav class="xavert-site-footer__links" aria-label="Site information">
    <a class="xavert-site-footer__link" href="/privacy-policy.html"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2l9 4v5q-1 7-9 11-8-4-9-11V6z M8 12l3 3 5-6"/></svg><span>Privacy</span></a>
    <a class="xavert-site-footer__link" href="/terms-of-use.html"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8 M8 17h8"/></svg><span>Terms</span></a>
    <a class="xavert-site-footer__link" href="mailto:${email}"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span>${labels.contact}</span></a>
  </nav>
</footer>`;

const files = ["index.html", "offline.html", "404.html", "privacy-policy.html", "terms-of-use.html"];
for (const dir of ["categorie", "tools", "work", "ai"]) {
  if (fs.existsSync(dir)) for (const name of fs.readdirSync(dir))
    if (name.endsWith(".html")) files.push(path.join(dir, name));
}
let changed = 0;
for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let html = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  const original = html;
  if (/<footer\b/i.test(html)) html = html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer\s*>/i, footer);
  else html = html.replace(/<\/body\s*>/i, footer + "\n</body>");
  if (!html.includes("/assets/css/site-footer.css"))
    html = html.replace(/<\/head\s*>/i, '<link rel="stylesheet" href="/assets/css/site-footer.css">\n</head>');
  if (html !== original) {
    fs.writeFileSync(file, html.replace(/\r\n/g, "\n"));
    changed++;
  }
}
console.log(`Standardized footer in ${changed} pages`);
