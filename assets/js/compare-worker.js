"use strict";
if (typeof importScripts === "function") importScripts("vendor/jszip.min.js","vendor/xlsx.full.min.js","csv-safe.js","file-core.js","zip-core.js");

function check(ok, message = "Invalid or unsupported spreadsheet.") {
  if (!ok) throw Error(message);
}
function bounds(rows, cols) {
  check(rows <= 30000 && cols <= 100 && rows * cols <= 150000,
    "Limit per sheet: 30,000 rows, 100 columns and 150,000 cells.");
}

// Parse UTF-8 directly so leading zeros and formula-like text survive import.
function csv(bytes) {
  const text = new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  check(!/[\0-\x08\x0b\x0c\x0e-\x1f]/.test(text));
  const counts = new Map([[",",0],[";",0],["\t",0]]);
  let quoted = false;
  for (const c of text.trimStart()) {
    if (c === '"') quoted = !quoted;
    if (!quoted && /[\r\n]/.test(c)) break;
    if (!quoted && counts.has(c)) counts.set(c, counts.get(c)+1);
  }
  const sep = [...counts].sort((a,b)=>b[1]-a[1])[0][0];
  const rows = [];
  let row = [], value = "", width = 0, closed = false;
  quoted = false;
  for (let i=0; i<=text.length; i++) {
    const c = text[i] ?? "\n";
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i+1] === '"') { value += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === sep || /[\r\n]/.test(c)) {
      row.push(value);
      value = "";
      closed = false;
      width = Math.max(width,row.length);
      bounds(rows.length+1,width);
      if (c !== sep) {
        rows.push(row);
        row = [];
        if (c === "\r" && text[i+1] === "\n") i++;
      }
    } else {
      check(!closed && (c !== '"' || !value),"Malformed CSV quoting.");
      if (c === '"') quoted = true;
      else value += c;
    }
    check(value.length <= 32767,"Cell too long.");
    if (i === text.length-1 && !row.length && !quoted && !value && !closed) break;
  }
  check(!quoted,"Unclosed CSV quote.");
  return rows;
}

