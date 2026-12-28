"use strict";
const chunk = 1024 * 1024;
const read = (file, offset) => file.slice(offset, offset + chunk).arrayBuffer();

// Fixed boundaries and equal lengths within each bucket. Keep only a rolling
// SHA-256 fingerprint. A match always needs a separate byte comparison.
async function fingerprint(file,id) {
  let state = new Uint8Array(32);
  const input = new Uint8Array(Math.min(file.size,chunk)+32);
  for (let i = 0; i < file.size; i += chunk) {
    if (i && i%(16*chunk)===0) self.postMessage({id,progress:true,phase:"Hashing",fraction:i/file.size});
    const bytes = new Uint8Array(await read(file, i));
    input.set(state);
    input.set(bytes, 32);
    state = new Uint8Array(await crypto.subtle.digest("SHA-256", input.subarray(0,bytes.length+32)));
  }
  return state.join(".");
}

async function equal(a, b, id) {
  for (let i = 0; i < a.size; i += chunk) {
    if (i%(16*chunk)===0) self.postMessage({id,progress:true,phase:"Comparing",fraction:i/a.size});
    const x = new Uint8Array(await read(a, i));
    const y = new Uint8Array(await read(b, i));
    if (x.length !== y.length) return false;
    for (let j=0;j<x.length;j++) if (x[j]!==y[j]) return false;
  }
  return true;
}

function pixels(bitmap, size) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(bitmap, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  canvas.width = 0;
  return Float64Array.from({length:size*size}, (_, i) =>
    .299*data[4*i] + .587*data[4*i+1] + .114*data[4*i+2]);
}

async function inspect(file) {
  if (file.size > 32*chunk || /svg/i.test(file.type) || /\.svgz?$/i.test(file.name))
    return {issue:"Image not checked. The format is unsupported or the file exceeds 32 MiB."};
  const header = new DataView(await file.slice(0,24).arrayBuffer());
  if (header.byteLength===24 && header.getUint32(0)===0x89504e47 &&
      header.getUint32(16)*header.getUint32(20)>32000000) return {issue:"Over 32 MP"};
  const bitmap = await createImageBitmap(file);
  try {
    const {width, height} = bitmap;
    if (width*height > 32000000) return {issue:"Over 32 MP"};
    const p = pixels(bitmap, 128);
    let energy = 0;
    for (let y=1; y<127; y++) for (let x=1; x<127; x++) {
      const i = y*128+x;
      energy += (4*p[i]-p[i-1]-p[i+1]-p[i-128]-p[i+128])**2;
    }
    const sharp = Math.sqrt(energy)/126;
    let values = Array.from(pixels(bitmap, 8));
    const mean = values.reduce((a,b)=>a+b)/64;
    const hashes = [];
    for (let r=0; r<4; r++) {
      hashes.push(values.map(v=>Number(v>=mean)).join(""));
      values = values.map((_,i)=>values[(7-i%8)*8+Math.floor(i/8)]);
    }
    const scale = Math.min(1,320/Math.max(width,height));
    const canvas = new OffscreenCanvas(Math.max(1,width*scale),Math.max(1,height*scale));
    canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
    let preview;
    try { preview = await canvas.convertToBlob({type:"image/jpeg",quality:.78}); }
    finally { canvas.width = 0; }
    const quality = Math.log2(width*height) + Math.log2(1+Math.min(100,sharp));
    return {width,height,sharp,hashes,mean,quality,preview};
  } finally { bitmap.close(); }
}

self.onmessage = async ({data:items}) => {
  const sizes = new Map(), matches = new Map();
  for (const {file} of items) sizes.set(file.size,(sizes.get(file.size)||0)+1);
  for (const {file,id,type} of items) {
    self.postMessage({id,progress:true});
    const result = {id,group:id};
    if (sizes.get(file.size)>1) {
      try {
        const key = file.size+"-"+await fingerprint(file,id);
        const bucket = matches.get(key)||[];
        for (const other of bucket) {
          if (await equal(file,other.file,id)) {
            result.group = other.id;
            break;
          }
        }
        if (result.group===id) bucket.push({file,id});
        matches.set(key,bucket);
      } catch { result.error = "Could not verify bytes"; }
    }
    if (type==="image") {
      try { Object.assign(result,await inspect(file)); }
      catch { result.issue = "The browser could not read this image."; }
    }
    self.postMessage(result);
  }
  self.postMessage({done:true});
};
