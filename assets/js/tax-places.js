"use strict";
function createPlaceIndex(data) {
  const key = s => s.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  const rows = data.map(([name, province, code, start, end, alias]) => ({
    name, province, code, start, end, keys: [key(name), key(alias)]
  }));
  return {
    provinces: [...new Set(rows.map(r => r.province))].sort(),
    search(text, province, date) {
      const q = key(text);
      if (!q) return [];
      return rows.filter(r => (!province || province === r.province) &&
        r.keys.some(k => k.startsWith(q))).map(r => ({
          ...r, exact: r.keys.includes(q),
          valid: Boolean(date && date >= r.start && date <= r.end && r.code !== "ND")
        })).sort((a,b) => b.exact - a.exact || b.valid - a.valid ||
          a.name.localeCompare(b.name, "it") || b.start.localeCompare(a.start));
    }
  };
}
if (typeof module !== "undefined") module.exports = createPlaceIndex;
