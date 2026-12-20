const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { IT } = require("../assets/js/tax-it.js");
const sample = {surname:"Test", name:"Prova", birth:"2000-02-29", sex:"F", place:"Z000"};

// D.M. 23 dicembre 1976 n. 13813, artt. 3-7, 9. Use the inverse
// odd-position table and one-based positions independently of tax-it.js.
function checksum(body) {
  let total = 0;
  for (let pos = 1; pos <= 15; pos++) {
    const alphabet = pos % 2 ? "BAKPLCQDREVOSFTGUHMINJWZYX" : "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const ch = body[pos-1];
    total += alphabet.indexOf(/\d/.test(ch) ? "ABCDEFGHIJ"[ch] : ch);
  }
  return "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[total % 26];
}

test("CF name, calendar, gender and municipality format", () => {
  assert.equal(IT.calculate(sample),"TSTPRV00B69Z000P");
  assert.equal(IT.calculate({...sample,surname:"D'A",name:"BC-DF",sex:"M"}).slice(0,11),"DAXBDF00B29");
  for (const [i,month] of [..."ABCDEHLMPRST"].entries()) {
    const birth = "1999-"+String(i+1).padStart(2,"0")+"-01";
    assert.equal(IT.calculate({...sample,birth}).slice(6,11),"99"+month+"41");
  }
  for (const invalid of [{birth:"1900-02-29"},{birth:"2001-04-31"},{birth:"9999-12-01"},
    {place:"Z00A"},{sex:""},{mask:-1},{mask:128},{mask:1.5}])
    assert.throws(()=>IT.calculate({...sample,...invalid}));
  for (const body of ["TSTPRV01B69Z000","TSTPRV00A40Z000","TSTPRV00A72Z000","TSTPRV00A01Z00A"])
    assert.equal(IT.validate(body+checksum(body)),null);
});

test("CF all 128 substitution combinations and all ten digits", () => {
  for (const [birth,place,base] of [["1987-12-23","Z045","TSTPRV87T63Z045"],
    ["2012-01-19","A789","TSTPRV12A59A789"]]) {
    for(let mask=0;mask<128;mask++) {
      let bit = 64;
      const body = base.replace(/\d/g,d=>{
        const substitute = mask & bit;
        bit >>= 1;
        return substitute ? "LMNPQRSTUV"[d] : d;
      });
      const code = IT.calculate({...sample,birth,place,mask});
      assert.equal(code,body+checksum(body));
      assert.deepEqual(IT.validate(code.toLowerCase()),{mask});
      assert.equal(IT.validate(body+(code.endsWith("A")?"B":"A")),null);
    }
  }
});

test("Italian VAT digit, prefix and invalid formats",()=>{
  for (const prefix of ["0123456789","9876543210","5555555555"]) {
    let sum=0;
    for(let i=0;i<10;i++) sum += i%2 ? Number("0246813579"[prefix[i]]) : Number(prefix[i]);
    for(let i=0;i<10;i++) assert.equal(IT.vat("IT"+prefix+i),i===(10-sum%10)%10);
  }
  for(const bad of ["00000000000","IT123","IT1234567890X"]) assert.equal(IT.vat(bad),false);
});

test("Perspective limits apply before committing vertex edits",()=>{
  const scan = require("node:vm").runInNewContext(fs.readFileSync("assets/js/id-scan.js","utf8")+";Scan");
  for(const [width,height,ok] of [[10,100,false],[16,16,true],[100,15,false],[2600,2500,true],[2601,2500,false]])
    assert.equal(scan.valid(scan.full({width,height})),ok);
  assert.equal(scan.valid([[0,0],[100,100],[100,0],[0,100]]),false);
  assert.equal(scan.valid([[0,0],[100,10],[80,110],[20,90]]),true);
});

test("OCR artifacts match the source manifest",()=>{
  const dir="assets/js/vendor/tesseract.js@7.0.0/";
  const manifest=fs.readFileSync(dir+"SOURCE.txt","utf8");
  for(const file of ["tesseract.min.js","worker.min.js","tesseract-core-lstm.wasm.js","ita.traineddata.gz"]) {
    const hash=require("node:crypto").createHash("sha256").update(fs.readFileSync(dir+file)).digest("hex");
    assert.ok(manifest.split("\n\n").some(section=>section.startsWith(file+"\n") && section.includes("SHA256 "+hash)),file);
  }
});
