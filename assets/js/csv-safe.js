(function (root) {
  // A CSV has no cell types. Preserve signed decimal numbers, including exponents.
  function protect(value) {
    const text = String(value ?? "");
    if (/^[+-](?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(text)) return text;
    return /^[\s\p{Cf}\p{Cc}]*[=+@\-\uff1d\uff0b\uff0d\uff20]/u.test(text) ? "'" + text : text;
  }

  function serialize(XLSX, worksheet, options = {}) {
    // Keep formatted results, never let SheetJS fall back to emitting =formula.
    const copy = { ...worksheet };
    for (const address of Object.keys(copy)) {
      if (address.startsWith("!")) continue;
      const cell = copy[address];
      const text = cell.v == null ? "" : XLSX.utils.format_cell({ ...cell });
      copy[address] = { t: "s", v: protect(text) };
    }
    return XLSX.utils.sheet_to_csv(copy, { ...options, forceQuotes: true });
  }
  root.XavertCSV = { protect, serialize };
})(globalThis);
