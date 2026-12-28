const test = require("node:test");
const assert = require("node:assert/strict");
require("../assets/js/data-integrity.js");
const data = globalThis.XavertData;
const bytes = text => new TextEncoder().encode(text);

test("Duplicate keys are local to the containing object and decoded before comparison", () => {
  for (const text of [
    '{"":1,"":2}', '{"a":[{"é":true,"\\u00e9":false}]}',
    '{"😀":0,"\\ud83d\\ude00":1}', '{"\\/":1,"/":2}',
    '{"__proto__":1,"__proto__":2}', '{"a\\"":1,"a\\u0022":2}'
  ]) {
    for (const mode of ["layout","convert","compare","validate"])
      assert.throws(() => data.read(text, mode), /Duplicate JSON key.*position/);
  }
  assert.deepEqual(data.parse('[{"a":{"a":1}},{"a":2}]'), [{a:{a:1}},{a:2}]);
  assert.equal(Object.keys(data.parse('{"é":1,"e\\u0301":2}')).length, 2);
});

test("Layout changes only JSON whitespace and rejects invalid input", () => {
  const raw = '{"2":" a  b \\"{,}","1":[-0,1.2300,1e+400,1E-999,9007199254740993,{},[],true,null,"\\u00E9"]}';
  const pretty = data.layout(raw, true).output;
  assert.match(pretty, /\n  "2": /);
  assert.equal(data.layout(pretty, false).output, raw);
  for (const text of ["", " ", "01", "1e", "[]{}", "[1,]", "\u00a0{}", '{"x":"\\u"}'])
    assert.throws(() => data.layout(text, false), /Invalid JSON/);
});

test("Exact comparisons and conversion limits include decimals, signed zero and exponents", () => {
  const key = text => data.read(text, "compare").value.key;
  for (const value of ["-0","9007199254740992","9007199254740993","1.00000000000000001","1e-500","1e400"]) {
    assert.equal(data.read(value,"validate").unsafe, true);
    assert.throws(() => data.parse(value), /number/);
  }
  assert.notEqual(key("9007199254740992"), key("9007199254740993"));
  assert.notEqual(key("1e9007199254740993"), key("1e9007199254740992"));
  assert.equal(key("10.000e-401"), key("1e-400"));
  assert.deepEqual(data.parse('[9007199254740991,0.1,1e-3,"1e400"]'),[9007199254740991,0.1,0.001,"1e400"]);
});

test("CSV headers, empty fields, quoted newlines, Unicode and row widths", () => {
  const rows = text => data.csvRows(bytes(text));
  const records = text => data.records(rows(text));
  assert.deepEqual(records('__proto__;é\r\n001;"a\nb"'), [{["__proto__"]:"001",é:"a\nb"}]);
  assert.deepEqual(rows('a\n""'), [["a"],[""]]);
  for (const text of ['','  ','x,x,x_2\n1,2,3','a,\n1,2','x\n1,2','a,b\n1','a\n"x','a\n"x"b','header'])
    assert.throws(() => records(text));
  for (const buffer of [Uint8Array.of(255), bytes("x\0y")])
    assert.throws(() => data.decode(buffer), /UTF-8/);
  for (const name of ["bad.xls","bad.xlsx","bad.ods"])
    assert.throws(() => data.checkWorkbook(bytes("a,b"),name), /format/);
});

test("XML preserves text with child nodes and rejects unsupported values", () => {
  assert.equal(data.objectToXml("città",{"#text":" x & ",b:0}),"<città> x &amp; <b>0</b></città>");
  assert.equal(data.objectToXml("a",{"@attributes":{a:"\t\n\r"}}),'<a a="&#9;&#10;&#13;"/>');
  for (const value of [[],[[1]],{"#text":{}},{"@attributes":{x:[]}},{"@comments":["a--b"]}])
    assert.throws(() => data.objectToXml("a",value));
});

test("Ambiguous separators, Unicode and Excel limits fail before export", () => {
  assert.throws(() => data.csvRows(bytes("x,y;z\n1,2;3")), /separator/);
  assert.throws(() => data.parse('"\\ud800"'), /Unicode/);
  assert.equal(data.parse('"\\ud83d\\ude00"'), String.fromCodePoint(0x1f600));
  assert.throws(() => data.checkExcelRows([["a".repeat(32768)]]), /limit/);
  assert.throws(() => data.checkExcelRows([new Array(16385)]), /limit/);
  for (const cell of [{t:"n",v:1e20},{t:"e",v:0},{t:"d",v:new Date(NaN)}])
    assert.throws(() => data.checkCells({A1:cell}));
});
