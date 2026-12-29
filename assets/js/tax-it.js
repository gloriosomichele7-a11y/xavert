"use strict";
// Register only reviewed jurisdictions. Modules are stateless and never resolve identities.
const TaxModules = Object.freeze({
  IT: (() => {
    const months = "ABCDEHLMPRST",
      substitutions = "LMNPQRSTUV",
      slots = [14, 13, 12, 10, 9, 7, 6];
    const odd = [
      1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16,
      10, 22, 25, 24, 23,
    ];
    function control(body) {
      let sum = 0;
      for (let i = 0; i < 15; i++) {
        const n = body[i] >= "A" ? body.charCodeAt(i) - 65 : Number(body[i]);
        sum += i % 2 ? n : odd[n];
      }
      return String.fromCharCode(65 + (sum % 26));
    }
    function letters(value, given) {
      const s = value
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/[\s’'-]/g, "")
        .toUpperCase();
      if (!/^[A-Z]+$/.test(s))
        throw Error(
          "Enter your registered given names and surname in Latin script.",
        );
      const c = s.replace(/[AEIOU]/g, "");
      return given && c.length >= 4
        ? c[0] + c[2] + c[3]
        : (c + s.replace(/[^AEIOU]/g, "") + "XXX").slice(0, 3);
    }
    function dateOK(y, m, d) {
      return (
        y > 0 &&
        m >= 1 &&
        m <= 12 &&
        d >= 1 &&
        d <=
          [
            31,
            28 + Number(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)),
            31,
            30,
            31,
            30,
            31,
            31,
            30,
            31,
            30,
            31,
          ][m - 1]
      );
    }
    function calculate({ surname, name, birth, sex, place, mask = 0 }) {
      const [y, m, d] = birth.split("-").map(Number),
        now = new Date();
      if (
        !/^\d{4}-\d\d-\d\d$/.test(birth) ||
        !dateOK(y, m, d) ||
        y * 10000 + m * 100 + d >
          now.getFullYear() * 10000 +
            100 * (now.getMonth() + 1) +
            now.getDate() ||
        !["M", "F"].includes(sex)
      )
        throw Error("Check your birth date and registered sex.");
      place = place.trim().toUpperCase();
      if (
        !/^[A-Z]\d{3}$/.test(place) ||
        !Number.isInteger(mask) ||
        mask < 0 ||
        mask > 127
      )
        throw Error("Check the place code and variant.");
      const body = [
        ...(letters(surname, false) +
          letters(name, true) +
          birth.slice(2, 4) +
          months[m - 1] +
          String(d + (sex === "F" ? 40 : 0)).padStart(2, "0") +
          place),
      ];
      slots.forEach((i, k) => {
        if (mask & (1 << k)) body[i] = substitutions[body[i]];
      });
      const code = body.join("");
      return code + control(code);
    }
    function validate(value) {
      const cf = value.trim().toUpperCase();
      if (
        !/^[A-Z]{6}..[ABCDEHLMPRST]..[A-Z]...[A-Z]$/.test(cf) ||
        control(cf) !== cf[15]
      )
        return null;
      const chars = [...cf];
      let mask = 0;
      for (const [k, i] of slots.entries()) {
        if (/\d/.test(chars[i])) continue;
        const n = substitutions.indexOf(chars[i]);
        if (n < 0) return null;
        mask |= 1 << k;
        chars[i] = String(n);
      }
      const body = chars.join(""),
        day = Number(body.slice(9, 11));
      if (
        !dateOK(
          2000 + Number(body.slice(6, 8)),
          months.indexOf(body[8]) + 1,
          day > 40 ? day - 40 : day,
        )
      )
        return null;
      return { mask };
    }
    function vat(value) {
      const s = value.trim().replace(/^IT/i, "");
      if (!/^\d{11}$/.test(s) || /^0{11}$/.test(s)) return false;
      return (
        [...s].reduce(
          (sum, d, i) => sum + (i % 2 ? d * 2 - (d >= 5 ? 9 : 0) : Number(d)),
          0,
        ) %
          10 ===
        0
      );
    }
    return Object.freeze({ calculate, validate, vat, letters, control, dateOK, months, substitutions, slots: Object.freeze(slots) });
  })(),
});
if (typeof module !== "undefined") module.exports = TaxModules;