async function openFile(file) {
  check(file.size && file.size <= 5*1024*1024 && /\.(xlsx|csv)$/i.test(file.name),"Choose a non-empty XLSX or UTF-8 CSV up to 5 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (/\.csv$/i.test(file.name)) return {names:["CSV"], rows:csv(bytes)};
  check(bytes[0]===80 && bytes[1]===75);
  const validator = typeof module === "undefined" ? ZipTools : require("./zip-core.js");
  const entries = validator.inspect(bytes,16*1024*1024);
  const names = new Set(entries.filter(entry=>!entry.dir).map(entry=>entry.name));
  check(entries.length <= 500 && names.has("xl/workbook.xml") && names.has("[Content_Types].xml"));
  let cells = 0;
  // Validate actual expansion and CRC while building a clean workbook.
  const clean = new JSZip();
  for (const entry of entries) {
    if (entry.dir) continue;
    check(!/vbaProject|\.bin$|\.xlsm$/i.test(entry.name));
    const data = await (await validator.unpack(bytes,entry)).arrayBuffer();
    if (/\.xml$/i.test(entry.name)) {
      const xml = new TextDecoder().decode(data);
      check(!/<!DOCTYPE|<!ENTITY/i.test(xml));
      const records = /<(?:\w+:)?(?:c|row|si|mergeCell)\b/g;
      while (records.exec(xml)) check(++cells <= 350000,"Too many workbook records.");
    }
    clean.file(entry.name,data);
  }
  const book = XLSX.read(await clean.generateAsync({type:"uint8array"}),{
    type:"array",cellNF:true,cellFormula:true,sheetStubs:true,cellText:false,bookVBA:false
  });
  check(book.SheetNames.length && book.SheetNames.length <= 50);
  return {names:book.SheetNames,book};
}

function cell(c,epoch) {
  if (c?.f != null) return "="+c.f;
  if (c?.v == null || c.t==="z") return "";
  if (c.t==="e") return XLSX.utils.format_cell(c);
  if (c.t==="n" && XLSX.SSF.is_date(c.z||"")) {
    const d = XLSX.SSF.parse_date_code(c.v,{date1904:epoch});
    if (d) {
      const pad = n=>String(n).padStart(2,"0");
      return String(d.y).padStart(4,"0")+"-"+pad(d.m)+"-"+pad(d.d)+
        (d.H||d.M||d.S||d.u ? "T"+[d.H,d.M,d.S].map(pad).join(":")+
        (d.u ? d.u.toFixed(6).slice(1).replace(/0+$/,"") : "") : "");
    }
  }
  if (c.t==="n" && /^00+/.test(c.z||"")) return XLSX.utils.format_cell(c);
  return typeof c.v==="boolean" ? String(c.v).toUpperCase() : String(c.v);
}

function sheet(source,index,header) {
  let rows = source.rows;
  if (!rows) {
    const ws = source.book.Sheets[source.names[index]];
    check(ws?.["!ref"],"Empty sheet. Select another sheet.");
    const {s,e} = XLSX.utils.decode_range(ws["!ref"]);
    bounds(e.r+1,e.c+1);
    let chars = 0;
    rows = Array.from({length:e.r+1},(_,r)=>Array.from({length:e.c+1},(_,c)=>{
      const v = cell(ws[XLSX.utils.encode_cell({r,c})],source.book.Workbook?.WBProps?.date1904);
      chars += v.length;
      check(v.length<=32767 && chars<=5000000,"Sheet text limit exceeded.");
      return v;
    }));
  }
  const first = rows.findIndex(row=>row.some(v=>v.trim()));
  check(first>=0,"No data. Select another sheet.");
  const width = rows.reduce((w,r)=>Math.max(w,r.length),0);
  const names = Array.from({length:width},(_,i)=>header ? rows[first][i]?.trim()||"" : "");
  return {names,rows:rows.map((values,i)=>({values,line:i+1}))
    .filter(r=>r.line>first+Number(header) && r.values.some(v=>v.trim()))};
}

function normalize(v,o) {
  if (v.startsWith("=")) return v;
  if (o.space) v=v.replace(/\s+/g,"");
  return o.fold ? v.toLowerCase() : v;
}
function numeric(v) {
  return /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(v) &&
    v.replace(/\D/g,"").length<=15 && Number.isFinite(+v) &&
    (!/e/i.test(v) || Math.abs(Number(v.split(/e/i)[1]))<=308);
}
// Subtract decimal coefficients before rounding to the spreadsheet precision.
// This keeps a change from 100.10 to 100.11 on a 0.01 tolerance boundary.
function difference(x,y) {
  function decimal(v) {
    const [digits,exp="0"]=v.toLowerCase().split("e");
    const scale=(digits.split(".")[1]||"").length-Number(exp);
    return [BigInt(digits.replace(".","")),scale];
  }
  const [a,i]=decimal(x), [b,j]=decimal(y);
  const scale=Math.max(i,j);
  const delta=b*10n**BigInt(scale-j)-a*10n**BigInt(scale-i);
  return Number(String(delta)+"e"+(-scale));
}
function compare(sheets,pairs,o) {
  const keys = pairs.filter(p=>p.key);
  check(keys.length && keys.every(p=>p.b>=0),"Map at least one key.");
  check(Number.isFinite(o.tol) && o.tol>=0,"Invalid tolerance.");
  const groups = new Map(), results = [];
  function add(status,a,b) {
    const changes = [], deltas = [];
    if (a && b) {
      pairs.forEach(({a:i,b:j},k)=>{
        const x=normalize(a.values[i]??"",o), y=normalize(b.values[j]??"",o);
        if (x===y) return;
        if (numeric(x) && numeric(y)) {
          const delta=difference(x,y);
          if (!Number.isFinite(delta)) { changes.push(k); return; }
          deltas[k]=delta;
          if (Math.abs(delta)<=o.tol) return;
        }
        changes.push(k);
      });
      status=changes.length?"Modified":"Identical";
    }
    results.push({status,a,b,changes,deltas});
  }
  sheets.forEach(({rows},side)=>{
    for (const row of rows) {
      const parts=keys.map(p=>normalize(row.values[side?p.b:p.a]??"",o));
      if (parts.some(v=>!v.trim())) {
        add("Missing key",side?null:row,side?row:null);
        continue;
      }
      const id=JSON.stringify(parts);
      if (!groups.has(id)) groups.set(id,[[],[]]);
      groups.get(id)[side].push(row);
    }
  });
  for (const [left,right] of groups.values()) {
    if (left.length>1 || right.length>1) {
      for (const a of left) add("Duplicate",a,null);
      for (const b of right) add("Duplicate",null,b);
    } else add(left.length?"Missing":"Added",left[0],right[0]);
  }
  return results;
}

let files, sheets, pairs, results, filtered, headings;
function reportRow(r) {
  const values=[r.status,r.a?.line??"",r.b?.line??"",r.changes.map(k=>k+1).join(", ")];
  for (const [k,p] of pairs.entries())
    values.push(r.a?.values[p.a]??"",r.b?.values[p.b]??"",r.deltas[k]??"");
  return values;
}
function download(rows,format) {
  check((rows.length+1)*headings.length<=600000,"Export exceeds 600,000 cells. Filter first.");
  if (format==="csv") {
    const parts=["\ufeff"];
    const line=row=>row.map(v=>'"'+XavertCSV.protect(v).replace(/"/g,'""')+'"').join(",")+"\r\n";
    let block=line(headings);
    for (const row of rows) {
      block+=line(reportRow(row));
      if (block.length>=262144) {
        parts.push(new Blob([block]));
        block="";
      }
    }
    parts.push(block);
    return new Blob(parts,{type:"text/csv;charset=utf-8"});
  }
  const data=[headings,...rows.map(reportRow)];
  const book=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(data),"Compare");
  return new Blob([XLSX.write(book,{type:"array",bookType:"xlsx"})],
    {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}

async function run(m) {
  if (m.op==="open") {
    results=filtered=sheets=pairs=headings=null;
    files=[];
    for (const file of m.files) files.push(await openFile(file));
    return {names:files.map(f=>f.names)};
  }
  if (m.op==="sheet") {
    results=filtered=sheets=null;
    sheets=files.map((f,i)=>sheet(f,m.index[i],m.header[i]));
    return {columns:sheets.map(s=>s.names),counts:sheets.map(s=>s.rows.length)};
  }
  if (m.op==="compare") {
    pairs=m.pairs;
    const label=(side,i)=>sheets[side].names[i]?.slice(0,120)||XLSX.utils.encode_col(i);
    headings=["Status","Old row","New row","Changed pairs",...pairs.flatMap(({a,b},k)=>
      [k+1+" · Old "+label(0,a),k+1+" · New "+label(1,b),k+1+" · Δ"])];
    filtered=results=null;
    results=compare(sheets,pairs,m);
    const stats={};
    for (const r of results) stats[r.status]=(stats[r.status]||0)+1;
    return {stats,headings};
  }
  if (m.op==="filter") {
    const q=m.q.toLowerCase(), col=m.col;
    const collator=new Intl.Collator("en",{numeric:true});
    const selected=results.filter(r=>(!m.status||r.status===m.status) &&
      (!q||reportRow(r).some(v=>String(v).toLowerCase().includes(q))));
    filtered=selected.map(r=>({r,v:reportRow(r)[col]})).sort((a,b)=>{
      const order=typeof a.v==="number"&&typeof b.v==="number" ? a.v-b.v :
        numeric(String(a.v))&&numeric(String(b.v)) ? +a.v- +b.v : collator.compare(a.v,b.v);
      return m.desc?-order:order;
    }).map(item=>item.r);
  }
  if (m.op==="export") return {blob:download(m.all?results:filtered,m.format)};
  const start=(m.page||0)*50;
  return {total:filtered.length,rows:filtered.slice(start,start+50).map(r=>[reportRow(r),r.changes])};
}
if (typeof module!=="undefined") module.exports={run,compare,csv,cell,openFile};
else self.onmessage=async ({data})=>{
  try { postMessage(await run(data)); }
  catch(e) { postMessage({error:e.message||"Unable to read data."}); }
};
