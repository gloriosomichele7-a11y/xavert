"use strict";

const FileTools = (() => {
  const maxBytes=64*1024*1024, maxEntries=500;
  const bytes=s=>new TextEncoder().encode(s).length;
  function check(ok,message) {
    if (!ok) throw Error(message);
  }
  function segment(name) {
    check(name && !/[<>:"/\\|?*\p{Cc}\p{Cf}\p{Cs}]/u.test(name) &&
      !/^[\s]|[\s.]$/u.test(name) && !/^(?:con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³]) *(?:\.|$)/i.test(name)
      && bytes(name)<=255 && !Object.hasOwn(Object.prototype,name),"Invalid or reserved name");
  }
  function key(s) {return s.normalize("NFKC").toUpperCase();}
  function limits(files) {
    check(files.length && files.length<=maxEntries,"Choose 1 to 500 files.");
    check(files.reduce((sum,f)=>sum+f.size,0)<=maxBytes,"Combined size exceeds 64 MiB.");
  }

  function rename(files,o) {
    limits(files);
    check(!o.number || (Number.isSafeInteger(o.start) && o.start>=0 && o.start<=999999999 &&
      Number.isInteger(o.pad) && o.pad>=1 && o.pad<=10),"Check numbering and padding.");
    const seen=new Map();
    return files.map((file,i)=>{
      const dot=file.name.lastIndexOf(".");
      const ext=dot>0 ? file.name.slice(dot) : "";
      let base=file.name.slice(0,file.name.length-ext.length);
      if (o.find) base=base.split(o.find).join(o.replace);
      if (o.mode==="upper") base=base.toUpperCase();
      if (o.mode==="lower") base=base.toLowerCase();
      const seq=o.number ? String(o.start+i).padStart(o.pad,"0")+"-" : "";
      const name=o.prefix+seq+base+o.suffix+ext;
      const row={name,file,error:""};
      try {
        segment(name);
        segment(name.normalize("NFKC"));
        check(name.length>ext.length,"Empty base name");
        const id=key(name);
        if (seen.has(id)) seen.get(id).error=row.error="Duplicate name";
        else seen.set(id,row);
      } catch (e) {row.error=e.message;}
      return row;
    });
  }
  return {limits,segment,check,rename,key,bytes,maxBytes,maxEntries};
})();
if (typeof module!=="undefined") module.exports=FileTools;
