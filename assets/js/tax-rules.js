"use strict";
const TaxRules = (() => {
  const it = TaxModules.IT,
    places = new Map();
  for (const [name, province, code, start, end] of anprData) {
    if (!places.has(code)) places.set(code, []);
    places.get(code).push({ name, province, start, end });
  }
  function locations(code, birth) {
    return (places.get(code) || []).filter(
      (p) =>
        !birth || p.province === "EE" || (birth >= p.start && birth <= p.end),
    );
  }
  function calculate(data) {
    const id = it.calculate(data);
    if (!locations(id.slice(11, 15), data.birth).length)
      throw Error("Check the place code and date against the archive.");
    return id;
  }
  const eu =
    "https://www.gov.uk/guidance/vat-eu-country-codes-vat-numbers-and-vat-in-other-languages";
  const vies = "https://ec.europa.eu/taxation_customs/vies/?lang=en";
  const agency = "https://telemanagrafici.agenziaentrate.gov.it/";
  const decree = (n) =>
    "https://def.finanze.it/DocTribFrontend/executePrintArticolo.do?articolo=Articolo+" +
    n +
    "&codiceOrdinamento=200000" +
    n +
    "00000000&id=%7B8D93A450-E5FE-47FC-A6F0-F938769051BF%7D";
  function format(name, label, pattern, method, url, links = {}) {
    return {
      name,
      label,
      pattern,
      method,
      sources: { "Format reference": url, ...links },
    };
  }
  function vat(name, pattern, method) {
    return format(
      name,
      "VAT",
      pattern,
      method + " Country prefix optional.",
      eu,
      { "Check with VIES": vies },
    );
  }
  const rules = {
    IT: {
      name: "Italy",
      label: "Individual · Codice fiscale",
      pattern:
        /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/,
      calculate,
      method:
        "Name letters, two-digit year, month letter, day with female offset 40 and Belfiore code. Alternating tables modulo 26 include omocodia substitutions. Century and identity cannot be inferred. Use registered Latin spellings. ANPR snapshots (municipalities 2023, foreign states 2019) may omit changes. Foreign dates are conventional.",
      sources: {
        ...Object.fromEntries(
          [3, 4, 5, 6, 7].map((n) => ["DM 23 Dec 1976 · Art. " + n, decree(n)]),
        ),
        "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
        "Interior Ministry · ANPR, adapted under CC BY 4.0":
          "https://github.com/italia/anpr/tree/649966b55cc1c4f808366198c96d1dce738e6358",
        "Agenzia delle Entrate": agency + "VerificaCF/Scegli.jsp",
      },
      fields: ["surname", "name", "birth", "sex", "place"],
      check(s, r) {
        const body = [...s.slice(0, 15)];
        for (const i of it.slots)
          if (/\D/.test(body[i]))
            body[i] = String(it.substitutions.indexOf(body[i]));
        const base = body.join(""),
          yy = base.slice(6, 8),
          m = it.months.indexOf(base[8]) + 1,
          d = +base.slice(9, 11),
          day = d > 40 ? d - 40 : d,
          code = base.slice(11);
        if (!it.dateOK(2000 + Number(yy), m, day)) r.errors.push("Birth date");
        if (it.control(s) !== s[15]) r.errors.push("Check letter");
        const matches = locations(code);
        if (!matches.length)
          r.note =
            "Place missing from archive. Check the code with the tax authority.";
        r.base = base;
        r.variant = base !== s.slice(0, 15);
        r.details = {
          Year: "••" + yy + " (century unknown)",
          Month: m,
          Day: day,
          Sex: d > 40 ? "F" : "M",
          Place:
            code +
            " " +
            [
              ...new Set(matches.map((p) => p.name + " (" + p.province + ")")),
            ].join(" / "),
          Omocodia: r.variant ? "Substitutions present" : "None",
          "Check letter": s[15],
        };
      },
      compare(s, r, a) {
        for (const [field, start] of [
          ["surname", 0],
          ["name", 3],
        ])
          if (
            a[field] &&
            it.letters(a[field], start === 3) !== s.slice(start, start + 3)
          )
            r.diff.push(field);
        if (a.place && a.place.toUpperCase() !== r.base.slice(11))
          r.diff.push("place");
        if (
          a.birth &&
          validBirth(a.birth) &&
          !locations(r.base.slice(11), a.birth).length
        )
          r.note = "Place and date not confirmed by the ANPR snapshot.";
        if (
          a.birth &&
          (!validBirth(a.birth) ||
            a.birth.slice(2, 4) !== r.base.slice(6, 8) ||
            +a.birth.slice(5, 7) !== r.details.Month ||
            +a.birth.slice(8) !== r.details.Day)
        )
          r.diff.push("birth date");
        if (a.sex && a.sex.toUpperCase() !== r.details.Sex) r.diff.push("sex");
      },
    },
    IVA: {
      name: "Italy",
      country: "IT",
      label: "VAT · Partita IVA",
      pattern: /^(IT)?\d{11}$/,
      method:
        "11 digits, optional IT prefix. Double even positions, sum digits and check modulo 10. All zeros excluded.",
      sources: {
        "DM 23 Dec 1976 · Art. 9": decree(9),
        "Agenzia delle Entrate": agency + "VerificaPIVA/Scegli.jsp",
      },
      check(s, r) {
        if (!it.vat(s)) r.errors.push("VAT check digit or zero number");
      },
    },
    ES: {
      name: "Spain",
      label: "Individual · DNI / NIE",
      pattern: /^([XYZ]|\d)\d{7}[A-Z]$/,
      method:
        "Eight digits or X/Y/Z and seven digits. Map X/Y/Z to 0/1/2 and use the remainder modulo 23 to check the letter. Other NIF types excluded.",
      sources: {
        "Ministerio del Interior":
          "https://www.interior.gob.es/opencms/es/servicios-al-ciudadano/tramites-y-gestiones/dni/calculo-del-digito-de-control-del-nif-nie/",
      },
      check(s, r) {
        if (
          "TRWAGMYFPDXBNJZSQVHLCKE"[
            +s.slice(0, -1).replace(/[XYZ]/, (c) => "XYZ".indexOf(c)) % 23
          ] !== s.at(-1)
        )
          r.errors.push("Check letter");
      },
    },
    PL: {
      name: "Poland",
      label: "Individual · PESEL",
      pattern: /^\d{11}$/,
      method:
        "Eleven digits. Month offsets encode centuries 1800–2299. Digit ten encodes sex. Weights 1379137913, complement modulo 10. PESEL alone does not establish tax status.",
      sources: {
        "Ministry of Finance · PESEL or NIP":
          "https://podatki.gov.pl/podatki-osobiste/pit/platnik",
        "Gov.pl": "https://www.gov.pl/web/gov/czym-jest-numer-pesel",
      },
      fields: ["birth", "sex"],
      check(s, r) {
        const mm = +s.slice(2, 4),
          m = mm % 20,
          y =
            [1900, 2000, 2100, 2200, 1800][Math.floor(mm / 20)] +
            Number(s.slice(0, 2));
        if (!it.dateOK(y, m, +s.slice(4, 6))) r.errors.push("Birth date");
        if ([...s].reduce((a, c, i) => a + c * "13791379131"[i], 0) % 10)
          r.errors.push("Check digit");
        r.details = {
          Birth: y + "-" + String(m).padStart(2, "0") + "-" + s.slice(4, 6),
          Sex: s[9] % 2 ? "M" : "F",
          "Check digit": s[10],
        };
      },
      compare(s, r, a) {
        if (a.birth && (!validBirth(a.birth) || a.birth !== r.details.Birth))
          r.diff.push("birth date");
        if (a.sex && a.sex.toUpperCase() !== r.details.Sex) r.diff.push("sex");
      },
    },
    BR: {
      name: "Brazil",
      label: "Individual · CPF",
      pattern: /^\d{11}$/,
      method:
        "Nine digits plus two successive modulo 11 checks with descending weights to 2.",
      sources: {
        "Receita Federal":
          "https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/manuais/sped/manuais-e-financeira/versao-2.x/manual-e-financeira-anexo-ii-versao-2-0-leiautes-gerais.pdf#page=34",
      },
      check(s, r) {
        if (/^(.)\1+$/.test(s)) r.errors.push("Repeated digit");
        for (const n of [9, 10])
          if (
            (([...s.slice(0, n)].reduce((a, c, i) => a + c * (n + 1 - i), 0) *
              10) %
              11) %
              10 !==
            +s[n]
          )
            r.errors.push("Check digit " + (n - 8));
      },
    },
    FR: vat(
      "France",
      /^(FR)?[A-HJ-NP-Z0-9]{2}\d{9}$/,
      "Two alphanumeric characters (except I and O) and nine digits.",
    ),
    DE: vat("Germany", /^(DE)?\d{9}$/, "Nine digits."),
    PT: vat("Portugal", /^(PT)?\d{9}$/, "Nine digits."),
    NL: vat(
      "Netherlands",
      /^(NL)?\d{9}B\d{2}$/,
      "Nine digits, B and two digits.",
    ),
    GB: format(
      "United Kingdom",
      "Individual or organisation · UTR",
      /^\d{10}$/,
      "Ten digits.",
      "https://www.gov.uk/find-utr-number",
    ),
    US: format(
      "United States",
      "Employer · EIN",
      /^\d{9}$/,
      "Nine digits (XX-XXXXXXX).",
      "https://www.irs.gov/pub/irs-pdf/fw9.pdf",
    ),
    IN: format(
      "India",
      "Individual or entity · PAN",
      /^[A-Z]{3}[ABCFGHLJPT][A-Z](?!0000)\d{4}[A-Z]$/,
      "Five letters including holder type, 0001–9999 and a final letter.",
      "https://www.incometaxindia.gov.in/documents/d/guest/1-permanent-account-number-pan-pdf",
    ),
    CH: format(
      "Switzerland",
      "VAT · IVA / TVA / MWST",
      /^CHE\d{9}(IVA|TVA|MWST)$/,
      "CHE, nine digits and IVA, TVA or MWST.",
      "https://www.estv.admin.ch/it/numero-identificazione-delle-imprese-idi",
    ),
  };
  function validBirth(b) {
    return (
      /^\d{4}-\d\d-\d\d$/.test(b) &&
      it.dateOK(...b.split("-").map(Number)) &&
      new Date(b) <= new Date()
    );
  }
  function validate(key, value, a = {}) {
    const rule = Object.hasOwn(rules, key) && rules[key],
      s = value
        .trim()
        .toUpperCase()
        .replace(/[\s./-]/g, "");
    const r = {
      id: s,
      errors: [],
      diff: [],
      compatibility: "Not checked",
      note: "",
    };
    if (!rule || !rule.pattern.test(s))
      r.errors.push(rule ? "Structure" : "Unsupported country or type");
    else rule.check?.(s, r);
    r.status = r.errors.length
      ? "Failed"
      : rule.check
        ? "Formal pass"
        : "Format only";
    if (!r.errors.length && rule.fields?.some((k) => a[k])) {
      try {
        rule.compare(s, r, a);
      } catch {
        r.diff.push("name spelling");
      }
      r.compatibility = r.diff.length
        ? "Mismatch · " + r.diff.join(", ")
        : r.note
          ? "Partial · archive check unavailable"
          : "Consistent with supplied fields";
    }
    return r;
  }
  for (const [key, rule] of Object.entries(rules)) {
    rule.version = key === "PL" ? "1.1" : "1.0";
    rule.reviewed = "2026-12-29";
    rule.country ??= key;
    rule.operations = [
      ...(rule.calculate ? ["calculate"] : []),
      "validate",
      ...(rule.fields ? ["decode"] : []),
      "batch",
    ];
  }
  // Search terms only. Keep the interface in English for browser translation.
  const fold = value => value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").trim();
  const names = new Map();
  for (const [k, rule] of Object.entries(rules)) {
    if (rule.country !== k) continue;
    const terms = [rule.name];
    for (const locale of ["it","fr","es","pt","de","pl","nl","hi","ar","zh","ja","ru","en"]) {
      try { terms.push(new Intl.DisplayNames(locale, {type:"region"}).of(k)); }
      catch { /* Older engines still support the English name and ISO code. */ }
    }
    names.set(k, terms.map(fold));
  }
  function countriesFor(value, partial = false) {
    const q = fold(value);
    const code = ({uk:"GB",usa:"US"})[q] || q.toUpperCase();
    if (names.has(code)) return [code];
    return [...names.keys()].filter(k => names.get(k).some(n => partial ? n.includes(q) : n === q));
  }
  return { rules, validate, countriesFor };
})();
