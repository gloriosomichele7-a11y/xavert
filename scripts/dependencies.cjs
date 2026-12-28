// Rebuild only after independently checking upstream tarballs and licenses.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const root = "assets/js/vendor/";
const digest = data => crypto.createHash("sha256").update(data).digest("hex");
const files = dir => fs.readdirSync(dir,{recursive:true}).map(f=>f.replaceAll("\\","/"))
  .filter(f=>fs.statSync(dir+f).isFile()).sort();
function inventory(){
  const packages = {};
  function add(name,version,license,source,notes){
    packages[name]={version,license,source:source||"https://registry.npmjs.org/"+name+"/"+version,...(notes ? {notes} : {}),files:{}};
  }
  const sources = files(root).filter(f=>f.endsWith("SOURCE.txt"));
  const names = new Map();
  for(const file of sources){
    const [url,license] = fs.readFileSync(root+file,"utf8").split(/\r?\n/);
    const dir=path.posix.dirname(file);
    if(dir===".")continue;
    const pos=dir.lastIndexOf("@");
    const name=dir.slice(0,pos).replace(/^(@huggingface|@tensorflow|@upscalerjs)-/,"$1/");
    names.set(dir,name);
    add(name,dir.slice(pos+1),license,name==="js-beautify"?url:undefined);
  }
  add("xlsx","0.20.3","Apache-2.0","https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js","Matches the existing SOURCE record. Upstream returned HTTP 403 during this audit.");
  add("pdf-lib","1.17.1","MIT");
  add("pdfjs-dist","6.2.108","Apache-2.0",undefined,"Additional licenses are listed per resource group below.");
  add("jsbarcode","3.12.3","MIT");
  add("jszip","3.10.2","MIT OR GPL-3.0-or-later");
  add("qrcode","1.5.1","MIT","https://cdn.jsdelivr.net/npm/qrcode@1.5.1/build/qrcode.min.js","Generated CDN artifact. The 1.5.4 npm package omits this browser build.");
  add("underscore","1.13.9","MIT");
  add("mammoth","1.13.1","BSD-2-Clause",undefined,"Modified with scripts/prepare-mammoth.cjs. Uses browser XML parsing, JSZip and Underscore from this inventory.");
  add("tesseract.js-core","7.0.0","Apache-2.0");
  add("@tesseract.js-data/ita","1.0.0","Apache-2.0 model, MIT wrapper");
  for(const file of files(root)){
    const [dir,base]=file.split("/");
    let name=names.get(dir);
    if(!base) name=dir.toLowerCase().replace(/^license-/,"").replace(/-source\.txt$/,"").split(".")[0].replace(/-umd-min$/,"");
    if(dir==="pdfjs-dist")name=dir;
    if(base==="worker.min.js")name="tesseract.js";
    if(base==="tesseract-core-lstm.wasm.js")name="tesseract.js-core";
    if(base==="ita.traineddata.gz")name="@tesseract.js-data/ita";
    if(dir==="onnx-community")name="onnx-community/ormbg-ONNX";
    if(/^(ort-wasm-|LICENSE-ONNX)/.test(base))name="onnxruntime-web";
    if(!packages[name])throw Error("Unclassified vendor resource "+file);
    packages[name].files[file]=digest(fs.readFileSync(root+file));
  }
  const application={};
  for(const file of ["sw.js",...files("assets/js/").filter(f=>!f.startsWith("vendor/") && /\.m?js$/.test(f)).map(f=>"assets/js/"+f)]){
    application[file]=digest(fs.readFileSync(file,"utf8").replace(/\r\n/g,"\n"));
  }
  return {
    algorithm:"SHA-256",vendorRoot:root,packages,
    pdfjsNotices:{
      "cmaps":"Adobe redistributable CMaps (cmaps/LICENSE)",
      "iccs":"CC0-1.0",
      "standard_fonts/Foxit":"PDFium BSD, see LICENSE_FOXIT",
      "standard_fonts/Liberation":"OFL-1.1",
      "wasm/jbig2":"PDFium BSD-3-Clause and Apache-2.0 wrapper",
      "wasm/openjpeg":"BSD-2-Clause and Apache-2.0 wrapper",
      "wasm/qcms":"MIT and Apache-2.0 wrapper",
      "wasm/quickjs":"QuickJS MIT, PDF.js distribution"
    },
    external:[{purpose:"OCR language data outside Italian-only mode",source:"https://cdn.jsdelivr.net/npm/@tesseract.js-data/",
      version:"4.0.0_best_int model path, npm package selected by Tesseract",license:"Apache-2.0 trained data",
      sha256:null,notes:"Dynamic languages are not shipped or pinned. No external runtime scripts."}],
    applicationSource:"XAVERT repository. Project code follows repository terms. SHA-256 uses UTF-8 LF.",
    dataSource:{"assets/js/anpr-data.js":"https://github.com/italia/anpr CC-BY-4.0, adapted by XAVERT"},
    workers:Object.keys(application).filter(f=>f==="sw.js"||f.endsWith("-worker.js"))
      .concat(["assets/js/regex-tester.js (Blob)","assets/js/javascript-formatter-minifier.js (Blob)",
        "pdfjs-dist/legacy/build/pdf.worker.min.mjs","tesseract.js@7.0.0/worker.min.js"]),
    application
  };
}
module.exports=inventory;
if(require.main===module){
  const output=JSON.stringify(inventory(),null,2)+"\n";
  if(process.argv.includes("--write"))fs.writeFileSync("DEPENDENCIES.json",output);
  else if(output!==fs.readFileSync("DEPENDENCIES.json","utf8").replace(/\r\n/g,"\n"))throw Error("Inventory mismatch. Verify upstream artifacts before updating.");
  console.log("Dependency inventory verified");
}
