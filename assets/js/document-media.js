const DocumentMedia = (() => {
  "use strict";
  async function loadPdfJs(file, pdfjsLib, pdfjsConfig) {
    let data = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({
      data,
      isEvalSupported: false,
      enableScripting: false,
      enableXfa: false,
      ...(pdfjsConfig.cMapUrl
        ? { cMapUrl: pdfjsConfig.cMapUrl, cMapPacked: true }
        : {}),
      ...(pdfjsConfig.iccUrl ? { iccUrl: pdfjsConfig.iccUrl } : {}),
      ...(pdfjsConfig.standardFontDataUrl
        ? { standardFontDataUrl: pdfjsConfig.standardFontDataUrl }
        : {}),
      ...(pdfjsConfig.wasmUrl ? { wasmUrl: pdfjsConfig.wasmUrl } : {}),
    });

    try {
      const pdf = await loadingTask.promise;
      data = null;
      return {
        get numPages() {
          return pdf.numPages;
        },
        getPage(pageNumber) {
          return pdf.getPage(pageNumber);
        },
        destroy() {
          return loadingTask.destroy();
        },
      };
    } catch (error) {
      try {
        await loadingTask.destroy();
      } catch {}
      throw error;
    }
  }

  function canvasToBlob(canvas, mimeType, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob || !blob.size) {
            reject(new Error("Unable to create output image."));
            return;
          }

          if (mimeType && blob.type !== mimeType) {
            reject(
              new Error(
                "The browser does not support the requested image export format.",
              ),
            );
            return;
          }

          if (!blob.type.startsWith("image/")) {
            reject(
              new Error(
                "The browser could not create the requested image format.",
              ),
            );
            return;
          }

          resolve(blob);
        },
        mimeType,
        quality,
      );
    });
  }

  return { loadPdfJs, canvasToBlob };
})();
