"use strict";

// Only for privately owned source documents that will never be edited.
// pdf-lib's copier remaps dictionary references. Raw stream payloads are
// immutable throughout page import and serialization, so share those bytes.
// Never change vendor prototypes or share stream dictionaries.
function shareStreams(lib, source) {
  for (const [, stream] of source.context.enumerateIndirectObjects()) {
    if (stream instanceof lib.PDFRawStream && stream.getContents().length >= 65536) {
      stream.clone = function (context) {
        return lib.PDFRawStream.of(this.dict.clone(context), this.getContents());
      };
    }
  }
}

// This private input is never edited or transferred after parsing. pdf-lib
// reads raw streams via slice. Only retain a view when a single stream
// occupies most of the file, so a tiny object cannot pin a large input.
async function loadSource(lib, file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length >= 1024 * 1024) {
    bytes.slice = function (start, end) {
      const view = this.subarray(start, end);
      return view.length >= this.length * 0.8 ? view : view.slice();
    };
  }
  return lib.PDFDocument.load(bytes);
}

async function merge(lib, files, progress) {
  const merged = await lib.PDFDocument.create();
  for (let index = 0; index < files.length; index++) {
    const source = await loadSource(lib, files[index]);
    shareStreams(lib, source);
    const pages = await merged.copyPages(source, source.getPageIndices());
    for (const page of pages) merged.addPage(page);
    progress(index + 1);
  }
  return merged.save();
}

if (typeof module !== "undefined") module.exports = {merge, shareStreams};
else {
  importScripts("vendor/pdf-lib.min.js");
  self.onmessage = async ({data}) => {
    try {
      const bytes = await merge(PDFLib, data, done => self.postMessage({done}));
      self.postMessage({bytes}, [bytes.buffer]);
    } catch (error) {
      const memory = error instanceof RangeError || /memory|allocation/i.test(error.message);
      self.postMessage({error: memory ? "Not enough memory. Merge fewer files at a time." :
        "Unable to merge these files. Check for damaged or protected PDFs."});
    }
  };
}
