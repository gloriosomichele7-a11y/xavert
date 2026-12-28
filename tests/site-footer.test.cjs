const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const pages = ["index.html", "offline.html", "404.html", "privacy-policy.html", "terms-of-use.html"];
for (const dir of ["categorie", "tools", "work", "ai"])
  if (fs.existsSync(dir)) for (const file of fs.readdirSync(dir))
    if (file.endsWith(".html")) pages.push(path.join(dir, file));

test("every public page uses the shared accessible footer and destinations", () => {
  for (const file of pages) {
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, "utf8");
    assert.equal((html.match(/class="xavert-site-footer"/g) || []).length, 1, `${file} footer`);
    assert.match(html, /href="\/privacy-policy\.html"[^>]*>[\s\S]*?<span>Privacy<\/span>/, `${file} privacy`);
    assert.match(html, /href="\/terms-of-use\.html"[^>]*>[\s\S]*?<span>Terms<\/span>/, `${file} terms`);
    assert.match(html, /href="mailto:support@xavert\.com"[^>]*>[\s\S]*?<span>Contact<\/span>/, `${file} contact`);
    assert.equal((html.match(/<svg aria-hidden="true"/g) || []).length >= 3, true, `${file} footer icons`);
    assert.match(html, /site-footer\.css/, `${file} footer styles`);
    assert.match(html, /<script[^>]+src="[^"]*\/theme\.js"/, `${file} shared Contact loader`);
  }
});

test("all seven category pages use icon cards with a title and concrete description", () => {
  const categories = fs.readdirSync("categorie").filter(file => file.endsWith(".html"));
  assert.equal(categories.length, 7);
  for (const file of categories) {
    const html = fs.readFileSync(path.join("categorie", file), "utf8");
    const cards = [...html.matchAll(/<a class="tool"[\s\S]*?<\/a>/g)];
    assert.ok(cards.length > 0, `${file} cards`);
    for (const [card] of cards) {
      assert.match(card, /<span class="tool-icon"><svg aria-hidden="true"/, `${file} icon`);
      assert.match(card, /<strong>[^<]+<\/strong>/, `${file} title`);
      if(/href="\/tools\/(background-remover|image-upscaler)\.html"/.test(card))
        assert.ok(card.includes("<strong>Temporarily unavailable</strong>"));
      else assert.match(card, /<span>[^<]{12,}<\/span>/, `${file} description`);
    }
  }
});

test("footer remains in normal flow and honours reduced motion", () => {
  const css = fs.readFileSync("assets/css/site-footer.css", "utf8");
  assert.doesNotMatch(css, /position\s*:\s*(fixed|sticky)/i);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /safe-area-inset-bottom/);
});
