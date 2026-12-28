"use strict";

async function loadPdfEncoder() {
  return (await loadToolLibrary("jspdf")).jsPDF;
}

async function initPdfToolkit() {
  const toolSelector = document.getElementById("toolSelector");

  const panels = {
    merge: document.getElementById("mergeTool"),
    split: document.getElementById("splitTool"),
    images: document.getElementById("imagesTool"),
    pdfjpg: document.getElementById("pdfjpgTool"),
    rotate: document.getElementById("rotateTool"),
    extract: document.getElementById("extractTool"),
    delete: document.getElementById("deleteTool"),
    png: document.getElementById("pngTool"),
    watermark: document.getElementById("watermarkTool"),
    compress: document.getElementById("compressTool"),
    reorder: document.getElementById("reorderTool"),
    numbers: document.getElementById("numbersTool"),
    sign: document.getElementById("signTool"),
    ocr: document.getElementById("ocrTool"),
    compare: document.getElementById("compareTool"),
    redact: document.getElementById("redactTool"),
    compose: document.getElementById("composeTool"),
    crop: document.getElementById("cropTool"),
  };

  if (!toolSelector || Object.values(panels).some((panel) => !panel)) {
    console.error("PDF tools: HTML and JS do not match.");
    return;
  }

  const PDFJS_LOCAL_BASE = "../assets/js/vendor/pdfjs-dist/";
  window.__xavertPdfJsConfig = Object.freeze({
    workerSrc: `${PDFJS_LOCAL_BASE}legacy/build/pdf.worker.min.mjs`,
    cMapUrl: `${PDFJS_LOCAL_BASE}cmaps/`,
    iccUrl: `${PDFJS_LOCAL_BASE}iccs/`,
    standardFontDataUrl: `${PDFJS_LOCAL_BASE}standard_fonts/`,
    wasmUrl: `${PDFJS_LOCAL_BASE}wasm/`,
  });
  const pdfjsConfig = window.__xavertPdfJsConfig;
  async function renderer() {
    const lib = await import("./vendor/pdfjs-dist/legacy/build/pdf.min.mjs");
    lib.GlobalWorkerOptions.workerSrc = pdfjsConfig.workerSrc;
    window.pdfjsLib = lib;
    return lib;
  }

  const MB = 1024 * 1024;
  const deviceMemory = Number(navigator.deviceMemory) || 4;
  // Prompt earlier on small or unreported devices. File size alone cannot
  // predict decoded pages, browser memory pressure or allocation failures.
  const softInputLimit = Math.max(16 * MB, Math.min(160 * MB, deviceMemory * 16 * MB));
  const hardInputLimit = Math.max(300 * MB, Math.min(800 * MB, deviceMemory * 130 * MB));
  const pageCountPreviewLimit = Math.min(32 * MB, deviceMemory * 4 * MB);
  const maxCanvasPixels =
    deviceMemory <= 2 ? 12_000_000 : deviceMemory <= 4 ? 20_000_000 : 32_000_000;
  const renderWarnPages = deviceMemory <= 2 ? 60 : deviceMemory <= 4 ? 120 : 200;
  const renderHardPages = deviceMemory <= 2 ? 200 : deviceMemory <= 4 ? 350 : 600;
  const splitWarnPages = 300;
  const splitHardPages = 2000;

  const operationVersions = Object.fromEntries(
    Object.keys(panels).map((key) => [key, 0]),
  );

  const inputConfig = {
    mergeFiles: { countId: "mergeCount", emptyText: "No files selected", mode: "multi-pdf", operation: "merge" },
    splitFile: { countId: "splitCount", emptyText: "No file selected", mode: "pdf", operation: "split" },
    imageFiles: { countId: "imageCount", emptyText: "No files selected", mode: "multi-image", operation: "images" },
    pdfJpgFile: { countId: "pdfJpgCount", emptyText: "No file selected", mode: "pdf-pages", operation: "pdfjpg" },
    rotateFile: { countId: "rotateCount", emptyText: "No file selected", mode: "pdf-pages", operation: "rotate" },
    extractFile: { countId: "extractCount", emptyText: "No file selected", mode: "pdf-pages", operation: "extract" },
    deleteFile: { countId: "deleteCount", emptyText: "No file selected", mode: "pdf-pages", operation: "delete" },
    pngFile: { countId: "pngCount", emptyText: "No file selected", mode: "pdf-pages", operation: "png" },
    watermarkFile: { countId: "watermarkCount", emptyText: "No file selected", mode: "pdf-pages", operation: "watermark" },
    compressFile: { countId: "compressCount", emptyText: "No file selected", mode: "pdf-pages", operation: "compress" },
    reorderFile: { countId: "reorderCount", emptyText: "No file selected", mode: "pdf-pages", operation: "reorder" },
    numbersFile: { countId: "numbersCount", emptyText: "No file selected", mode: "pdf-pages", operation: "numbers" },
    signPdfFile: { countId: "signPdfCount", emptyText: "No PDF selected", mode: "pdf-pages", operation: "sign" },
    signatureImageFile: { countId: "signatureImageCount", emptyText: "No signature image selected", mode: "image", operation: "sign" },
    ocrPdfFile: { countId: "ocrPdfCount", emptyText: "No file selected", mode: "pdf-pages", operation: "ocr" },
    compareFirstFile: { countId: "compareFirstCount", emptyText: "No first PDF selected", mode: "pdf-pages", operation: "compare" },
    compareSecondFile: { countId: "compareSecondCount", emptyText: "No second PDF selected", mode: "pdf-pages", operation: "compare" },
    redactFile: { countId: "redactCount", emptyText: "No file selected", mode: "pdf-pages", operation: "redact" },
    cropFile: { countId: "cropCount", emptyText: "No file selected", mode: "pdf-pages", operation: "crop" },
  };

  class OperationCancelledError extends Error {
    constructor() {
      super("Operation cancelled.");
      this.name = "OperationCancelledError";
    }
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function setMessage(id, text = "", type = "info") {
    const element = byId(id);
    if (!element) return;

    const safeType = ["success", "error", "info"].includes(type) ? type : "info";
    element.textContent = text;
    element.classList.remove("message-success", "message-error", "message-info");
    if (text) element.classList.add(`message-${safeType}`);
  }

  function notify(id, text, type = "info") {
    if (type === "error" && /out of memory|allocation failed|array buffer allocation|invalid typed array length/i.test(text))
      text = "Not enough memory. Close other tabs or try fewer pages.";
    setMessage(id, text, type);
    if (text && type !== "info" && typeof window.showToast === "function") {
      window.showToast(text, type);
    }
  }

  function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "0 KB";
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
    if (bytes >= MB) return `${(bytes / MB).toFixed(2)} MB`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  const cancellations = new Map();
  function startOperation(key) {
    cancellations.get(key)?.();
    cancellations.delete(key);
    operationVersions[key] += 1;
    return operationVersions[key];
  }

  const operationButtons = {
    merge: "mergeBtn",
    split: "splitBtn",
    images: "imagesToPdfBtn",
    pdfjpg: "pdfToJpgBtn",
    rotate: "rotateBtn",
    extract: "extractBtn",
    delete: "deleteBtn",
    png: "pdfToPngBtn",
    watermark: "watermarkBtn",
    compress: "compressBtn",
    reorder: "reorderBtn",
    numbers: "numbersBtn",
    sign: "signBtn",
    ocr: "ocrBtn",
    compare: "compareBtn",
    redact: "redactBtn",
    crop: "cropBtn",
  };

  function cancelOperation(key) {
    if (!(key in operationVersions)) return;
    cancellations.get(key)?.();
    cancellations.delete(key);
    operationVersions[key] += 1;
    const button = byId(operationButtons[key]);
    if (button) button.disabled = false;
    const panel = panels[key];
    if (panel) panel.setAttribute("aria-busy", "false");
  }

  window.addEventListener("pagehide", cancelAllOperations);

  function cancelAllOperations() {
    Object.keys(operationVersions).forEach(cancelOperation);
  }

  function ensureActive(key, version) {
    if (operationVersions[key] !== version) throw new OperationCancelledError();
  }

  function setBusy(buttonId, panelKey, busy) {
    const button = byId(buttonId);
    const panel = panels[panelKey];
    if (!busy) cancellations.delete(panelKey);
    if (button) button.disabled = busy;
    if (panel) panel.setAttribute("aria-busy", busy ? "true" : "false");
  }

  function isPdfFile(file) {
    return Boolean(file) && (file.type === "application/pdf" || /\.pdf$/i.test(file.name));
  }

  function isSupportedImage(file) {
    return Boolean(file) && ["image/jpeg", "image/png"].includes(file.type);
  }

  function validatePdfFile(file, messageId) {
    if (!file) {
      notify(messageId, "Please select one PDF file.", "error");
      return false;
    }
    if (!isPdfFile(file)) {
      notify(messageId, "Please select a valid PDF file.", "error");
      return false;
    }
    return true;
  }

  function totalFileSize(files) {
    return files.reduce((sum, file) => sum + (file?.size || 0), 0);
  }

  function confirmInputSize(files, label, messageId) {
    const total = totalFileSize(files);

    if (total > hardInputLimit) {
      notify(
        messageId,
        `${label} exceeds the input limit for this operation (${formatFileSize(total)}).`,
        "error",
      );
      return false;
    }

    if (total > softInputLimit) {
      return window.confirm(
        `${label} is ${formatFileSize(total)}. Processing may use significant memory and can be slow. Continue?`,
      );
    }

    return true;
  }

  function confirmPageCount(pageCount, label, hardLimit = renderHardPages, warnLimit = renderWarnPages) {
    if (pageCount > hardLimit) {
      throw new Error(
        `${label} has ${pageCount} pages, which exceeds the safe browser limit for this operation (${hardLimit} pages on this device).`,
      );
    }

    if (pageCount > warnLimit) {
      return window.confirm(
        `${label} has ${pageCount} pages. This operation may use significant memory and take a long time. Continue?`,
      );
    }

    return true;
  }

  function setInputFiles(input, files) {
    const transfer = new DataTransfer();
    Array.from(files).forEach((file) => transfer.items.add(file));
    input.files = transfer.files;
  }

  async function loadPdfJs(file) { return DocumentMedia.loadPdfJs(file,await renderer(),pdfjsConfig); }

  const counts = new WeakMap();
  function getPdfPageCount(file) {
    if (!counts.has(file)) counts.set(file, readPageCount(file).catch(error => {
      counts.delete(file);
      throw error;
    }));
    return counts.get(file);
  }

  async function readPageCount(file) {
    let pdf = null;
    try {
      pdf = await loadPdfJs(file);
      return pdf.numPages;
    } finally {
      if (pdf) await pdf.destroy();
    }
  }

  async function updateFileCount(inputId) {
    const input = byId(inputId);
    const item = inputConfig[inputId];
    if (!input || !item) return;

    const count = byId(item.countId);
    const files = Array.from(input.files ?? []);
    if (!count) return;

    if (!files.length) {
      count.textContent = item.emptyText;
      return;
    }

    if (item.mode === "multi-pdf" || item.mode === "multi-image") {
      const label = item.mode === "multi-pdf" ? "PDF files" : "image files";
      count.textContent = `${files.length} ${label} selected • ${formatFileSize(totalFileSize(files))}`;
      return;
    }

    const file = files[0];

    if (item.mode === "image" || item.mode === "pdf") {
      count.textContent = `${file.name} • ${formatFileSize(file.size)}`;
      return;
    }

    if (item.mode === "pdf-pages") {
      if (file.size > pageCountPreviewLimit) {
        count.textContent = `${file.name} • ${formatFileSize(file.size)} • large file (page count checked when processing)`;
        return;
      }

      count.textContent = `${file.name} • ${formatFileSize(file.size)} • reading pages...`;
      try {
        const pageCount = await getPdfPageCount(file);
        if (input.files?.[0] !== file) return;
        count.textContent = `${file.name} • ${formatFileSize(file.size)} • ${pageCount} pages`;
      } catch {
        if (input.files?.[0] !== file) return;
        count.textContent = `${file.name} • ${formatFileSize(file.size)} • unable to read pages`;
      }
    }
  }

  function setupDropZones() {
    document.querySelectorAll("[data-drop-target]").forEach((zone) => {
      const inputId = zone.dataset.dropTarget;
      const input = byId(inputId);
      if (!input) return;

      zone.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          input.click();
        }
      });

      zone.addEventListener("dragover", (event) => {
        event.preventDefault();
        zone.classList.add("dragover");
      });

      zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));

      zone.addEventListener("drop", (event) => {
        event.preventDefault();
        zone.classList.remove("dragover");
        if (!event.dataTransfer?.files?.length) return;

        try {
          setInputFiles(input, event.dataTransfer.files);
          input.dispatchEvent(new Event("change", { bubbles: true }));
        } catch (error) {
          console.error(error);
        }
      });

      input.addEventListener("change", () => {
        cancelOperation(inputConfig[inputId]?.operation);
        void updateFileCount(inputId);
      });
    });
  }

  function switchTool() {
    cancelAllOperations();
    Object.entries(panels).forEach(([key, panel]) => {
      panel.hidden = key !== toolSelector.value;
    });
  }

  function clearFileInput(inputId) {
    const input = byId(inputId);
    const item = inputConfig[inputId];
    if (input) input.value = "";
    if (item) {
      cancelOperation(item.operation);
      const count = byId(item.countId);
      if (count) count.textContent = item.emptyText;
    }
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.hidden = true;
    try {
      document.body.append(link);
      link.click();
    } finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
  }

  function downloadText(text, fileName) {
    downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), fileName);
  }

  let tesseractLoadPromise = null;

  function loadTesseract() {
    if (window.Tesseract?.createWorker) return Promise.resolve(window.Tesseract);
    if (tesseractLoadPromise) return tesseractLoadPromise;

    tesseractLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "../assets/js/vendor/tesseract.js@7.0.0/tesseract.min.js";
      script.async = true;
      script.onload = () => {
        if (window.Tesseract?.createWorker) resolve(window.Tesseract);
        else reject(new Error("OCR library loaded without the expected API."));
      };
      script.onerror = () => reject(new Error("Unable to load the OCR library."));
      document.head.append(script);
    }).catch((error) => {
      tesseractLoadPromise = null;
      throw error;
    });

    return tesseractLoadPromise;
  }

  async function extractPageText(page) {
    const content = await page.getTextContent();
    let text = "";

    content.items.forEach((item) => {
      const value = typeof item.str === "string" ? item.str : "";
      if (!value) return;
      text += value;
      text += item.hasEOL ? "\n" : " ";
    });

    return text
      .replace(/[ \t]+\n/g, "\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  }

  function selectedPageNumbers(value, pageCount) {
    const parsed = parsePageSelection(value, pageCount, true);
    return parsed.length
      ? parsed.map((index) => index + 1)
      : Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  function parsePageSelection(value, pageCount, allowRange = true) {
    const text = value.trim();
    if (!text) return [];

    const pages = [];
    text.split(",").forEach((token) => {
      const item = token.trim();
      if (!item) return;

      if (allowRange && item.includes("-")) {
        const match = item.match(/^(\d+)\s*-\s*(\d+)$/);
        if (!match) throw new Error("Invalid page range.");
        const start = Number(match[1]);
        const end = Number(match[2]);
        if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > pageCount || start > end) {
          throw new Error("Invalid page range.");
        }
        for (let page = start; page <= end; page += 1) pages.push(page - 1);
      } else {
        const page = Number(item);
        if (!Number.isInteger(page) || page < 1 || page > pageCount) {
          throw new Error("One or more page numbers are invalid.");
        }
        pages.push(page - 1);
      }
    });
    return [...new Set(pages)];
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Unable to read image."));
      };
      image.src = url;
    });
  }

  const { canvasToBlob } = DocumentMedia;

  function releaseCanvas(canvas) {
    if (!canvas) return;
    canvas.width = 1;
    canvas.height = 1;
  }

  async function renderPdfPage(page, requestedScale, key, version) {
    const preview = !key;
    if (key) ensureActive(key, version);
    const baseViewport = page.getViewport({ scale: 1 });
    const basePixels = Math.max(1, baseViewport.width * baseViewport.height);
    const safeScale = Math.min(requestedScale, Math.sqrt(maxCanvasPixels / basePixels));
    if (safeScale < requestedScale && !preview)
      throw new Error("The requested resolution exceeds the canvas limit. Use a smaller page.");
    const scale = safeScale;
    const viewport = page.getViewport({ scale });
    if (Math.max(viewport.width, viewport.height) > 16384)
      throw new Error("This page is too large to render at the requested resolution.");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });

    if (!context) throw new Error("Canvas is unavailable.");

    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    try {
      const task = page.render({ canvasContext: context, viewport, background: "#ffffff" });
      if (key) cancellations.set(key, () => task.cancel());
      await task.promise;
      if (key) ensureActive(key, version);
      return { canvas, viewport, baseViewport, scale };
    } catch (error) {
      releaseCanvas(canvas);
      if (key) ensureActive(key, version);
      throw error;
    } finally {
      if (key && operationVersions[key] === version) cancellations.delete(key);
    }
  }

  function mergeInWorker(files, version) {
    return new Promise((resolve, reject) => {
      const worker = new Worker("../assets/js/pdf-merge-worker.js");
      const finish = (error, bytes) => {
        worker.terminate();
        if (error) reject(error);
        else resolve(bytes);
      };
      cancellations.set("merge", () => finish(new OperationCancelledError()));
      worker.onerror = worker.onmessageerror = () =>
        finish(new Error("PDF processing stopped. Try fewer files or reload the page."));
      worker.onmessage = ({ data }) => {
        if (version !== operationVersions.merge) return;
        if (data.error) return finish(new Error(data.error));
        if (data.bytes) return finish(null, data.bytes);
        setMessage("mergeMessage", data.done === files.length ? "Finalizing merged PDF..." :
          "Merging file " + (data.done + 1) + " of " + files.length + "...");
      };
      setMessage("mergeMessage", "Merging file 1 of " + files.length + "...");
      try { worker.postMessage(files); } catch (error) { finish(error); }
    });
  }

  async function mergePdf() {
    const key = "merge";
    const files = Array.from(byId("mergeFiles").files ?? []);

    if (files.length < 2) {
      notify("mergeMessage", "Please select at least two PDF files.", "error");
      return;
    }
    if (files.some((file) => !isPdfFile(file))) {
      notify("mergeMessage", "All selected files must be PDFs.", "error");
      return;
    }
    if (!confirmInputSize(files, "The selected PDF files", "mergeMessage")) return;

    const version = startOperation(key);
    setBusy("mergeBtn", key, true);

    try {
      const bytes = await mergeInWorker(files, version);
      ensureActive(key, version);
      downloadBlob(new Blob([bytes], { type: "application/pdf" }), "merged-document.pdf");
      notify("mergeMessage", "PDF files merged successfully.", "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("mergeMessage", error.message || "Unable to merge PDF files.", "error");
      }
    } finally {
      if (operationVersions[key] === version) setBusy("mergeBtn", key, false);
    }
  }

  async function splitPdf() {
    const key = "split";
    const file = byId("splitFile").files?.[0];
    if (!validatePdfFile(file, "splitMessage")) return;
    if (!confirmInputSize([file], "This PDF", "splitMessage")) return;

    const version = startOperation(key);
    setBusy("splitBtn", key, true);

    try {
      setMessage("splitMessage", "Reading PDF...", "info");
      const source = await (await loadToolLibrary("PDFLib")).PDFDocument.load(await file.arrayBuffer());
      ensureActive(key, version);
      const pageCount = source.getPageCount();
      const mode = byId("splitMode").value;
      const input = byId("splitPages").value;
      let pages = [];

      if (mode === "all") {
        pages = Array.from({ length: pageCount }, (_, index) => index);
      } else if (mode === "range") {
        pages = parsePageSelection(input, pageCount, true);
        if (!pages.length || !input.includes("-")) throw new Error("Please enter a valid range, for example 1-3.");
      } else {
        pages = parsePageSelection(input, pageCount, false);
        if (!pages.length) throw new Error("Please enter valid pages, for example 1,3,5.");
      }

      if (pages.length > splitHardPages) {
        throw new Error(`Splitting more than ${splitHardPages} pages at once is not supported safely in the browser.`);
      }
      if (pages.length > splitWarnPages && !window.confirm(`This will create ${pages.length} separate PDFs in one ZIP file and may use significant memory. Continue?`)) {
        throw new OperationCancelledError();
      }

      const zip = new (await loadToolLibrary("JSZip"))();
      for (let position = 0; position < pages.length; position += 1) {
        ensureActive(key, version);
        setMessage("splitMessage", `Creating page ${position + 1} of ${pages.length}...`, "info");
        const pageIndex = pages[position];
        const result = await (await loadToolLibrary("PDFLib")).PDFDocument.create();
        const [page] = await result.copyPages(source, [pageIndex]);
        result.addPage(page);
        zip.file(`page-${pageIndex + 1}.pdf`, await result.save());
      }

      ensureActive(key, version);
      setMessage("splitMessage", "Building ZIP file...", "info");
      const zipBlob = await zip.generateAsync({ type: "blob", compression: "STORE", streamFiles: true });
      ensureActive(key, version);
      downloadBlob(zipBlob, "split-pages.zip");
      notify("splitMessage", "PDF pages extracted successfully.", "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("splitMessage", error instanceof Error ? error.message : "Unable to split PDF file.", "error");
      }
    } finally {
      if (operationVersions[key] === version) setBusy("splitBtn", key, false);
    }
  }

  async function imagesToPdf() {
    const key = "images";
    const files = Array.from(byId("imageFiles").files ?? []);
    if (!files.length) {
      notify("imageMessage", "Please select at least one image file.", "error");
      return;
    }
    if (files.some((file) => !isSupportedImage(file))) {
      notify("imageMessage", "Only JPG and PNG images are supported.", "error");
      return;
    }
    if (!confirmInputSize(files, "The selected images", "imageMessage")) return;

    const version = startOperation(key);
    setBusy("imagesToPdfBtn", key, true);

    try {
      const jsPDF = await loadPdfEncoder();
      ensureActive(key, version);
      const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
      const pageWidth = 210;
      const pageHeight = 297;

      for (let index = 0; index < files.length; index += 1) {
        ensureActive(key, version);
        setMessage("imageMessage", `Adding image ${index + 1} of ${files.length}...`, "info");
        const file = files[index];
        const { naturalWidth, naturalHeight } = await loadImageFromFile(file);
        const bytes = new Uint8Array(await file.arrayBuffer());
        ensureActive(key, version);

        let width = pageWidth;
        let height = (naturalHeight * width) / naturalWidth;
        if (height > pageHeight) {
          height = pageHeight;
          width = (naturalWidth * height) / naturalHeight;
        }

        if (index > 0) pdf.addPage("a4", "portrait");
        pdf.addImage(
          bytes,
          file.type === "image/png" ? "PNG" : "JPEG",
          (pageWidth - width) / 2,
          (pageHeight - height) / 2,
          width,
          height,
          undefined,
          "FAST",
        );
      }

      ensureActive(key, version);
      downloadBlob(pdf.output("blob"), "images-to-pdf.pdf");
      notify("imageMessage", "Images converted to PDF successfully.", "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("imageMessage", "Unable to convert images to PDF.", "error");
      }
    } finally {
      if (operationVersions[key] === version) setBusy("imagesToPdfBtn", key, false);
    }
  }

  async function pdfToImages(format) {
    const key = format === "jpg" ? "pdfjpg" : "png";
    const inputId = format === "jpg" ? "pdfJpgFile" : "pngFile";
    const messageId = format === "jpg" ? "pdfJpgMessage" : "pngMessage";
    const buttonId = format === "jpg" ? "pdfToJpgBtn" : "pdfToPngBtn";
    const file = byId(inputId).files?.[0];

    if (!validatePdfFile(file, messageId)) return;
    if (!confirmInputSize([file], "This PDF", messageId)) return;

    const version = startOperation(key);
    setBusy(buttonId, key, true);
    let pdf = null;

    try {
      setMessage(messageId, "Reading PDF...", "info");
      pdf = await loadPdfJs(file);
      ensureActive(key, version);
      if (!confirmPageCount(pdf.numPages, "This PDF")) throw new OperationCancelledError();

      const zip = new (await loadToolLibrary("JSZip"))();
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        ensureActive(key, version);
        setMessage(messageId, `Converting page ${pageNumber} of ${pdf.numPages}...`, "info");
        const page = await pdf.getPage(pageNumber);
        let canvas = null;

        try {
          ({ canvas } = await renderPdfPage(page, 2, key, version));
          ensureActive(key, version);
          const blob = format === "jpg"
            ? await canvasToBlob(canvas, "image/jpeg", 0.92)
            : await canvasToBlob(canvas, "image/png");
          ensureActive(key, version);
          zip.file(`page-${pageNumber}.${format}`, blob);
        } finally {
          try { page.cleanup(); } catch {}
          releaseCanvas(canvas);
        }
      }

      ensureActive(key, version);
      await pdf.destroy();
      pdf = null;
      ensureActive(key, version);
      setMessage(messageId, "Building ZIP file...", "info");
      const zipBlob = await zip.generateAsync({ type: "blob", compression: "STORE", streamFiles: true });
      ensureActive(key, version);
      downloadBlob(zipBlob, `pdf-to-${format}.zip`);
      notify(messageId, `PDF converted to ${format.toUpperCase()} successfully.`, "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify(messageId, error instanceof Error ? error.message : `Unable to convert PDF to ${format.toUpperCase()}.`, "error");
      }
    } finally {
      if (pdf) {
        try { await pdf.destroy(); } catch {}
      }
      if (operationVersions[key] === version) setBusy(buttonId, key, false);
    }
  }

  async function runPdfLibEdit({ key, file, messageId, buttonId, busyText, outputName, edit, successText }) {
    if (!validatePdfFile(file, messageId)) return;
    if (!confirmInputSize([file], "This PDF", messageId)) return;

    const version = startOperation(key);
    setBusy(buttonId, key, true);

    try {
      setMessage(messageId, busyText, "info");
      const pdf = await (await loadToolLibrary("PDFLib")).PDFDocument.load(await file.arrayBuffer());
      ensureActive(key, version);
      await edit(pdf, version);
      ensureActive(key, version);
      const bytes = await pdf.save();
      ensureActive(key, version);
      downloadBlob(new Blob([bytes], { type: "application/pdf" }), outputName);
      notify(messageId, successText, "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify(messageId, error instanceof Error ? error.message : "Unable to process PDF.", "error");
      }
    } finally {
      if (operationVersions[key] === version) setBusy(buttonId, key, false);
    }
  }

  async function rotatePdf() {
    const angle = Number(byId("rotateAngle").value);
    await runPdfLibEdit({
      key: "rotate",
      file: byId("rotateFile").files?.[0],
      messageId: "rotateMessage",
      buttonId: "rotateBtn",
      busyText: "Rotating PDF...",
      outputName: "rotated-document.pdf",
      successText: "PDF rotated successfully.",
      edit: async (pdf) => {
        pdf.getPages().forEach((page) => page.setRotation(window.PDFLib.degrees((page.getRotation().angle + angle) % 360)));
      },
    });
  }

  async function extractPages() {
    const key = "extract";
    const file = byId("extractFile").files?.[0];
    if (!validatePdfFile(file, "extractMessage")) return;
    if (!confirmInputSize([file], "This PDF", "extractMessage")) return;

    const version = startOperation(key);
    setBusy("extractBtn", key, true);

    try {
      setMessage("extractMessage", "Extracting pages...", "info");
      const source = await (await loadToolLibrary("PDFLib")).PDFDocument.load(await file.arrayBuffer());
      ensureActive(key, version);
      const pages = parsePageSelection(
        byId("extractPages").value,
        source.getPageCount(),
        true,
      );
      if (!pages.length) throw new Error("Please enter valid page numbers.");

      const result = await (await loadToolLibrary("PDFLib")).PDFDocument.create();
      const copied = await result.copyPages(source, pages);
      copied.forEach((page) => result.addPage(page));
      ensureActive(key, version);
      const bytes = await result.save();
      ensureActive(key, version);
      downloadBlob(
        new Blob([bytes], { type: "application/pdf" }),
        "extracted-pages.pdf",
      );
      notify("extractMessage", "Pages extracted successfully.", "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify(
          "extractMessage",
          error instanceof Error ? error.message : "Unable to extract pages.",
          "error",
        );
      }
    } finally {
      if (operationVersions[key] === version) setBusy("extractBtn", key, false);
    }
  }

  async function deletePages() {
    const file = byId("deleteFile").files?.[0];
    if (!validatePdfFile(file, "deleteMessage")) return;
    if (!confirmInputSize([file], "This PDF", "deleteMessage")) return;

    const key = "delete";
    const version = startOperation(key);
    setBusy("deleteBtn", key, true);

    try {
      setMessage("deleteMessage", "Deleting pages...", "info");
      const source = await (await loadToolLibrary("PDFLib")).PDFDocument.load(await file.arrayBuffer());
      ensureActive(key, version);
      const pageCount = source.getPageCount();
      const pagesToDelete = parsePageSelection(byId("deletePages").value, pageCount, true);
      if (!pagesToDelete.length) throw new Error("Please enter valid pages to delete.");
      const deleteSet = new Set(pagesToDelete);
      const keep = Array.from({ length: pageCount }, (_, index) => index).filter((index) => !deleteSet.has(index));
      if (!keep.length) throw new Error("You cannot delete all pages.");
      const result = await (await loadToolLibrary("PDFLib")).PDFDocument.create();
      const copied = await result.copyPages(source, keep);
      copied.forEach((page) => result.addPage(page));
      ensureActive(key, version);
      downloadBlob(new Blob([await result.save()], { type: "application/pdf" }), "cleaned-document.pdf");
      notify("deleteMessage", "Pages deleted successfully.", "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("deleteMessage", error instanceof Error ? error.message : "Unable to delete pages.", "error");
      }
    } finally {
      if (operationVersions[key] === version) setBusy("deleteBtn", key, false);
    }
  }

  async function watermarkPdf() {
    const text = byId("watermarkText").value.trim();
    const size = Number(byId("watermarkSize").value);
    if (!text) {
      notify("watermarkMessage", "Please enter watermark text.", "error");
      return;
    }
    if (!Number.isFinite(size) || size < 10 || size > 120) {
      notify("watermarkMessage", "Watermark size must be between 10 and 120.", "error");
      return;
    }

    await runPdfLibEdit({
      key: "watermark",
      file: byId("watermarkFile").files?.[0],
      messageId: "watermarkMessage",
      buttonId: "watermarkBtn",
      busyText: "Applying watermark...",
      outputName: "watermarked-document.pdf",
      successText: "Watermark added successfully.",
      edit: async (pdf) => {
        pdf.getPages().forEach((page) => {
          const { width, height } = page.getSize();
          page.drawText(text, {
            x: Math.max(20, width * 0.2),
            y: height * 0.5,
            size,
            opacity: 0.3,
            rotate: window.PDFLib.degrees(45),
          });
        });
      },
    });
  }

  async function compressPdf() {
    const key = "compress";
    const file = byId("compressFile").files?.[0];
    if (!validatePdfFile(file, "compressMessage")) return;
    if (!confirmInputSize([file], "This PDF", "compressMessage")) return;

    const version = startOperation(key);
    setBusy("compressBtn", key, true);
    let source = null;

    try {
      const settings = {
        low: { scale: 1.5, quality: 0.82 },
        medium: { scale: 1.2, quality: 0.66 },
        high: { scale: 0.9, quality: 0.48 },
      }[byId("compressLevel").value];

      setMessage("compressMessage", "Reading PDF...", "info");
      const jsPDF = await loadPdfEncoder();
      ensureActive(key, version);
      source = await loadPdfJs(file);
      ensureActive(key, version);
      if (!confirmPageCount(source.numPages, "This PDF")) throw new OperationCancelledError();

      let result = null;
      for (let pageNumber = 1; pageNumber <= source.numPages; pageNumber += 1) {
        ensureActive(key, version);
        setMessage("compressMessage", `Compressing page ${pageNumber} of ${source.numPages}...`, "info");
        const page = await source.getPage(pageNumber);
        let canvas = null;

        try {
          const rendered = await renderPdfPage(page, settings.scale, key, version);
          canvas = rendered.canvas;
          const { baseViewport } = rendered;
          const jpegBlob = await canvasToBlob(canvas, "image/jpeg", settings.quality);
          releaseCanvas(canvas);
          canvas = null;
          ensureActive(key, version);
          const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
          ensureActive(key, version);

          const pageWidth = baseViewport.width;
          const pageHeight = baseViewport.height;
          const orientation = pageWidth > pageHeight ? "landscape" : "portrait";

          if (!result) {
            result = new jsPDF({ orientation, unit: "pt", format: [pageWidth, pageHeight], compress: true });
          } else {
            result.addPage([pageWidth, pageHeight], orientation);
          }

          result.addImage(jpegBytes, "JPEG", 0, 0, pageWidth, pageHeight, undefined, "FAST");
        } finally {
          try { page.cleanup(); } catch {}
          releaseCanvas(canvas);
        }
      }

      await source.destroy();
      source = null;
      if (!result) throw new Error("Unable to rebuild PDF.");
      ensureActive(key, version);
      setMessage("compressMessage", "Finalizing compressed PDF...", "info");
      const blob = result.output("blob");
      const reduction = Math.round((1 - blob.size / file.size) * 100);
      ensureActive(key, version);
      downloadBlob(blob, "compressed-document.pdf");

      const sizeResult = reduction > 0 ? `Reduction: ${reduction}%` : "No size reduction";
      notify(
        "compressMessage",
        `Compression complete. Original: ${formatFileSize(file.size)} • Output: ${formatFileSize(blob.size)} • ${sizeResult}. Pages were rasterized.`,
        "success",
      );
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("compressMessage", error instanceof Error ? error.message : "Unable to compress PDF.", "error");
      }
    } finally {
      if (source) {
        try { await source.destroy(); } catch {}
      }
      if (operationVersions[key] === version) setBusy("compressBtn", key, false);
    }
  }

  async function reorderPages() {
    const file = byId("reorderFile").files?.[0];
    if (!validatePdfFile(file, "reorderMessage")) return;
    if (!confirmInputSize([file], "This PDF", "reorderMessage")) return;

    const key = "reorder";
    const version = startOperation(key);
    setBusy("reorderBtn", key, true);

    try {
      setMessage("reorderMessage", "Reordering pages...", "info");
      const source = await (await loadToolLibrary("PDFLib")).PDFDocument.load(await file.arrayBuffer());
      ensureActive(key, version);
      const pageCount = source.getPageCount();
      const rawItems = byId("reorderPages").value.split(",").map((item) => item.trim());
      if (!rawItems.length || rawItems.some((item) => !/^\d+$/.test(item))) throw new Error("Please enter a valid page order.");
      const values = rawItems.map(Number);
      if (new Set(values).size !== values.length) throw new Error("Duplicate page numbers are not allowed.");
      if (values.some((page) => page < 1 || page > pageCount)) throw new Error("One or more page numbers are invalid.");

      const result = await (await loadToolLibrary("PDFLib")).PDFDocument.create();
      const copied = await result.copyPages(source, values.map((page) => page - 1));
      copied.forEach((page) => result.addPage(page));
      ensureActive(key, version);
      downloadBlob(new Blob([await result.save()], { type: "application/pdf" }), "reordered-document.pdf");
      notify("reorderMessage", "Pages reordered successfully.", "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("reorderMessage", error instanceof Error ? error.message : "Unable to reorder pages.", "error");
      }
    } finally {
      if (operationVersions[key] === version) setBusy("reorderBtn", key, false);
    }
  }

  async function addPageNumbers() {
    const startNumber = Number(byId("numbersStart").value);
    if (!Number.isInteger(startNumber) || startNumber < 1) {
      notify("numbersMessage", "Start number must be at least 1.", "error");
      return;
    }

    const position = byId("numbersPosition").value;
    await runPdfLibEdit({
      key: "numbers",
      file: byId("numbersFile").files?.[0],
      messageId: "numbersMessage",
      buttonId: "numbersBtn",
      busyText: "Adding page numbers...",
      outputName: "numbered-document.pdf",
      successText: "Page numbers added successfully.",
      edit: async (pdf) => {
        pdf.getPages().forEach((page, index) => {
          const { width, height } = page.getSize();
          const text = String(startNumber + index);
          const fontSize = 12;
          const approxWidth = text.length * fontSize * 0.55;
          const positions = {
            "bottom-left": [36, 24],
            "bottom-center": [(width - approxWidth) / 2, 24],
            "bottom-right": [width - approxWidth - 36, 24],
            "top-left": [36, height - 36],
            "top-center": [(width - approxWidth) / 2, height - 36],
            "top-right": [width - approxWidth - 36, height - 36],
          };
          const [x, y] = positions[position];
          page.drawText(text, { x, y, size: fontSize, color: window.PDFLib.rgb(0, 0, 0) });
        });
      },
    });
  }

  const signatureCanvas = byId("signatureCanvas");
  const signatureContext = signatureCanvas?.getContext("2d");
  const signPreviewCanvas = byId("signPreviewCanvas");
  const signPreviewStage = byId("signPreviewStage");
  const signOverlay = byId("signOverlay");
  const signOverlayImage = byId("signOverlayImage");
  let signatureDrawing = false;
  let signPreviewRequest = 0;
  let signStampRequest = 0;
  let signPreviewInfo = null;
  let signPlacement = null; // normalized against the visible PDF page: top-left origin
  let signStampAspect = 2.8;
  let signStampUrl = null;
  let signDrag = null;

  function clampSignature(value, low, high) {
    return Math.max(low, Math.min(value, high));
  }

  function clearSignature() {
    if (!signatureCanvas || !signatureContext) return;
    signatureContext.clearRect(0, 0, signatureCanvas.width, signatureCanvas.height);
  }

  function signaturePositionFromEvent(event) {
    const rect = signatureCanvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (signatureCanvas.width / rect.width),
      y: (event.clientY - rect.top) * (signatureCanvas.height / rect.height),
    };
  }

  function setupSignatureCanvas() {
    if (!signatureCanvas || !signatureContext) return;

    signatureCanvas.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      signatureDrawing = true;
      signatureCanvas.setPointerCapture(event.pointerId);
      const position = signaturePositionFromEvent(event);
      signatureContext.beginPath();
      signatureContext.moveTo(position.x, position.y);
    });

    signatureCanvas.addEventListener("pointermove", (event) => {
      if (!signatureDrawing) return;
      event.preventDefault();
      const position = signaturePositionFromEvent(event);
      signatureContext.lineWidth = 3;
      signatureContext.lineCap = "round";
      signatureContext.lineJoin = "round";
      signatureContext.strokeStyle = "#111827";
      signatureContext.lineTo(position.x, position.y);
      signatureContext.stroke();
    });

    const stop = (event) => {
      if (!signatureDrawing) return;
      signatureDrawing = false;
      if (signatureCanvas.hasPointerCapture(event.pointerId)) {
        signatureCanvas.releasePointerCapture(event.pointerId);
      }
      void refreshSignatureOverlay();
    };

    signatureCanvas.addEventListener("pointerup", stop);
    signatureCanvas.addEventListener("pointercancel", stop);
  }

  function trimmedDrawnSignature() {
    if (!signatureContext || !signatureCanvas) return null;
    const { width, height } = signatureCanvas;
    const pixels = signatureContext.getImageData(0, 0, width, height).data;
    let left = width, right = -1, top = height, bottom = -1;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (pixels[(y * width + x) * 4 + 3] > 12) {
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
    }
    if (right < left) return null;
    const margin = 6;
    left = Math.max(0, left - margin);
    top = Math.max(0, top - margin);
    right = Math.min(width - 1, right + margin);
    bottom = Math.min(height - 1, bottom + margin);
    const cropped = document.createElement("canvas");
    cropped.width = right - left + 1;
    cropped.height = bottom - top + 1;
    cropped.getContext("2d").drawImage(
      signatureCanvas, left, top, cropped.width, cropped.height,
      0, 0, cropped.width, cropped.height,
    );
    return cropped;
  }

  function signatureCanvasHasInk() {
    return Boolean(trimmedDrawnSignature());
  }

  function resetSignPreview() {
    signPreviewRequest += 1;
    signStampRequest += 1;
    signPreviewInfo = null;
    signPlacement = null;
    signDrag = null;
    byId("signPreviewWrap").hidden = true;
    signOverlay.hidden = true;
    byId("signPreviewReadout").textContent = "";
    if (signStampUrl) {
      URL.revokeObjectURL(signStampUrl);
      signStampUrl = null;
    }
    signOverlayImage.removeAttribute("src");
  }

  function signatureHeightForWidth(width) {
    const viewport = signPreviewInfo?.viewport;
    if (!viewport) return 0.1;
    return (width * viewport.width) / (signStampAspect * viewport.height);
  }

  function defaultSignaturePlacement() {
    const viewport = signPreviewInfo.viewport;
    let width = 0.32;
    let height = signatureHeightForWidth(width);
    if (height > 0.38) {
      height = 0.38;
      width = (height * signStampAspect * viewport.height) / viewport.width;
    }
    // Show the signature on the page straight away; its only placement mode is free drag.
    return {
      x: Math.max(0, (1 - width) / 2),
      y: Math.max(0, (1 - height) / 2),
      width,
      height,
    };
  }

  function updateSignOverlayGeometry() {
    if (!signPreviewInfo || !signPlacement || signOverlay.hidden) return;
    signOverlay.style.left = `${signPlacement.x * 100}%`;
    signOverlay.style.top = `${signPlacement.y * 100}%`;
    signOverlay.style.width = `${signPlacement.width * 100}%`;
    signOverlay.style.height = `${signPlacement.height * 100}%`;
    const readout = byId("signPreviewReadout");
    readout.textContent = `Signature: X ${(signPlacement.x * 100).toFixed(1)}%, Y ${(signPlacement.y * 100).toFixed(1)}%, width ${(signPlacement.width * 100).toFixed(1)}% of page.`;
  }

  function updateSignPreviewZoom() {
    if (!signPreviewInfo) return;
    const wrap = byId("signPreviewWrap");
    const zoom = byId("signPreviewZoom").value;
    const fitWidth = Math.min(signPreviewCanvas.width, Math.max(180, wrap.clientWidth - 26));
    const multiplier = zoom === "fit" ? 1 : Number(zoom);
    signPreviewStage.style.width = `${Math.round(fitWidth * multiplier)}px`;
  }

  async function refreshSignatureOverlay(resetPlacement = false) {
    const request = ++signStampRequest;
    if (!signPreviewInfo) return;
    // Do not permit signing with stale dimensions while a new image is loading.
    signOverlay.hidden = true;
    const method = byId("signMethod").value;
    let src = null;
    let aspect = null;
    let nextUrl = null;
    if (method === "draw") {
      const cropped = trimmedDrawnSignature();
      if (cropped) {
        src = cropped.toDataURL("image/png");
        aspect = cropped.width / cropped.height;
      }
    } else {
      const file = byId("signatureImageFile").files?.[0];
      if (file && isSupportedImage(file)) {
        // Keep the blob URL alive as long as it is displayed in the preview.
        nextUrl = URL.createObjectURL(file);
        const image = new Image();
        try {
          await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = () => reject(new Error("Unable to preview signature image."));
            image.src = nextUrl;
          });
          aspect = image.naturalWidth / image.naturalHeight;
          src = nextUrl;
        } catch (error) {
          URL.revokeObjectURL(nextUrl);
          if (request === signStampRequest) notify("signMessage", error.message, "error");
          return;
        }
      }
    }
    if (request !== signStampRequest) {
      if (nextUrl) URL.revokeObjectURL(nextUrl);
      return;
    }
    if (signStampUrl) URL.revokeObjectURL(signStampUrl);
    signStampUrl = nextUrl;
    if (!src || !Number.isFinite(aspect) || aspect <= 0) {
      signOverlay.hidden = true;
      byId("signPreviewReadout").textContent = "Draw a signature or select a signature image to place it.";
      return;
    }
    signOverlayImage.src = src;
    signStampAspect = aspect;
    if (resetPlacement || !signPlacement) {
      signPlacement = defaultSignaturePlacement();
    } else {
      // Keep the selected top-left corner; update height for changed image proportions.
      signPlacement.height = signatureHeightForWidth(signPlacement.width);
      if (signPlacement.height > 0.98) {
        signPlacement.height = 0.98;
        signPlacement.width = (signPlacement.height * signStampAspect * signPreviewInfo.viewport.height) / signPreviewInfo.viewport.width;
      }
      signPlacement.x = clampSignature(signPlacement.x, 0, Math.max(0, 1 - signPlacement.width));
      signPlacement.y = clampSignature(signPlacement.y, 0, Math.max(0, 1 - signPlacement.height));
    }
    signOverlay.hidden = false;
    updateSignOverlayGeometry();
  }

  async function previewSignaturePage() {
    const file = byId("signPdfFile").files?.[0];
    const pageNumber = Number(byId("signaturePage").value);
    const request = ++signPreviewRequest;
    signPreviewInfo = null;
    signPlacement = null;
    signOverlay.hidden = true;
    byId("signPreviewWrap").hidden = true;
    byId("signPreviewReadout").textContent = "";
    if (!file) return false;
    if (!validatePdfFile(file, "signMessage")) return false;
    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      notify("signMessage", "Please enter a valid page number.", "error");
      return false;
    }
    if (file.size > hardInputLimit) {
      notify("signMessage", "This PDF is too large to preview safely on this device.", "error");
      return false;
    }
    let pdf = null;
    try {
      setMessage("signMessage", "Rendering the selected PDF page...", "info");
      pdf = await loadPdfJs(file);
      if (request !== signPreviewRequest) return false;
      if (pageNumber > pdf.numPages) throw new Error("Page number is higher than the PDF page count.");
      byId("signaturePage").max = String(pdf.numPages);
      const page = await pdf.getPage(pageNumber);
      try {
        const viewport = page.getViewport({ scale: 1 });
        const { canvas } = await renderPdfPage(page, 1.5);
        try {
          if (request !== signPreviewRequest) return false;
          signPreviewCanvas.width = canvas.width;
          signPreviewCanvas.height = canvas.height;
          signPreviewCanvas.getContext("2d").drawImage(canvas, 0, 0);
          signPreviewInfo = { file, pageNumber, viewport };
          byId("signPreviewWrap").hidden = false;
          updateSignPreviewZoom();
          await refreshSignatureOverlay(true);
          if (request !== signPreviewRequest) return false;
          setMessage("signMessage", "Preview ready. Drag and resize the signature to place it exactly.", "info");
          return true;
        } finally {
          releaseCanvas(canvas);
        }
      } finally {
        try { page.cleanup(); } catch {}
      }
    } catch (error) {
      if (request === signPreviewRequest) {
        console.error(error);
        notify("signMessage", error instanceof Error ? error.message : "Unable to preview PDF page.", "error");
      }
      return false;
    } finally {
      if (pdf) { try { await pdf.destroy(); } catch {} }
    }
  }

  function updateSignatureMethod() {
    const upload = byId("signMethod").value === "upload";
    byId("drawSignatureArea").hidden = upload;
    byId("uploadSignatureArea").hidden = !upload;
    if (signPreviewInfo) void refreshSignatureOverlay(true);
  }

  function setupSignaturePlacement() {
    signOverlay.addEventListener("pointerdown", (event) => {
      if (!signPlacement || !signPreviewInfo) return;
      event.preventDefault();
      signDrag = {
        pointerId: event.pointerId,
        kind: event.target.closest(".sign-resize-handle") ? "resize" : "move",
        startX: event.clientX,
        startY: event.clientY,
        original: { ...signPlacement },
        stageWidth: signPreviewStage.getBoundingClientRect().width,
        stageHeight: signPreviewStage.getBoundingClientRect().height,
      };
      signOverlay.setPointerCapture(event.pointerId);
    });
    signOverlay.addEventListener("pointermove", (event) => {
      if (!signDrag || signDrag.pointerId !== event.pointerId) return;
      event.preventDefault();
      const dx = (event.clientX - signDrag.startX) / signDrag.stageWidth;
      const dy = (event.clientY - signDrag.startY) / signDrag.stageHeight;
      if (signDrag.kind === "move") {
        signPlacement.x = clampSignature(signDrag.original.x + dx, 0, 1 - signPlacement.width);
        signPlacement.y = clampSignature(signDrag.original.y + dy, 0, 1 - signPlacement.height);
      } else {
        // Preserve the source image aspect ratio when resizing via the corner handle.
        const widthFromY = (dy * signStampAspect * signPreviewInfo.viewport.height) / signPreviewInfo.viewport.width;
        const proposed = signDrag.original.width + (Math.abs(dx) > Math.abs(widthFromY) ? dx : widthFromY);
        const maxWidthForHeight = (1 - signPlacement.y) * signStampAspect * signPreviewInfo.viewport.height / signPreviewInfo.viewport.width;
        signPlacement.width = clampSignature(proposed, 0.025, Math.max(0.025, Math.min(1 - signPlacement.x, maxWidthForHeight)));
        signPlacement.height = signatureHeightForWidth(signPlacement.width);
      }
      updateSignOverlayGeometry();
    });
    const stop = (event) => {
      if (!signDrag || signDrag.pointerId !== event.pointerId) return;
      signDrag = null;
      if (signOverlay.hasPointerCapture(event.pointerId)) signOverlay.releasePointerCapture(event.pointerId);
    };
    signOverlay.addEventListener("pointerup", stop);
    signOverlay.addEventListener("pointercancel", stop);
    signOverlay.addEventListener("keydown", (event) => {
      if (!signPlacement || !event.key.startsWith("Arrow")) return;
      event.preventDefault();
      // Shift is the finer adjustment. Alt+arrows changes width.
      const step = event.shiftKey ? 0.001 : 0.005;
      if (event.altKey) {
        const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
        const proposed = signPlacement.width + direction * step;
        const maxWidthForHeight = (1 - signPlacement.y) * signStampAspect * signPreviewInfo.viewport.height / signPreviewInfo.viewport.width;
        signPlacement.width = clampSignature(proposed, 0.025, Math.max(0.025, Math.min(1 - signPlacement.x, maxWidthForHeight)));
        signPlacement.height = signatureHeightForWidth(signPlacement.width);
      } else if (event.key === "ArrowLeft") signPlacement.x = clampSignature(signPlacement.x - step, 0, 1 - signPlacement.width);
      else if (event.key === "ArrowRight") signPlacement.x = clampSignature(signPlacement.x + step, 0, 1 - signPlacement.width);
      else if (event.key === "ArrowUp") signPlacement.y = clampSignature(signPlacement.y - step, 0, 1 - signPlacement.height);
      else if (event.key === "ArrowDown") signPlacement.y = clampSignature(signPlacement.y + step, 0, 1 - signPlacement.height);
      updateSignOverlayGeometry();
    });
  }

  async function signPdf() {
    const key = "sign";
    const file = byId("signPdfFile").files?.[0];
    if (!validatePdfFile(file, "signMessage")) return;
    if (!confirmInputSize([file], "This PDF", "signMessage")) return;
    const pageNumber = Number(byId("signaturePage").value);
    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      notify("signMessage", "Please enter a valid page number.", "error");
      return;
    }
    if (byId("signMethod").value === "draw" && !signatureCanvasHasInk()) {
      notify("signMessage", "Please draw a signature first.", "error");
      return;
    }
    if (byId("signMethod").value === "upload" && !isSupportedImage(byId("signatureImageFile").files?.[0])) {
      notify("signMessage", "Please select a JPG or PNG signature image.", "error");
      return;
    }

    const version = startOperation(key);
    setBusy("signBtn", key, true);
    try {
      if (!signPreviewInfo || signPreviewInfo.file !== file || signPreviewInfo.pageNumber !== pageNumber) {
        if (!await previewSignaturePage()) throw new Error("Preview the PDF page before placing the signature.");
      }
      ensureActive(key, version);
      // Make sure a signature image is visible in the current preview.
      if (signOverlay.hidden || !signPlacement) {
        await refreshSignatureOverlay(true);
      }
      ensureActive(key, version);
      if (signOverlay.hidden || !signPlacement) throw new Error("Add a signature and place it on the preview first.");
      setMessage("signMessage", "Applying the signature to the selected page...", "info");
      const pdf = await (await loadToolLibrary("PDFLib")).PDFDocument.load(await file.arrayBuffer());
      ensureActive(key, version);
      if (pageNumber > pdf.getPageCount()) throw new Error("Page number is higher than the PDF page count.");

      let signatureImage;
      if (byId("signMethod").value === "draw") {
        const cropped = trimmedDrawnSignature();
        if (!cropped) throw new Error("Please draw a signature first.");
        const blob = await canvasToBlob(cropped, "image/png");
        signatureImage = await pdf.embedPng(await blob.arrayBuffer());
        releaseCanvas(cropped);
      } else {
        const imageFile = byId("signatureImageFile").files?.[0];
        if (!isSupportedImage(imageFile)) throw new Error("Please select a JPG or PNG signature image.");
        const bytes = await imageFile.arrayBuffer();
        signatureImage = imageFile.type === "image/png" ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
      }
      ensureActive(key, version);
      const viewport = signPreviewInfo.viewport;
      const placement = { ...signPlacement };
      // Convert visible-page coordinates into the PDF's original coordinate space.
      // Three transformed corners also account for CropBox and 90/180/270° page rotation.
      const left = placement.x * viewport.width;
      const top = placement.y * viewport.height;
      const right = (placement.x + placement.width) * viewport.width;
      const bottom = (placement.y + placement.height) * viewport.height;
      const [ax, ay] = viewport.convertToPdfPoint(left, top);      // upper-left
      const [bx, by] = viewport.convertToPdfPoint(right, top);     // upper-right
      const [cx, cy] = viewport.convertToPdfPoint(left, bottom);   // lower-left
      const drawWidth = Math.hypot(bx - ax, by - ay);
      const drawHeight = Math.hypot(ax - cx, ay - cy);
      const drawAngle = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
      if (![cx, cy, drawWidth, drawHeight, drawAngle].every(Number.isFinite) || drawWidth < 2 || drawHeight < 2) {
        throw new Error("The selected signature size or position is invalid.");
      }
      const page = pdf.getPages()[pageNumber - 1];
      page.drawImage(signatureImage, {
        x: cx, y: cy,
        width: drawWidth,
        height: drawHeight,
        rotate: window.PDFLib.degrees(drawAngle),
      });
      ensureActive(key, version);
      const bytes = await pdf.save();
      ensureActive(key, version);
      downloadBlob(new Blob([bytes], { type: "application/pdf" }), "signed-document.pdf");
      notify("signMessage", "Signature placed successfully. Check the downloaded PDF before using it.", "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("signMessage", error instanceof Error ? error.message : "Unable to sign PDF.", "error");
      }
    } finally {
      if (operationVersions[key] === version) setBusy("signBtn", key, false);
    }
  }

  async function extractPdfText() {
    const key = "ocr";
    const file = byId("ocrPdfFile").files?.[0];
    if (!validatePdfFile(file, "ocrMessage")) return;
    if (!confirmInputSize([file], "This PDF", "ocrMessage")) return;

    const version = startOperation(key);
    setBusy("ocrBtn", key, true);
    byId("downloadOcrBtn").disabled = true;
    byId("ocrOutput").value = "";

    let pdf = null;
    let worker = null;

    try {
      setMessage("ocrMessage", "Reading PDF...", "info");
      pdf = await loadPdfJs(file);
      ensureActive(key, version);
      const pages = selectedPageNumbers(byId("ocrPages").value, pdf.numPages);
      const mode = byId("ocrMode").value;

      if (mode === "ocr" && pages.length > 100) {
        throw new Error("OCR is limited to 100 pages per run for safe browser processing.");
      }
      if (mode === "ocr" && pages.length > 20 && !window.confirm(`OCR will process ${pages.length} pages and may take several minutes. Continue?`)) {
        throw new OperationCancelledError();
      }

      if (mode === "ocr") {
        setMessage("ocrMessage", "Loading OCR engine and language model...", "info");
        const Tesseract = await loadTesseract();
        ensureActive(key, version);
        worker = await Tesseract.createWorker(
          byId("ocrLanguage").value,
          Tesseract.OEM?.LSTM_ONLY ?? 1,
          {
            ...ocrWorkerOptions(byId("ocrLanguage").value),
            logger: (entry) => {
              if (operationVersions[key] === version && entry?.status === "recognizing text" && Number.isFinite(entry.progress)) {
                setMessage("ocrMessage", `Recognizing text: ${Math.round(entry.progress * 100)}%`, "info");
              }
            },
          },
        );
      }

      const output = [];
      for (let index = 0; index < pages.length; index += 1) {
        ensureActive(key, version);
        const pageNumber = pages[index];
        setMessage("ocrMessage", `${mode === "ocr" ? "Recognizing" : "Extracting"} page ${index + 1} of ${pages.length}...`, "info");
        const page = await pdf.getPage(pageNumber);
        let pageText = "";
        let canvas = null;

        try {
          if (mode === "ocr") {
            ({ canvas } = await renderPdfPage(page, 2, key, version));
            const cancelled = new Promise((_, reject) => {
              cancellations.set(key, () => reject(new OperationCancelledError()));
            });
            const result = await Promise.race([worker.recognize(canvas), cancelled]);
            ensureActive(key, version);
            cancellations.delete(key);
            pageText = String(result?.data?.text || "").trim();
          } else {
            pageText = await extractPageText(page);
          }
        } finally {
          try { page.cleanup(); } catch {}
          releaseCanvas(canvas);
        }

        output.push(`--- Page ${pageNumber} ---\n${pageText || "[No text detected]"}`);
      }

      ensureActive(key, version);
      byId("ocrOutput").value = output.join("\n\n");
      byId("downloadOcrBtn").disabled = false;
      notify("ocrMessage", `Text extracted from ${pages.length} page${pages.length === 1 ? "" : "s"}.`, "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("ocrMessage", error instanceof Error ? error.message : "Unable to extract PDF text.", "error");
      }
    } finally {
      if (worker) {
        try { await worker.terminate(); } catch {}
      }
      if (pdf) {
        try { await pdf.destroy(); } catch {}
      }
      if (operationVersions[key] === version) setBusy("ocrBtn", key, false);
    }
  }

  async function readPdfTextPages(file, key, version, label) {
    const pdf = await loadPdfJs(file);
    const pages = [];

    try {
      if (!confirmPageCount(pdf.numPages, label, 500, 150)) throw new OperationCancelledError();
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        ensureActive(key, version);
        setMessage("compareMessage", `${label}: reading page ${pageNumber} of ${pdf.numPages}...`, "info");
        const page = await pdf.getPage(pageNumber);
        try {
          pages.push(await extractPageText(page));
        } finally {
          try { page.cleanup(); } catch {}
        }
      }
      return pages;
    } finally {
      try { await pdf.destroy(); } catch {}
    }
  }

  function normalizedText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  async function comparePdfs() {
    const key = "compare";
    const first = byId("compareFirstFile").files?.[0];
    const second = byId("compareSecondFile").files?.[0];

    if (!validatePdfFile(first, "compareMessage") || !validatePdfFile(second, "compareMessage")) return;
    if (!confirmInputSize([first, second], "The selected PDFs", "compareMessage")) return;

    const version = startOperation(key);
    setBusy("compareBtn", key, true);
    byId("downloadCompareBtn").disabled = true;
    byId("compareOutput").value = "";

    try {
      const firstPages = await readPdfTextPages(first, key, version, "First PDF");
      const secondPages = await readPdfTextPages(second, key, version, "Second PDF");
      ensureActive(key, version);

      const report = [
        "XAVERT PDF COMPARISON REPORT",
        `First file: ${first.name}`,
        `Second file: ${second.name}`,
        `Page count: ${firstPages.length} vs ${secondPages.length}`,
        "",
      ];
      const totalPages = Math.max(firstPages.length, secondPages.length);
      let changedPages = 0;

      for (let index = 0; index < totalPages; index += 1) {
        const left = normalizedText(firstPages[index]);
        const right = normalizedText(secondPages[index]);
        const pageNumber = index + 1;

        if (left === right) {
          report.push(`Page ${pageNumber}: identical embedded text.`);
          continue;
        }

        changedPages += 1;
        report.push(`Page ${pageNumber}: different.`);
        if (!firstPages[index]) report.push("  First PDF has no corresponding page.");
        if (!secondPages[index]) report.push("  Second PDF has no corresponding page.");

        const leftLines = new Set(String(firstPages[index] || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean));
        const rightLines = new Set(String(secondPages[index] || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean));
        const removed = [...leftLines].filter((line) => !rightLines.has(line)).slice(0, 12);
        const added = [...rightLines].filter((line) => !leftLines.has(line)).slice(0, 12);
        removed.forEach((line) => report.push(`  - ${line}`));
        added.forEach((line) => report.push(`  + ${line}`));
        if (removed.length === 12 || added.length === 12) report.push("  … additional differences omitted from this summary.");
      }

      report.splice(4, 0, `Changed pages: ${changedPages} of ${totalPages}`);
      const text = report.join("\n");
      byId("compareOutput").value = text;
      byId("downloadCompareBtn").disabled = false;
      notify("compareMessage", changedPages ? `${changedPages} changed page${changedPages === 1 ? "" : "s"} detected.` : "No embedded-text differences detected.", "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("compareMessage", error instanceof Error ? error.message : "Unable to compare PDF files.", "error");
      }
    } finally {
      if (operationVersions[key] === version) setBusy("compareBtn", key, false);
    }
  }

  const redactCanvas = byId("redactCanvas");
  const redactContext = redactCanvas?.getContext("2d");
  let redactBaseCanvas = null;
  let redactAreas = [];
  let redactDraft = null;
  let redactPointerId = null;
  let redactPreviewPageNumber = 0;

  function redactPointFromEvent(event) {
    const rect = redactCanvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(redactCanvas.width, (event.clientX - rect.left) * (redactCanvas.width / rect.width))),
      y: Math.max(0, Math.min(redactCanvas.height, (event.clientY - rect.top) * (redactCanvas.height / rect.height))),
    };
  }

  function drawRedactPreview() {
    if (!redactContext || !redactBaseCanvas) return;
    redactContext.clearRect(0, 0, redactCanvas.width, redactCanvas.height);
    redactContext.drawImage(redactBaseCanvas, 0, 0);
    redactContext.fillStyle = "rgba(0, 0, 0, 0.82)";
    redactAreas.forEach((area) => redactContext.fillRect(area.x * redactCanvas.width, area.y * redactCanvas.height, area.width * redactCanvas.width, area.height * redactCanvas.height));

    if (redactDraft) {
      const x = Math.min(redactDraft.startX, redactDraft.endX);
      const y = Math.min(redactDraft.startY, redactDraft.endY);
      const width = Math.abs(redactDraft.endX - redactDraft.startX);
      const height = Math.abs(redactDraft.endY - redactDraft.startY);
      redactContext.fillStyle = "rgba(220, 38, 38, 0.55)";
      redactContext.fillRect(x, y, width, height);
      redactContext.strokeStyle = "#dc2626";
      redactContext.lineWidth = 2;
      redactContext.strokeRect(x, y, width, height);
    }
  }

  function clearRedactAreas() {
    redactAreas = [];
    redactDraft = null;
    drawRedactPreview();
    setMessage("redactMessage", redactBaseCanvas ? "Redaction areas cleared." : "", "info");
  }

  function resetRedactPreview() {
    redactBaseCanvas = null;
    redactAreas = [];
    redactDraft = null;
    redactPreviewPageNumber = 0;
    byId("redactPreviewWrap").hidden = true;
    if (redactCanvas) {
      redactCanvas.width = 1;
      redactCanvas.height = 1;
    }
  }

  async function previewRedactionPage() {
    const file = byId("redactFile").files?.[0];
    if (!validatePdfFile(file, "redactMessage")) return;
    const pageNumber = Number(byId("redactPage").value);
    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      notify("redactMessage", "Please enter a valid page number.", "error");
      return;
    }

    let pdf = null;
    try {
      setMessage("redactMessage", "Rendering preview...", "info");
      pdf = await loadPdfJs(file);
      if (pageNumber > pdf.numPages) throw new Error("Page number is higher than the PDF page count.");
      const page = await pdf.getPage(pageNumber);
      try {
        const rendered = await renderPdfPage(page, 1.5);
        redactBaseCanvas = rendered.canvas;
        redactCanvas.width = rendered.canvas.width;
        redactCanvas.height = rendered.canvas.height;
        redactAreas = [];
        redactPreviewPageNumber = pageNumber;
        byId("redactPreviewWrap").hidden = false;
        drawRedactPreview();
        setMessage("redactMessage", "Drag across the preview to mark redaction areas.", "info");
      } finally {
        try { page.cleanup(); } catch {}
      }
    } catch (error) {
      console.error(error);
      notify("redactMessage", error instanceof Error ? error.message : "Unable to preview this PDF page.", "error");
    } finally {
      if (pdf) {
        try { await pdf.destroy(); } catch {}
      }
    }
  }

  function setupRedactionCanvas() {
    if (!redactCanvas || !redactContext) return;

    redactCanvas.addEventListener("pointerdown", (event) => {
      if (!redactBaseCanvas) return;
      event.preventDefault();
      const point = redactPointFromEvent(event);
      redactPointerId = event.pointerId;
      redactCanvas.setPointerCapture(event.pointerId);
      redactDraft = { startX: point.x, startY: point.y, endX: point.x, endY: point.y };
      drawRedactPreview();
    });

    redactCanvas.addEventListener("pointermove", (event) => {
      if (!redactDraft || event.pointerId !== redactPointerId) return;
      event.preventDefault();
      const point = redactPointFromEvent(event);
      redactDraft.endX = point.x;
      redactDraft.endY = point.y;
      drawRedactPreview();
    });

    const finish = (event) => {
      if (!redactDraft || event.pointerId !== redactPointerId) return;
      const x = Math.min(redactDraft.startX, redactDraft.endX);
      const y = Math.min(redactDraft.startY, redactDraft.endY);
      const width = Math.abs(redactDraft.endX - redactDraft.startX);
      const height = Math.abs(redactDraft.endY - redactDraft.startY);
      if (width >= 5 && height >= 5) {
        redactAreas.push({ x: x / redactCanvas.width, y: y / redactCanvas.height, width: width / redactCanvas.width, height: height / redactCanvas.height });
      }
      redactDraft = null;
      redactPointerId = null;
      if (redactCanvas.hasPointerCapture(event.pointerId)) redactCanvas.releasePointerCapture(event.pointerId);
      drawRedactPreview();
      setMessage("redactMessage", `${redactAreas.length} redaction area${redactAreas.length === 1 ? "" : "s"} marked.`, "info");
    };

    redactCanvas.addEventListener("pointerup", finish);
    redactCanvas.addEventListener("pointercancel", finish);
  }

  async function redactPdf() {
    const key = "redact";
    const file = byId("redactFile").files?.[0];
    if (!validatePdfFile(file, "redactMessage")) return;
    if (!redactBaseCanvas || !redactAreas.length) {
      notify("redactMessage", "Preview a page and mark at least one redaction area.", "error");
      return;
    }

    const pageNumber = Number(byId("redactPage").value);
    if (pageNumber !== redactPreviewPageNumber) {
      notify("redactMessage", "The page number changed. Preview the page again before redacting.", "error");
      return;
    }
    if (!confirmInputSize([file], "This PDF", "redactMessage")) return;

    const version = startOperation(key);
    setBusy("redactBtn", key, true);
    let source = null;

    try {
      const jsPDF = await loadPdfEncoder();
      ensureActive(key, version);
      source = await loadPdfJs(file);
      ensureActive(key, version);
      if (!confirmPageCount(source.numPages, "This PDF")) throw new OperationCancelledError();

      let result = null;
      for (let currentPage = 1; currentPage <= source.numPages; currentPage += 1) {
        ensureActive(key, version);
        setMessage("redactMessage", `Rebuilding page ${currentPage} of ${source.numPages}...`, "info");
        const page = await source.getPage(currentPage);
        let canvas = null;

        try {
          const rendered = await renderPdfPage(page, 1.6, key, version);
          canvas = rendered.canvas;
          if (currentPage === pageNumber) {
            const context = canvas.getContext("2d", { alpha: false });
            context.fillStyle = "#000000";
            redactAreas.forEach((area) => context.fillRect(area.x * canvas.width, area.y * canvas.height, area.width * canvas.width, area.height * canvas.height));
          }

          const jpegBlob = await canvasToBlob(canvas, "image/jpeg", 0.94);
          releaseCanvas(canvas);
          canvas = null;
          ensureActive(key, version);
          const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
          const pageWidth = rendered.baseViewport.width;
          const pageHeight = rendered.baseViewport.height;
          const orientation = pageWidth > pageHeight ? "landscape" : "portrait";

          if (!result) result = new jsPDF({ orientation, unit: "pt", format: [pageWidth, pageHeight], compress: true });
          else result.addPage([pageWidth, pageHeight], orientation);
          result.addImage(jpegBytes, "JPEG", 0, 0, pageWidth, pageHeight, undefined, "FAST");
        } finally {
          try { page.cleanup(); } catch {}
          releaseCanvas(canvas);
        }
      }

      await source.destroy();
      source = null;
      if (!result) throw new Error("Unable to rebuild PDF.");
      ensureActive(key, version);
      downloadBlob(result.output("blob"), "redacted-document.pdf");
      notify("redactMessage", "Permanent redaction applied. The output was flattened for privacy.", "success");
    } catch (error) {
      if (operationVersions[key] === version && !(error instanceof OperationCancelledError)) {
        console.error(error);
        notify("redactMessage", error instanceof Error ? error.message : "Unable to redact PDF.", "error");
      }
    } finally {
      if (source) {
        try { await source.destroy(); } catch {}
      }
      if (operationVersions[key] === version) setBusy("redactBtn", key, false);
    }
  }

  async function cropPdf() {
    const margins = ["cropTop", "cropRight", "cropBottom", "cropLeft"].map((id) => Number(byId(id).value));
    if (margins.some((value) => !Number.isFinite(value) || value < 0)) {
      notify("cropMessage", "Crop margins must be valid non-negative numbers.", "error");
      return;
    }
    if (margins.every((value) => value === 0)) {
      notify("cropMessage", "Enter at least one crop margin greater than zero.", "error");
      return;
    }

    const [top, right, bottom, left] = margins;
    await runPdfLibEdit({
      key: "crop",
      file: byId("cropFile").files?.[0],
      messageId: "cropMessage",
      buttonId: "cropBtn",
      busyText: "Cropping PDF...",
      outputName: "cropped-document.pdf",
      successText: "PDF cropped successfully.",
      edit: async (pdf) => {
        const pageIndexes = selectedPageNumbers(byId("cropPages").value, pdf.getPageCount()).map((page) => page - 1);
        pageIndexes.forEach((index) => {
          const page = pdf.getPages()[index];
          const { width, height } = page.getSize();
          const croppedWidth = width - left - right;
          const croppedHeight = height - top - bottom;
          if (croppedWidth <= 20 || croppedHeight <= 20) throw new Error(`Crop margins are too large for page ${index + 1}.`);
          page.setCropBox(left, bottom, croppedWidth, croppedHeight);
        });
      },
    });
  }

  function clearMerge() { clearFileInput("mergeFiles"); setMessage("mergeMessage"); }
  function clearSplit() { clearFileInput("splitFile"); byId("splitMode").value = "all"; byId("splitPages").value = ""; setMessage("splitMessage"); }
  function clearImages() { clearFileInput("imageFiles"); setMessage("imageMessage"); }
  function clearPdfJpg() { clearFileInput("pdfJpgFile"); setMessage("pdfJpgMessage"); }
  function clearRotate() { clearFileInput("rotateFile"); byId("rotateAngle").value = "90"; setMessage("rotateMessage"); }
  function clearExtract() { clearFileInput("extractFile"); byId("extractPages").value = ""; setMessage("extractMessage"); }
  function clearDelete() { clearFileInput("deleteFile"); byId("deletePages").value = ""; setMessage("deleteMessage"); }
  function clearPng() { clearFileInput("pngFile"); setMessage("pngMessage"); }
  function clearWatermark() { clearFileInput("watermarkFile"); byId("watermarkText").value = ""; byId("watermarkSize").value = "40"; setMessage("watermarkMessage"); }
  function clearCompress() { clearFileInput("compressFile"); byId("compressLevel").value = "low"; setMessage("compressMessage"); }
  function clearReorder() { clearFileInput("reorderFile"); byId("reorderPages").value = ""; setMessage("reorderMessage"); }
  function clearNumbers() { clearFileInput("numbersFile"); byId("numbersPosition").value = "bottom-center"; byId("numbersStart").value = "1"; setMessage("numbersMessage"); }
  function clearSign() {
    clearFileInput("signPdfFile");
    clearFileInput("signatureImageFile");
    byId("signaturePage").value = "1";
    byId("signPreviewZoom").value = "fit";
    byId("signMethod").value = "draw";
    resetSignPreview();
    clearSignature();
    updateSignatureMethod();
    setMessage("signMessage");
  }

  function clearOcr() {
    clearFileInput("ocrPdfFile");
    byId("ocrMode").value = "text";
    byId("ocrLanguage").value = "eng";
    byId("ocrPages").value = "";
    byId("ocrOutput").value = "";
    byId("downloadOcrBtn").disabled = true;
    setMessage("ocrMessage");
  }

  function clearCompare() {
    clearFileInput("compareFirstFile");
    clearFileInput("compareSecondFile");
    byId("compareOutput").value = "";
    byId("downloadCompareBtn").disabled = true;
    setMessage("compareMessage");
  }

  function clearRedact() {
    clearFileInput("redactFile");
    byId("redactPage").value = "1";
    resetRedactPreview();
    setMessage("redactMessage");
  }

  function clearCrop() {
    clearFileInput("cropFile");
    byId("cropPages").value = "";
    ["cropTop", "cropRight", "cropBottom", "cropLeft"].forEach((id) => { byId(id).value = "0"; });
    setMessage("cropMessage");
  }

  toolSelector.addEventListener("change", switchTool);
  setupDropZones();
  setupSignatureCanvas();
  setupSignaturePlacement();
  setupRedactionCanvas();
  byId("signMethod").addEventListener("change", updateSignatureMethod);
  byId("clearSignatureBtn").addEventListener("click", () => { clearSignature(); void refreshSignatureOverlay(); });
  byId("signPdfFile").addEventListener("change", () => { resetSignPreview(); void previewSignaturePage(); });
  byId("signaturePage").addEventListener("change", () => { resetSignPreview(); void previewSignaturePage(); });
  byId("signatureImageFile").addEventListener("change", () => void refreshSignatureOverlay(true));
  byId("signPreviewZoom").addEventListener("change", updateSignPreviewZoom);
  window.addEventListener("resize", updateSignPreviewZoom);
  byId("previewRedactBtn").addEventListener("click", () => void previewRedactionPage());
  byId("clearRedactAreasBtn").addEventListener("click", clearRedactAreas);
  byId("redactFile").addEventListener("change", resetRedactPreview);
  byId("redactPage").addEventListener("change", resetRedactPreview);
  byId("downloadOcrBtn").addEventListener("click", () => downloadText(byId("ocrOutput").value, "pdf-text.txt"));
  byId("downloadCompareBtn").addEventListener("click", () => downloadText(byId("compareOutput").value, "pdf-comparison-report.txt"));

  [
    ["mergeBtn", mergePdf],
    ["splitBtn", splitPdf],
    ["imagesToPdfBtn", imagesToPdf],
    ["pdfToJpgBtn", () => pdfToImages("jpg")],
    ["rotateBtn", rotatePdf],
    ["extractBtn", extractPages],
    ["deleteBtn", deletePages],
    ["pdfToPngBtn", () => pdfToImages("png")],
    ["watermarkBtn", watermarkPdf],
    ["compressBtn", compressPdf],
    ["reorderBtn", reorderPages],
    ["numbersBtn", addPageNumbers],
    ["signBtn", signPdf],
    ["ocrBtn", extractPdfText],
    ["compareBtn", comparePdfs],
    ["redactBtn", redactPdf],
    ["cropBtn", cropPdf],
  ].forEach(([id, handler]) => {
    byId(id).addEventListener("click", () => void handler());
  });

  [
    ["clearMergeBtn", clearMerge],
    ["clearSplitBtn", clearSplit],
    ["clearImagesBtn", clearImages],
    ["clearPdfJpgBtn", clearPdfJpg],
    ["clearRotateBtn", clearRotate],
    ["clearExtractBtn", clearExtract],
    ["clearDeleteBtn", clearDelete],
    ["clearPngBtn", clearPng],
    ["clearWatermarkBtn", clearWatermark],
    ["clearCompressBtn", clearCompress],
    ["clearReorderBtn", clearReorder],
    ["clearNumbersBtn", clearNumbers],
    ["clearSignBtn", clearSign],
    ["clearOcrBtn", clearOcr],
    ["clearCompareBtn", clearCompare],
    ["clearRedactBtn", clearRedact],
    ["clearCropBtn", clearCrop],
  ].forEach(([id, handler]) => byId(id).addEventListener("click", handler));

  // Deep links open a specific PDF action without forcing the user to
  // search through the whole toolkit (for example: ?tool=sign).
  const requestedTool = new URLSearchParams(window.location.search).get("tool");
  if (requestedTool && Object.prototype.hasOwnProperty.call(panels, requestedTool)) {
    toolSelector.value = requestedTool;
  }

  updateSignatureMethod();
  switchTool();
  try {
    if (!window.PdfCompose) throw new Error("Missing PDF editor module.");
    window.PdfCompose.init(renderer, downloadBlob);
  } catch {
    document.getElementById("cpStatus").textContent =
      "The PDF editor could not start. Reload the page or try a current browser.";
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPdfToolkit, { once: true });
} else {
  initPdfToolkit();
}
