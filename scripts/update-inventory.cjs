const fs = require("node:fs");
const assert = require("node:assert/strict");
const inspect = require("./inspect-release.cjs");
assert(!process.env.VERCEL && process.argv[2] === "--write", "Local use only, specify --write");
const names = require("./inventory.json").files.map(f => f.name);
for (const arg of process.argv.slice(3)) {
  const name = arg.slice(1);
  if (arg.startsWith("+")) names.push(name);
  else {
    assert(arg.startsWith("-") && names.includes(name), arg);
    names.splice(names.indexOf(name),1);
  }
}
const inventory = inspect(names.sort());
const eol = require("node:child_process").execFileSync("git", ["ls-files","--eol"], {encoding:"utf8"});
const tracked = new Map(eol.trimEnd().split(/\r?\n/).map(line => line.split("\t").reverse()));
for (const name of names) {
  const info = tracked.get(name);
  assert(info, "Stage new assets first: " + name);
  assert(!/w\/(crlf|mixed).*eol=lf/.test(info), "Restore LF before hashing: " + name);
}
fs.writeFileSync("scripts/inventory.json", JSON.stringify(inventory,null,2)+"\n");
