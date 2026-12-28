const AppFiles = (() => {
  "use strict";
  function formatBytes(bytes, maxUnit = 3) {
    if (!Number.isFinite(bytes) || bytes < 1) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const power = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), maxUnit);
    const value = bytes / 1024 ** power;
    return value.toFixed(value >= 10 || !power ? 0 : 1) + " " + units[power];
  }

  function downloadBlob(blob, filename) {
    if (!(blob instanceof Blob) || !filename) throw new TypeError("Invalid download.");
    const url = URL.createObjectURL(blob);
    let link;
    try {
      link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.hidden = true;
      document.body.append(link);
      link.click();
    } finally {
      link?.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  function progress(wrap, label, bar, value) {
    function showProgress(text, percent) {
      wrap.hidden = false;
      label.textContent = text;
      if (Number.isFinite(percent)) {
        const safe = Math.max(0, Math.min(100, percent));
        bar.value = safe;
        if (value) value.textContent = Math.round(safe) + "%";
      } else {
        bar.removeAttribute("value");
        if (value) value.textContent = "\u2026";
      }
    }
    function hideProgress() {
      wrap.hidden = true;
      bar.removeAttribute("value");
      if (value) value.textContent = "0%";
    }
    return {showProgress, hideProgress};
  }
  return Object.freeze({formatBytes, downloadBlob, progress});
})();
