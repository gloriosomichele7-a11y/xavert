// Node 24. Generate outside the measured processes. No personal documents.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { execFileSync } = require("node:child_process");
const lib = require("../assets/js/vendor/pdf-lib.min.js");
const MiB = 1024 ** 2;
async function fixture(side) {
  const doc = await lib.PDFDocument.create();
  const page = doc.addPage([600,600]);
  const stream = doc.context.stream(new Uint8Array(side*side*3).fill(127), {
    Type:"XObject", Subtype:"Image", Width:side, Height:side, ColorSpace:"DeviceRGB", BitsPerComponent:8
  });
  const image = doc.context.register(stream);
  page.node.setXObject(lib.PDFName.of("Im"), image);
  page.node.addContentStream(doc.context.register(doc.context.stream("q 600 0 0 600 0 0 cm /Im Do Q")));
  return doc.save();
}

async function measure(name, mode) {
  const merge = mode === "after" ? require("../assets/js/pdf-merge-worker.js").merge : baseline;
  const files = [1,2].map(n => new File([fs.readFileSync(name)], n+".pdf"));
  const samples = [];
  function sample() {
    const {rss,heapUsed,external,arrayBuffers} = process.memoryUsage();
    samples.push([rss,heapUsed,external,arrayBuffers].map(x => +(x/MiB).toFixed(2)));
  }
  sample();
  const start = performance.now();
  const bytes = await merge(lib,files,sample);
  sample();
  const blob = new Blob([bytes],{type:"application/pdf"});
  const ms = +(performance.now()-start).toFixed(2);
  sample();
  const peak = process.resourceUsage().maxRSS/1024;
  const doc = await lib.PDFDocument.load(await blob.arrayBuffer());
  if (doc.getPageCount() !== 2) throw Error("Unexpected page count");
  for (const page of doc.getPages()) {
    const img = page.node.Resources().lookup(lib.PDFName.of("XObject")).lookup(lib.PDFName.of("Im"));
    if (!img.getContents().every(x=>x===127) || img.getContents().length !==
        img.dict.lookup(lib.PDFName.of("Width")).asNumber()**2*3) throw Error("Damaged image");
  }
  return {mode,input:2*files[0].size,output:blob.size,ms,peak,samples};
}

async function baseline({PDFDocument},files,sample) {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    const pages = await merged.copyPages(source,source.getPageIndices());
    pages.forEach(page=>merged.addPage(page));
    sample();
  }
  return merged.save();
}

async function main() {
  const [, , mode, file] = process.argv;
  if (file) return console.log(JSON.stringify(await measure(file,mode)));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),"xavert-merge-"));
  try {
    for (const side of [1322,2956,4180]) {
      const name = path.join(dir,side+".pdf");
      fs.writeFileSync(name,await fixture(side));
      try {
        for (let i=0;i<3;i++) for (const variant of mode ? [mode] : ["before","after"]) {
          console.log(execFileSync(process.execPath,[__filename,variant,name],{encoding:"utf8"}).trim());
        }
      } finally { fs.unlinkSync(name); }
    }
  } finally { fs.rmdirSync(dir); }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
