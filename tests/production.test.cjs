const test = require("node:test");
const assert = require("node:assert/strict");
const inspect = require("../scripts/inspect-release.cjs");
const inventory = require("../scripts/inventory.json");

test("release inventory matches exact sources and PWA cache", () => {
  assert.deepEqual(inspect(inventory.files.map(f => f.name)), inventory);
});

test("reject unsafe names before reading release assets", () => {
  for (const name of [...Object.keys(require("../scripts/excluded.json").excluded),
    "assets/../index.html", "assets/images/store-screenshots/a.png",
    "assets/file.heic", "tests/index.html", "assets/docs/internal.md",
    "Index.html", "index.html"]) {
    assert.throws(() => inspect(["index.html", name]), {message:name});
  }
});
