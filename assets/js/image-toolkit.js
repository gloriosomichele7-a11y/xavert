"use strict";

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.dataset.tool !== "image-toolkit") {
    return;
  }

  const toolSelector = document.getElementById("toolSelector");
  const downloadFormat = document.getElementById("downloadFormat");
  const dropZone = document.getElementById("dropZone");
  const imageFile = document.getElementById("imageFile");
  const fileInfo = document.getElementById("fileInfo");

  const resizeWidth = document.getElementById("resizeWidth");
  const resizeHeight = document.getElementById("resizeHeight");
  const cropWidth = document.getElementById("cropWidth");
  const cropHeight = document.getElementById("cropHeight");
  const compressQuality = document.getElementById("compressQuality");
  const outputFormat = document.getElementById("outputFormat");
  const rotateAngle = document.getElementById("rotateAngle");
  const flipDirection = document.getElementById("flipDirection");
  const watermarkText = document.getElementById("watermarkText");
  const watermarkSize = document.getElementById("watermarkSize");

  const processBtn = document.getElementById("processBtn");
  const clearBtn = document.getElementById("clearBtn");

  const resultBox = document.getElementById("resultBox");
  const preview = document.getElementById("preview");
  const imageStats = document.getElementById("imageStats");
  const downloadBtn = document.getElementById("downloadBtn");
  const copyImageBtn = document.getElementById("copyImageBtn");
  const message = document.getElementById("message");

  const optionSections = {
    redact: document.getElementById("redactOptions"),
    resize: document.getElementById("resizeOptions"),
    crop: document.getElementById("cropOptions"),
    compress: document.getElementById("compressOptions"),
    convert: document.getElementById("convertOptions"),
    rotate: document.getElementById("rotateOptions"),
    flip: document.getElementById("flipOptions"),
    watermark: document.getElementById("watermarkOptions"),
  };

  const requiredElements = {
    toolSelector,
    downloadFormat,
    dropZone,
    imageFile,
    fileInfo,
    resizeWidth,
    resizeHeight,
    cropWidth,
    cropHeight,
    compressQuality,
    outputFormat,
    rotateAngle,
    flipDirection,
    watermarkText,
    watermarkSize,
    processBtn,
    clearBtn,
    resultBox,
    preview,
    imageStats,
    downloadBtn,
    copyImageBtn,
    message,
    ...optionSections,
  };

  const missingElements = Object.entries(requiredElements)
    .filter(([, element]) => !element)
    .map(([name]) => name);

  if (missingElements.length) {
    console.error("Image tools initialization failed.", missingElements);
    return;
  }

  const OUTPUT_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
  const NATIVE_INPUT_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/avif",
    "image/gif",
    "image/bmp",
    "image/x-ms-bmp",
  ]);
  const HEIC_INPUT_TYPES = new Set([
    "image/heic",
    "image/heif",
    "image/heic-sequence",
    "image/heif-sequence",
  ]);
  const HEIC_EXTENSIONS = new Set(["heic", "heif"]);
  const NATIVE_EXTENSIONS = new Set([
    "png",
    "jpg",
    "jpeg",
    "webp",
    "avif",
    "gif",
    "bmp",
  ]);


  const MAX_IMAGE_FILE_SIZE = 25 * 1024 * 1024;
  const MAX_CANVAS_DIMENSION = 16384;
  // deviceMemory is a coarse hint, not a measurement of available memory.
  const memoryHint = Number(navigator.deviceMemory);
  const MAX_CANVAS_PIXELS = memoryHint <= 2 ? 24_000_000 : memoryHint <= 4 ? 48_000_000 : 100_000_000;

  let selectedFile = null;
  let selectedImage = null;
  let selectedWidth = 0;
  let selectedHeight = 0;
  let selectedInputFormat = "";
  let processedBlob = null;
  let processedFileName = "";
  let processedMimeType = "";
  let previewUrl = "";
  let generationToken = 0;

  function setInlineMessage(text, type) {
    setXavertInlineMessage(message, text, type);
  }

  function notify(text = "", type = "info", useToast = true) {
    setInlineMessage(text, type);

    if (text && useToast && typeof window.showMessage === "function") {
      window.showMessage(text, type);
    }
  }

  function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) {
      return "0 B";
    }

    const units = ["B", "KB", "MB", "GB"];
    const index = Math.min(
      Math.floor(Math.log(bytes) / Math.log(1024)),
      units.length - 1,
    );

    const value = bytes / 1024 ** index;
    const digits = index === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;

    return `${value.toFixed(digits)} ${units[index]}`;
  }

  function getExtension(mimeType) {
    if (mimeType === "image/png") {
      return "png";
    }

    if (mimeType === "image/webp") {
      return "webp";
    }

    return "jpg";
  }

  function getCleanName(fileName) {
    return (
      fileName
        .replace(/\.[^/.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "image"
    );
  }

  function getFileExtension(fileName) {
    const match = String(fileName || "")
      .toLowerCase()
      .match(/\.([a-z0-9]+)$/);

    return match ? match[1] : "";
  }

  function isHeicCandidate(file) {
    const type = String(file?.type || "").toLowerCase();
    const extension = getFileExtension(file?.name);

    return HEIC_INPUT_TYPES.has(type) || HEIC_EXTENSIONS.has(extension);
  }

  function getInputFormatLabel(file) {
    const extension = getFileExtension(file?.name);

    if (HEIC_EXTENSIONS.has(extension)) {
      return extension.toUpperCase();
    }

    if (extension === "jpg" || extension === "jpeg") return "JPEG";
    if (extension) return extension.toUpperCase();

    const type = String(file?.type || "").toLowerCase();

    if (type === "image/jpeg") return "JPEG";
    if (type.startsWith("image/")) {
      return type.slice(6).toUpperCase();
    }

    return "Image";
  }

  const marks = createRedactionEditor(() => {
    invalidateProcessing();
    processBtn.disabled = !selectedImage;
    processBtn.removeAttribute("aria-busy");
  });

  function releaseSelectedImage() {
    marks.reset();
    if (selectedImage && typeof selectedImage.close === "function") {
      try {
        selectedImage.close();
      } catch {
        // Some browser image sources expose close() defensively.
      }
    }

    selectedImage = null;
    selectedWidth = 0;
    selectedHeight = 0;
    selectedInputFormat = "";
  }

  async function decodeInputFile(file) {
    if (isHeicCandidate(file)) {
      throw new Error("HEIC/HEIF input is temporarily unavailable. Choose a JPEG or PNG file.");
    }

    const image = await loadImageFromBlob(file);

    return {
      image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      decoder: "Browser",
    };
  }

  function revokePreviewUrl() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = "";
    }
  }

  function resetResult() {
    processedBlob = null;
    processedFileName = "";
    processedMimeType = "";

    revokePreviewUrl();

    preview.replaceChildren();
    imageStats.textContent = "";
    resultBox.hidden = true;

    downloadBtn.disabled = true;
    copyImageBtn.disabled = true;
  }

  function invalidateProcessing() {
    generationToken += 1;
    resetResult();
    setInlineMessage("");
  }

  function updateToolOptions() {
    Object.values(optionSections).forEach((section) => {
      section.hidden = true;
    });

    const active = optionSections[toolSelector.value];

    if (active) {
      active.hidden = false;
      if (toolSelector.value === "redact" && selectedImage) marks.load(selectedImage, selectedWidth, selectedHeight);
    }
  }

  function validateFile(file) {
    if (!file) {
      return "Select one image first.";
    }

    const type = String(file.type || "").toLowerCase();
    const extension = getFileExtension(file.name);

    if (isHeicCandidate(file)) return "HEIC/HEIF input is temporarily unavailable. Choose a JPEG or PNG file.";
    const supported =
      NATIVE_INPUT_TYPES.has(type) ||
      NATIVE_EXTENSIONS.has(extension);

    if (!supported) {
      return "Supported inputs are PNG, JPEG, WebP, AVIF, GIF, BMP.";
    }

    if (file.size === 0) {
      return "The selected image is empty.";
    }

    if (file.size > MAX_IMAGE_FILE_SIZE) {
      return "This image exceeds the 25 MB upload limit. Reduce its file size before uploading.";
    }

    return "";
  }

  function loadImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const image = new Image();

      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };

      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Unable to decode image."));
      };

      image.src = url;
    });
  }

  function validateCanvasSize(width, height) {
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width < 1 ||
      height < 1
    ) {
      throw new Error("Invalid output dimensions.");
    }

    if (
      width > MAX_CANVAS_DIMENSION ||
      height > MAX_CANVAS_DIMENSION ||
      width * height > MAX_CANVAS_PIXELS
    ) {
      throw new Error(
        "The requested output is too large for safe browser processing.",
      );
    }
  }

  function createCanvas(width, height) {
    validateCanvasSize(width, height);

    const canvas = document.createElement("canvas");

    canvas.width = Math.round(width);
    canvas.height = Math.round(height);

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas is unavailable in this browser.");
    }

    return {
      canvas,
      context,
    };
  }

  // Only transient output canvases are passed here. Read dimensions before encoding.
  async function canvasToBlob(canvas, mimeType, quality) {
    try { return await DocumentMedia.canvasToBlob(canvas, mimeType, quality); }
    finally { canvas.width = canvas.height = 0; }
  }

  async function setSelectedFile(file) {
    generationToken += 1;
    processBtn.disabled = true;
    processBtn.removeAttribute("aria-busy");

    const error = validateFile(file);

    if (error) {
      selectedFile = null;
      releaseSelectedImage();
      imageFile.value = "";
      fileInfo.textContent = error;
      resetResult();
      notify(error, "error");
      return;
    }

    const token = generationToken;

    selectedFile = null;
    releaseSelectedImage();
    resetResult();

    const formatLabel = getInputFormatLabel(file);

    if (isHeicCandidate(file)) {
      fileInfo.textContent =
        `${file.name} • ${formatFileSize(file.size)} • ` +
        `${formatLabel} • HEIC/HEIF input is temporarily unavailable. Choose a JPEG or PNG file.`;
    } else {
      fileInfo.textContent =
        `${file.name} • ${formatFileSize(file.size)} • ${formatLabel} • Decoding…`;
    }

    try {
      const decoded = await decodeInputFile(file);

      if (token !== generationToken) {
        if (decoded.image && typeof decoded.image.close === "function") {
          decoded.image.close();
        }
        return;
      }

      try { validateCanvasSize(decoded.width, decoded.height); }
      catch (error) {
        decoded.image?.close?.();
        throw error;
      }

      selectedFile = file;
      selectedImage = decoded.image;
      selectedWidth = decoded.width;
      selectedHeight = decoded.height;
      selectedInputFormat = formatLabel;
      if (toolSelector.value === "redact") marks.load(selectedImage, selectedWidth, selectedHeight);
      processBtn.disabled = false;

      const frameNote =
        ["GIF", "HEIC", "HEIF", "PNG", "APNG", "WEBP", "AVIF"].includes(formatLabel)
          ? " • Still image only (one frame)"
          : "";

      fileInfo.textContent =
        `${file.name} • ${formatFileSize(file.size)} • ` +
        `${selectedWidth}×${selectedHeight} px • ${formatLabel} • ` +
        `${decoded.decoder}${frameNote}`;

      setInlineMessage("");
    } catch (loadError) {
      if (token !== generationToken) {
        return;
      }

      console.error("Image decode failed:", loadError);

      selectedFile = null;
      releaseSelectedImage();
      imageFile.value = "";
      fileInfo.textContent = error;
      resetResult();

      const messageText =
        loadError instanceof Error
          ? loadError.message
          : "Unable to read the selected image.";

      notify(messageText, "error");
    }
  }

  function getOriginalOutputType() {
    const type = String(selectedFile?.type || "").toLowerCase();
    const extension = getFileExtension(selectedFile?.name);

    if (type === "image/jpeg" || ["jpg", "jpeg"].includes(extension)) {
      return "image/jpeg";
    }

    if (type === "image/webp" || extension === "webp") {
      return "image/webp";
    }

    /*
     * PNG is the safest operation-default fallback for decoded formats that
     * may contain transparency (AVIF, GIF, HEIC/HEIF) or whose original
     * encoding is not an output format supported by this toolkit.
     */
    return "image/png";
  }

  function buildOutputName(prefix, mimeType) {
    const baseName = getCleanName(selectedFile?.name ?? "image");

    return `XAVERT-${prefix}-${baseName}.${getExtension(mimeType)}`;
  }

  function drawImageOnCanvas(image, width, height) {
    const { canvas, context } = createCanvas(width, height);

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return {
      canvas,
      context,
    };
  }

  async function processResize() {
    let width = Number(resizeWidth.value);
    let height = Number(resizeHeight.value);

    if (!width && !height) {
      throw new Error("Enter at least width or height.");
    }

    if (width && (!Number.isInteger(width) || width < 1)) {
      throw new Error("Width must be a positive whole number.");
    }

    if (height && (!Number.isInteger(height) || height < 1)) {
      throw new Error("Height must be a positive whole number.");
    }

    if (!width) {
      width = Math.round(
        (selectedWidth * height) / selectedHeight,
      );
    }

    if (!height) {
      height = Math.round(
        (selectedHeight * width) / selectedWidth,
      );
    }

    const { canvas } = drawImageOnCanvas(selectedImage, width, height);

    const mimeType = getOriginalOutputType();

    return {
      width: canvas.width,
      height: canvas.height,
      blob: await canvasToBlob(canvas, mimeType, 0.92),
      mimeType,
      fileName: buildOutputName("Resized", mimeType),
    };
  }

  async function processCrop() {
    const width = Number(cropWidth.value);
    const height = Number(cropHeight.value);

    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 1 ||
      height < 1
    ) {
      throw new Error("Enter valid crop width and height.");
    }

    if (
      width > selectedWidth ||
      height > selectedHeight
    ) {
      throw new Error("Crop dimensions cannot exceed the original image.");
    }

    const { canvas, context } = createCanvas(width, height);

    const startX = Math.floor((selectedWidth - width) / 2);

    const startY = Math.floor((selectedHeight - height) / 2);

    context.drawImage(
      selectedImage,
      startX,
      startY,
      width,
      height,
      0,
      0,
      width,
      height,
    );

    const mimeType = getOriginalOutputType();

    return {
      blob: await canvasToBlob(canvas, mimeType, 0.92),
      mimeType,
      fileName: buildOutputName("Cropped", mimeType),
      width,
      height,
    };
  }

  async function processCompress() {
    const qualityValue = Number(compressQuality.value);

    if (
      !Number.isInteger(qualityValue) ||
      qualityValue < 10 ||
      qualityValue > 100
    ) {
      throw new Error("Quality must be between 10 and 100.");
    }

    const { canvas, context } = createCanvas(
      selectedWidth,
      selectedHeight,
    );

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(selectedImage, 0, 0);

    const mimeType = "image/jpeg";

    return {
      width: canvas.width,
      height: canvas.height,
      blob: await canvasToBlob(canvas, mimeType, qualityValue / 100),
      mimeType,
      fileName: buildOutputName("Compressed", mimeType),
    };
  }

  async function processConvert() {
    const mimeType = outputFormat.value;

    if (!OUTPUT_TYPES.has(mimeType)) {
      throw new Error("Unsupported output format.");
    }

    const { canvas, context } = createCanvas(
      selectedWidth,
      selectedHeight,
    );

    if (mimeType === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    context.drawImage(selectedImage, 0, 0);

    return {
      width: canvas.width,
      height: canvas.height,
      blob: await canvasToBlob(canvas, mimeType, 0.92),
      mimeType,
      fileName: buildOutputName("Converted", mimeType),
    };
  }

  async function processRotate() {
    const angle = Number(rotateAngle.value);

    if (![90, 180, 270].includes(angle)) {
      throw new Error("Unsupported rotation angle.");
    }

    const swapped = angle === 90 || angle === 270;

    const width = swapped
      ? selectedHeight
      : selectedWidth;

    const height = swapped
      ? selectedWidth
      : selectedHeight;

    const { canvas, context } = createCanvas(width, height);

    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate((angle * Math.PI) / 180);
    context.drawImage(
      selectedImage,
      -selectedWidth / 2,
      -selectedHeight / 2,
    );

    const mimeType = getOriginalOutputType();

    return {
      blob: await canvasToBlob(canvas, mimeType, 0.92),
      mimeType,
      fileName: buildOutputName("Rotated", mimeType),
      width,
      height,
    };
  }

  async function processFlip() {
    const direction = flipDirection.value;

    if (!["horizontal", "vertical"].includes(direction)) {
      throw new Error("Unsupported flip direction.");
    }

    const { canvas, context } = createCanvas(
      selectedWidth,
      selectedHeight,
    );

    if (direction === "horizontal") {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    } else {
      context.translate(0, canvas.height);
      context.scale(1, -1);
    }

    context.drawImage(selectedImage, 0, 0);

    const mimeType = getOriginalOutputType();

    return {
      width: canvas.width,
      height: canvas.height,
      blob: await canvasToBlob(canvas, mimeType, 0.92),
      mimeType,
      fileName: buildOutputName("Flipped", mimeType),
    };
  }

  async function processWatermark() {
    const text = watermarkText.value.trim();
    const size = Number(watermarkSize.value);

    if (!text) {
      throw new Error("Enter watermark text.");
    }

    if (!Number.isFinite(size) || size < 10 || size > 120) {
      throw new Error("Watermark size must be between 10 and 120.");
    }

    const { canvas, context } = drawImageOnCanvas(
      selectedImage,
      selectedWidth,
      selectedHeight,
    );

    context.font = `${size}px Arial`;
    context.textBaseline = "bottom";
    context.fillStyle = "rgba(255,255,255,.72)";
    context.strokeStyle = "rgba(0,0,0,.45)";
    context.lineWidth = Math.max(1, size / 20);

    const metrics = context.measureText(text);
    const margin = Math.max(20, size * 0.75);

    const x = Math.max(margin, canvas.width - metrics.width - margin);

    const y = Math.max(margin + size, canvas.height - margin);

    context.strokeText(text, x, y);
    context.fillText(text, x, y);

    const mimeType = getOriginalOutputType();

    return {
      width: canvas.width,
      height: canvas.height,
      blob: await canvasToBlob(canvas, mimeType, 0.92),
      mimeType,
      fileName: buildOutputName("Watermarked", mimeType),
    };
  }

  async function processGrayscale() {
    const { canvas, context } = drawImageOnCanvas(
      selectedImage,
      selectedWidth,
      selectedHeight,
    );

    const token = generationToken;
    const rows = Math.max(1, Math.floor(524288 / canvas.width));
    for (let y = 0; y < canvas.height; y += rows) {
      if (y) await new Promise(resolve => setTimeout(resolve, 0));
      if (token !== generationToken) {
        canvas.width = 0;
        throw new Error("Processing cancelled.");
      }
      const strip = context.getImageData(0, y, canvas.width, Math.min(rows, canvas.height - y));
      const data = strip.data;
      for (let i = 0; i < data.length; i += 4) {
        const gray = Math.round(data[i] * 0.2126 + data[i+1] * 0.7152 + data[i+2] * 0.0722);
        data[i] = data[i+1] = data[i+2] = gray;
      }
      context.putImageData(strip, 0, y);
    }

    const mimeType = getOriginalOutputType();

    return {
      width: canvas.width,
      height: canvas.height,
      blob: await canvasToBlob(canvas, mimeType, 0.92),
      mimeType,
      fileName: buildOutputName("Grayscale", mimeType),
    };
  }

  async function processMetadata() {
    const { canvas } = drawImageOnCanvas(
      selectedImage,
      selectedWidth,
      selectedHeight,
    );

    const mimeType = getOriginalOutputType();

    return {
      width: canvas.width,
      height: canvas.height,
      blob: await canvasToBlob(canvas, mimeType, 0.92),
      mimeType,
      fileName: buildOutputName("Cleaned", mimeType),
    };
  }

  async function processPdf() {
    const start = generationToken;
    const jsPdfConstructor = (await loadToolLibrary("jspdf")).jsPDF;
    if (start !== generationToken) throw Error("Operation cancelled.");

    if (typeof jsPdfConstructor !== "function") {
      throw new Error("PDF support is unavailable.");
    }

    const { canvas, context } = createCanvas(
      selectedWidth,
      selectedHeight,
    );

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(selectedImage, 0, 0);

    const token = generationToken;
    const jpeg = await canvasToBlob(canvas, "image/jpeg", 0.95);
    const bytes = new Uint8Array(await jpeg.arrayBuffer());
    if (token !== generationToken) throw new Error("Conversion cancelled.");
    const landscape = selectedWidth > selectedHeight;

    const pdf = new jsPdfConstructor({
      orientation: landscape ? "landscape" : "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const scale = Math.min(
      pageWidth / selectedWidth,
      pageHeight / selectedHeight,
    );

    const width = selectedWidth * scale;
    const height = selectedHeight * scale;

    const x = (pageWidth - width) / 2;
    const y = (pageHeight - height) / 2;

    pdf.addImage(bytes, "JPEG", x, y, width, height);

    const blob = pdf.output("blob");

    return {
      blob,
      mimeType: "application/pdf",
      fileName: `XAVERT-Image-to-PDF-${getCleanName(selectedFile.name)}.pdf`,
      width: selectedWidth,
      height: selectedHeight,
      isPdf: true,
    };
  }

  async function processImage() {
    if (!selectedFile || !selectedImage) {
      notify("Select one image first.", "error");
      dropZone.focus();
      return;
    }

    const token = ++generationToken;

    processBtn.disabled = true;
    processBtn.setAttribute("aria-busy", "true");

    notify("Processing image...", "info", false);

    try {
      const processors = {
        resize: processResize,
        crop: processCrop,
        compress: processCompress,
        convert: processConvert,
        rotate: processRotate,
        flip: processFlip,
        watermark: processWatermark,
        grayscale: processGrayscale,
        metadata: processMetadata,
        redact: async () => {
          const canvas = marks.output();
          return {width: canvas.width, height: canvas.height, blob: await DocumentMedia.canvasToBlob(canvas, "image/png"),
            mimeType: "image/png", fileName: "edited.png"};
        },
        pdf: processPdf,
      };

      const processor = processors[toolSelector.value];

      if (!processor) {
        throw new Error("Unsupported image operation.");
      }

      const result = await processor();

      if (token !== generationToken) {
        return;
      }

      processedBlob = result.blob;
      processedMimeType = result.isPdf
        ? "application/pdf"
        : result.blob.type || result.mimeType;

      processedFileName = result.isPdf
        ? result.fileName
        : result.fileName.replace(
            /\.[^/.]+$/,
            `.${getExtension(processedMimeType)}`,
          );

      revokePreviewUrl();
      preview.replaceChildren();

      if (!result.isPdf) {
        previewUrl = URL.createObjectURL(processedBlob);

        const image = document.createElement("img");

        image.src = previewUrl;
        image.alt = "Processed image preview";

        preview.append(image);
      } else {
        const note = document.createElement("p");
        note.textContent = "PDF result ready for download.";
        preview.append(note);
      }

      const originalSize = formatFileSize(selectedFile.size);
      const outputSize = formatFileSize(processedBlob.size);

      let details =
        `${processedFileName} • ${result.width}×${result.height}px • ` +
        `Original: ${originalSize} • Output: ${outputSize}`;

      if (toolSelector.value === "compress" && selectedFile.size > 0) {
        const reduction = Math.round(
          (1 - processedBlob.size / selectedFile.size) * 100,
        );

        details += ` • Reduction: ${reduction}%`;
      }

      imageStats.textContent = details;

      reuseImage.hidden = result.isPdf;
      resultBox.hidden = false;
      downloadBtn.disabled = false;
      copyImageBtn.disabled =
        result.isPdf || !window.ClipboardItem || !navigator.clipboard?.write;

      setInlineMessage("Action completed successfully.", "success");

      if (typeof window.showActionSuccess === "function") {
        window.showActionSuccess();
      } else if (typeof window.showMessage === "function") {
        window.showMessage("Action completed successfully.", "success");
      }
    } catch (error) {
      if (token !== generationToken) {
        return;
      }

      console.error("Image processing failed:", error);

      resetResult();

      notify(
        error instanceof Error ? error.message : "Unable to process image.",
        "error",
      );
    } finally {
      if (token === generationToken) {
        processBtn.disabled = false;
        processBtn.removeAttribute("aria-busy");
      }
    }
  }

  async function convertProcessedBlob(mimeType) {
    if (!processedBlob) {
      throw new Error("Process an image first.");
    }

    if (mimeType === "original" || mimeType === processedMimeType) {
      return {
        blob: processedBlob,
        mimeType: processedMimeType,
        fileName: processedFileName,
      };
    }

    if (!OUTPUT_TYPES.has(mimeType)) {
      throw new Error("Unsupported download format.");
    }

    if (!processedMimeType.startsWith("image/")) {
      throw new Error(
        "PDF results cannot be converted to an image format here.",
      );
    }

    const image = await loadImageFromBlob(processedBlob);
    const { canvas, context } = createCanvas(
      image.naturalWidth,
      image.naturalHeight,
    );

    if (mimeType === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    context.drawImage(image, 0, 0);

    const blob = await canvasToBlob(canvas, mimeType, 0.92);
    const extension = getExtension(mimeType);

    const fileName =
      processedFileName.replace(/\.[^/.]+$/, "") + `.${extension}`;

    return {
      blob,
      mimeType,
      fileName,
    };
  }

  async function downloadProcessed() {
    if (!processedBlob) {
      notify("Process an image first.", "error");
      return;
    }

    try {
      const token = generationToken;
      const converted = await convertProcessedBlob(downloadFormat.value);
      if (token !== generationToken) return;

      if (typeof window.downloadFile !== "function") {
        throw new Error("Download utility is unavailable.");
      }

      window.downloadFile(
        converted.fileName,
        converted.blob,
        converted.mimeType,
      );
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Unable to download result.",
        "error",
      );
    }
  }

  async function copyProcessedImage() {
    if (!processedBlob || !processedMimeType.startsWith("image/")) {
      notify("Process an image first.", "error");
      return;
    }

    if (!window.ClipboardItem || !navigator.clipboard?.write) {
      notify("Copy image is not supported in this browser.", "error");
      return;
    }

    try {
      const token = generationToken;
      let clipboardBlob = processedBlob;

      if (processedMimeType !== "image/png") {
        const image = await loadImageFromBlob(processedBlob);
        const { canvas } = drawImageOnCanvas(
          image,
          image.naturalWidth,
          image.naturalHeight,
        );

        clipboardBlob = await canvasToBlob(canvas, "image/png");
      }

      if (token !== generationToken) return;
      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": clipboardBlob,
        }),
      ]);

      setInlineMessage("Image copied to clipboard.", "success");

      if (typeof window.showMessage === "function") {
        window.showMessage("Image copied to clipboard.", "success");
      }
    } catch (error) {
      console.error("Image clipboard copy failed:", error);

      notify("Copy image is not supported for this result.", "error");
    }
  }

  function clearTool() {
    generationToken += 1;
    processBtn.disabled = true;
    processBtn.removeAttribute("aria-busy");

    selectedFile = null;
    releaseSelectedImage();

    imageFile.value = "";
    fileInfo.textContent = "No image selected";

    toolSelector.value = "resize";
    downloadFormat.value = "original";

    resizeWidth.value = "";
    resizeHeight.value = "";
    cropWidth.value = "";
    cropHeight.value = "";
    compressQuality.value = "70";
    outputFormat.value = "image/jpeg";
    rotateAngle.value = "90";
    flipDirection.value = "horizontal";
    watermarkText.value = "";
    watermarkSize.value = "40";

    updateToolOptions();
    resetResult();
    setInlineMessage("");
    dropZone.focus();
  }

  const reuseImage = document.createElement("button");
  reuseImage.type = "button";
  reuseImage.className = "btn btn-secondary";
  reuseImage.textContent = "Use result as input";
  resultBox.append(reuseImage);
  reuseImage.onclick = () => {
    if (!processedBlob || !processedMimeType.startsWith("image/")) return;
    const next = new File([processedBlob], processedFileName, {type:processedMimeType});
    if (validateFile(next)) return setInlineMessage(validateFile(next), "error");
    const transfer = new DataTransfer();
    transfer.items.add(next);
    imageFile.files = transfer.files;
    imageFile.dispatchEvent(new Event("change", {bubbles:true}));
    imageFile.focus();
  };

  toolSelector.addEventListener("change", () => {
    updateToolOptions();
    invalidateProcessing();
    processBtn.disabled = !selectedImage;
    processBtn.removeAttribute("aria-busy");
  });

  downloadFormat.addEventListener("change", () => {
    setInlineMessage("");
  });

  [
    resizeWidth,
    resizeHeight,
    cropWidth,
    cropHeight,
    compressQuality,
    outputFormat,
    rotateAngle,
    flipDirection,
    watermarkText,
    watermarkSize,
  ].forEach((element) => {
    element.addEventListener("input", invalidateProcessing);
    element.addEventListener("change", invalidateProcessing);
  });

  dropZone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      imageFile.click();
    }
  });

  dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropZone.classList.add("dragover");
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragover");
  });

  dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropZone.classList.remove("dragover");

    const files = event.dataTransfer?.files;

    if (!files?.length) {
      return;
    }

    if (files.length !== 1) {
      notify("Drop exactly one image.", "error");
      return;
    }

    void setSelectedFile(files[0]);
  });

  imageFile.addEventListener("change", () => {
    void setSelectedFile(imageFile.files?.[0] ?? null);
  });

  processBtn.addEventListener("click", () => {
    void processImage();
  });

  clearBtn.addEventListener("click", clearTool);

  downloadBtn.addEventListener("click", () => {
    void downloadProcessed();
  });

  copyImageBtn.addEventListener("click", () => {
    void copyProcessedImage();
  });

  window.addEventListener(
    "pagehide",
    (event) => {
      if (event.persisted) return;
      generationToken += 1;
      releaseSelectedImage();
      revokePreviewUrl();
    },
  );

  // Search deep link: select only a mode that actually exists in this toolkit.
  const requestedTool = new URLSearchParams(window.location.search).get("tool");
  if (requestedTool && Array.from(toolSelector.options).some(option => option.value === requestedTool && !option.disabled)) {
    toolSelector.value = requestedTool;
  }

  updateToolOptions();
  resetResult();
});
