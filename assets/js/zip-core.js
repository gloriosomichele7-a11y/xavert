"use strict";

const ZipTools=(()=>{
  const {check,segment,key,bytes,maxBytes,maxEntries}=typeof module==="undefined" ? FileTools : require("./file-core.js");
  const valid=ok=>check(ok,"Invalid, inconsistent or unsupported ZIP.");
  const decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
  const maxArchive=maxBytes+1024*1024;
  function validate(rows,limit=maxBytes,count=maxEntries) {
    check(rows.length && rows.length<=count,"Invalid number of archive entries.");
    let total=0;
    const paths=new Map();
    for (const {name,size,dir} of rows) {
      check(bytes(name)<=512 && !!dir===name.endsWith("/"),"Invalid ZIP path.");
      const parts=(dir?name.slice(0,-1):name).split("/");
      check(parts.length<=16,"Limit folders to 16 levels including the filename.");
      let path="";
      for (const [i,part] of parts.entries()) {
        segment(part);
        segment(part.normalize("NFKC"));
        path+=(i?"/":"")+part;
        const id=key(path), end=i===parts.length-1, folder=!end||dir;
        const old=paths.get(id);
        if (old) {
          check(old.path===path && old.folder && folder && !(old.explicit&&end),"Duplicate or conflicting file or folder.");
          if (end) old.explicit=true;
        } else paths.set(id,{path,folder,explicit:end});
      }
      total+=size;
      check(total<=limit && (!dir || !size),"Invalid folder or expanded size exceeds "+(limit===maxBytes ? "64 MiB" : limit/1048576+" MB")+".");
    }
  }

  // Inspect raw central and local names before any library can normalize paths
  // or collapse duplicate records. Single-volume, non-ZIP64 archives only.
  function inspect(data,officeLimit=0) {
    const entryLimit=officeLimit ? 4096 : maxEntries;
    valid(data.length>=22 && data.length<=maxArchive);
    const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
    const u16=i=>view.getUint16(i,true), u32=i=>view.getUint32(i,true);
    let end=data.length-22;
    const min=Math.max(0,end-65535);
    while (end>=min && (u32(end)!==0x06054b50 || end+22+u16(end+20)!==data.length)) end--;
    valid(end>=min && !u32(end+4) && u16(end+8)===u16(end+10));
    let p=u32(end+16);
    const count=u16(end+10), central=p;
    valid(count<=entryLimit && p+u32(end+12)===end);
    const rows=[];
    function extra(start,len,name) {
      const stop=start+len;
      while(start<stop) {
        valid(start+4<=stop);
        const id=u16(start);
        valid(![1,0x9901].includes(id));
        if (id===0x7075) {
          const length=u16(start+2);
          valid(length>=5 && data[start+4]===1 &&
            decoder.decode(data.subarray(start+9,start+4+length))===name);
        }
        start+=4+u16(start+2);
      }
      valid(start===stop);
    }
    for (let i=0;i<count;i++) {
      valid(p+46<=end && u32(p)===0x02014b50 && !u16(p+34));
      const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),packed=u32(p+20),size=u32(p+24);
      const n=u16(p+28),x=u16(p+30),offset=u32(p+42),attrs=u32(p+38);
      const next=p+46+n+x+u16(p+32);
      valid(next<=end && n && n<=512 && !(flags & ~0x080e) && (method===8||method===0));
      valid(method===8 ? packed>0 : packed===size);
      if (!officeLimit) check(size<=Math.max(1024*1024,packed*200),"Excessive ZIP expansion ratio.");
      const raw=data.subarray(p+46,p+46+n);
      const name=decoder.decode(raw),dir=name.endsWith("/");
      const kind=(attrs>>>16)&0xf000;
      valid((kind===0||kind===(dir?0x4000:0x8000)) && (!(attrs&16)||dir));
      extra(p+46+n,x,name);
      valid(offset+30<=central && u32(offset)===0x04034b50 && u16(offset+6)===flags &&
        u16(offset+8)===method && u16(offset+26)===n);
      const localExtra=u16(offset+28),start=offset+30+n+localExtra;
      let stop=start+packed;
      valid(stop<=central && raw.every((b,j)=>data[offset+30+j]===b));
      extra(offset+30+n,localExtra,name);
      if (flags&8) {
        valid([14,18,22].every((k,j)=>[0,[crc,packed,size][j]].includes(u32(offset+k))));
        if (u32(stop)===0x08074b50) stop+=4;
        valid(stop+12<=central && u32(stop)===crc && u32(stop+4)===packed && u32(stop+8)===size);
        stop+=12;
      } else valid(u32(offset+14)===crc && u32(offset+18)===packed && u32(offset+22)===size);
      rows.push({name,dir,size,packed,crc,method,offset,start,stop});
      p=next;
    }
    valid(p===end);
    let cursor=0;
    for (const row of [...rows].sort((a,b)=>a.offset-b.offset)) {
      valid(row.offset===cursor);
      cursor=row.stop;
    }
    valid(cursor===central);
    validate(rows,officeLimit||maxBytes,entryLimit);
    return rows;
  }
  const table=Uint32Array.from({length:256},(_,i)=>{
    for (let j=0;j<8;j++) i=(i>>>1)^((i&1)?0xedb88320:0);
    return i;
  });
  async function unpack(data,row,verifyOnly=false) {
    const {size,start,packed,method,crc}=row;
    const body=data.subarray(start,start+packed);
    let sum=0xffffffff;
    function update(chunk) {
      for (let i=0;i<chunk.length;i++) sum=table[(sum^chunk[i])&255]^(sum>>>8);
    }
    const parts=[];
    if (method===8) {
      let used=0;
      const stream=new Blob([body]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      const reader=stream.getReader();
      try {
        while(true) {
          const {done,value}=await reader.read();
          if (done) break;
          if (used+value.length>size) {
            await reader.cancel();
            throw Error("Expanded data exceeds declared size.");
          }
          update(value);
          // Keep the expanded entry in immutable pieces instead of reserving
          // its full declared size on the JS heap before verification.
          if (!verifyOnly) parts.push(new Blob([value]));
          used+=value.length;
        }
      } finally { reader.releaseLock(); }
      valid(used===size);
    } else {
      update(body);
      parts.push(body);
    }
    check(((~sum)>>>0)===crc,"Corrupt ZIP entry (CRC mismatch).");
    if (!verifyOnly) return new Blob(parts,{type:"application/octet-stream"});
  }
  // Office containers must be checked before readers normalize entry names.
  // Verify the actual expansion and CRC sequentially without retaining output.
  async function verifyOffice(buffer,limit=128*1048576,current=()=>true) {
    const data=new Uint8Array(buffer);
    const rows=inspect(data,limit);
    for (const row of rows) {
      if (!current()) return false;
      await unpack(data,row,true);
    }
    return current();
  }
  return {validate,inspect,unpack,maxArchive,verifyOffice};
})();
if (typeof module!=="undefined") module.exports=ZipTools;
