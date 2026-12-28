"use strict";

globalThis.XavertData = (() => {
  function fail(message) {
    throw Object.assign(new Error(message), { xavertConversionError: true });
  }

  // Compare decimal values without evaluating the exponent as a floating point number.
  function decimal(token) {
    const [, sign, whole, fraction = "", power = "0"] =
      /^(-?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(token);
    const digits = (whole + fraction).replace(/^0+/, "");
    if (!digits) return sign + "0";
    if (power.length > 1000) fail("The exponent is too long to compare safely.");
    let end = digits.length;
    while (digits[end - 1] === "0") end--;
    return sign + digits.slice(0, end) + "e" +
      (BigInt(power) + BigInt(digits.length - end - fraction.length));
  }

  function safeNumber(token) {
    const value = Number(token);
    return Number.isFinite(value) && (!Number.isInteger(value) || Number.isSafeInteger(value)) &&
      decimal(token) === decimal(JSON.stringify(value));
  }

  class ExactNumber {
    constructor(source) {
      this.source = source;
      this.key = decimal(source);
    }
  }

  function read(text, mode = "convert") {
    const stack = [];
    let unsafe = false;
    // Scan strings atomically. Only a string followed by a colon can be a key.
    const tokens = /"(?:\\[\s\S]|[^"\\])*"|[{}[\],:]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[^ \t\r\n]/g;
    try {
      for (const match of text.matchAll(tokens)) {
        const token = match[0];
        if (token === "{") stack.push(new Set());
        else if (token === "[") stack.push(null);
        else if (token === "}" || token === "]") stack.pop();
        else if (token[0] === '"') {
          if (mode === "convert" && /[\ud800-\udfff]/u.test(JSON.parse(token)))
            fail("Use complete Unicode characters before conversion.");
          let i = match.index + token.length;
          while (i < text.length && /[ \t\r\n]/.test(text[i])) i++;
          const keys = stack.at(-1);
          if (keys && text[i] === ":") {
            const key = JSON.parse(token);
            if (keys.has(key)) fail("Duplicate JSON key " + JSON.stringify(key).slice(0, 80) +
              " at position " + (match.index + 1) + ". Use a unique key.");
            keys.add(key);
          }
        } else if (mode !== "layout" && /^-?\d/.test(token) && !safeNumber(token)) unsafe = true;
      }
      const value = JSON.parse(text, mode === "compare" ? (_, item, context) => {
        if (typeof item !== "number") return item;
        if (!context?.source && unsafe) fail("This browser cannot compare these numbers exactly.");
        return new ExactNumber(context?.source ?? String(item));
      } : undefined);
      if (mode === "convert" && unsafe) fail("Conversion would change a number. Use a string to keep its exact value.");
      return { value, unsafe };
    } catch (error) {
      if (error.xavertConversionError) throw error;
      fail(error instanceof RangeError ? "The document is too deeply nested." : "Invalid JSON. Check the syntax.");
    }
  }

  function parse(text) {
    return read(text).value;
  }

  function layout(text, pretty) {
    const { value } = read(text, "layout");
    let depth = 0, last = "", length = 0;
    const output = text.replace(/"(?:\\[\s\S]|[^"\\])*"|[ \t\r\n]+|[{}[\],:]|[^" \t\r\n{}[\],:]+/g, token => {
      if (/^[ \t\r\n]/.test(token)) return "";
      if (!pretty) return token;
      const closing = token === "}" || token === "]";
      if (closing) depth--;
      const opening = last === "{" || last === "[";
      const newline = last === "," || (opening !== closing);
      const prefix = newline ? "\n" + "  ".repeat(depth) : last === ":" ? " " : "";
      length += prefix.length + token.length;
      if (length > 32000000) fail("Formatted JSON is too large. Try minifying it.");
      if (token === "{" || token === "[") depth++;
      last = token;
      return prefix + token;
    });
    return { value, output };
  }

  function records(rows) {
    if (rows.length < 2) fail("Add a header and at least one data row.");
    const headers = rows[0].map(value => String(value ?? ""));
    if (headers.some(key => !key.trim()) || new Set(headers).size !== headers.length)
      fail("Use a unique, non-empty name for each column.");
    return rows.slice(1).map(row => {
      if (row.length !== headers.length) fail("Each row must have the same number of columns as the header.");
      return Object.fromEntries(headers.map((key, index) => [key, row[index]]));
    });
  }

  function checkExcelRows(rows) {
    if (rows.length > 1048576 || rows.some(row => row.length > 16384 ||
        row.some(value => typeof value === "string" && value.length > 32767)))
      fail("The data exceeds the Excel row, column or cell size limit.");
  }

  function checkCells(sheet) {
    for (const [address, cell] of Object.entries(sheet)) {
      if (address.startsWith("!")) continue;
      if (cell.t === "e") fail("Fix spreadsheet cell errors before importing.");
      if (cell.t === "n" && cell.v != null && !safeNumber(String(cell.v)))
        fail("The workbook contains an unsafe number. Store large identifiers as text.");
      if (cell.t === "d" && !Number.isFinite(cell.v?.getTime?.())) fail("The workbook contains an invalid date.");
    }
  }

  function checkWorkbook(buffer, name) {
    const bytes = new Uint8Array(buffer);
    const zip = [80,75,3,4].every((v,i) => bytes[i] === v);
    const ole = [208,207,17,224,161,177,26,225].every((v,i) => bytes[i] === v);
    if (!(/\.xls$/i.test(name) ? ole : zip)) fail("The file does not match the selected workbook format.");
  }

  function decode(buffer) {
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
      if (!text.includes("\0")) return text;
    } catch {}
    fail("Use a valid UTF-8 text file.");
  }

  function xmlNodeToObject(node) {
    if (Array.from(node.childNodes).some(child => child.nodeType === 7))
      fail("XML processing instructions cannot be converted to JSON.");
    const object = Object.create(null);

    if (node.attributes?.length) {
      object["@attributes"] = Object.create(null);

      Array.from(node.attributes).forEach((attribute) => {
        object["@attributes"][attribute.name] = attribute.value;
      });
    }

    const comments = Array.from(node.childNodes)
      .filter((child) => child.nodeType === Node.COMMENT_NODE)
      .map((child) => child.nodeValue ?? "");

    if (comments.length) {
      object["@comments"] = comments;
    }

    const elementChildren = Array.from(node.children);

    const text = Array.from(node.childNodes)
      .filter(
        (child) =>
          child.nodeType === Node.TEXT_NODE ||
          child.nodeType === Node.CDATA_SECTION_NODE,
      )
      .map((child) => child.nodeValue ?? "")
      .join("");

    if (!elementChildren.length) {
      if (!Object.keys(object).length) {
        return text;
      }

      if (text) {
        object["#text"] = text;
      }

      return object;
    }

    if (text.trim() || (text && node.closest('[xml\\:space="preserve"]')))
      fail("Mixed XML content cannot be converted without changing its order.");
    const seen = new Set();
    let previous;
    for (const child of elementChildren) {
      if (seen.has(child.nodeName) && previous !== child.nodeName)
        fail("Group repeated XML elements together before conversion.");
      previous = child.nodeName;
      seen.add(previous);
    }

    elementChildren.forEach((child) => {
      const value = xmlNodeToObject(child);

      if (Object.prototype.hasOwnProperty.call(object, child.nodeName)) {
        if (!Array.isArray(object[child.nodeName])) {
          object[child.nodeName] = [object[child.nodeName]];
        }

        object[child.nodeName].push(value);
      } else {
        object[child.nodeName] = value;
      }
    });

    return object;
  }

  function escapeXmlText(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/\r/g, "&#13;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeXmlAttribute(value) {
    return escapeXmlText(value).replace(/\n/g, "&#10;").replace(/\t/g, "&#9;").replace(/"/g, "&quot;");
  }

  function objectToXml(name, value) {
    if (!name || !/^[\p{L}_][\p{L}\p{M}\p{N}_.:-]*$/u.test(name)) {
      throw new Error(`Invalid XML element name: ${name || "(empty)"}`);
    }

    if (Array.isArray(value)) {
      if (!value.length || value.some(Array.isArray)) fail("XML cannot represent empty or nested arrays.");
      return value.map((item) => objectToXml(name, item)).join("");
    }

    if (value === null || value === undefined) {
      return `<${name}/>`;
    }

    if (typeof value !== "object") {
      return `<${name}>${escapeXmlText(value)}</${name}>`;
    }

    let attributes = "";

    const attributeMap = value["@attributes"];

    if ("@attributes" in value && (!attributeMap || typeof attributeMap !== "object" || Array.isArray(attributeMap)))
      fail("XML attributes must be an object.");
    if ("#text" in value && typeof value["#text"] === "object") fail("Use a simple value for XML text.");
    if ("@comments" in value && (!Array.isArray(value["@comments"]) ||
        value["@comments"].some(item => typeof item !== "string" || /--|-$|\r/.test(item))))
      fail("Use an array of valid XML comments.");
    if (
      attributeMap &&
      typeof attributeMap === "object" &&
      !Array.isArray(attributeMap)
    ) {
      Object.entries(attributeMap).forEach(([attribute, attributeValue]) => {
        if (!/^[\p{L}_][\p{L}\p{M}\p{N}_.:-]*$/u.test(attribute)) {
          throw new Error(`Invalid XML attribute name: ${attribute}`);
        }

        if (typeof attributeValue === "object") fail("Use a simple value for each XML attribute.");
        attributes += ` ${attribute}="${escapeXmlAttribute(attributeValue)}"`;
      });
    }

    const childKeys = Object.keys(value).filter(
      (key) => key !== "@attributes" && key !== "@comments" && key !== "#text",
    );

    const comments = Array.isArray(value["@comments"])
      ? value["@comments"]
      : [];

    const text =
      value["#text"] === undefined ? "" : escapeXmlText(value["#text"]);

    if (!childKeys.length && !comments.length && !text) {
      return `<${name}${attributes}/>`;
    }

    let xml = `<${name}${attributes}>`;

    comments.forEach((comment) => {
      xml += `<!--${comment}-->`;
    });

    xml += text;

    childKeys.forEach((key) => {
      xml += objectToXml(key, value[key]);
    });

    xml += `</${name}>`;

    return xml;
  }

  function xmlLayout(doc, pretty) {
    // Change indentation only in element-only content outside xml:space="preserve".
    function visit(node, depth) {
      if (!node.children.length || node.getAttribute("xml:space") === "preserve") return;
      const children = Array.from(node.childNodes);
      if (children.some(child => child.nodeType === 4 ||
          (child.nodeType === 3 && !/^[ \t\r\n]*$/.test(child.data)))) return;
      for (const child of children) {
        if (child.nodeType === 3) {
          if (/[\r\n]/.test(child.data)) child.remove();
          continue;
        }
        if (child.nodeType === 1) visit(child, depth + 1);
        if (pretty) node.insertBefore(doc.createTextNode("\n" + "  ".repeat(depth + 1)), child);
      }
      if (pretty) node.append(doc.createTextNode("\n" + "  ".repeat(depth)));
    }
    visit(doc.documentElement, 0);
    return new XMLSerializer().serializeToString(doc);
  }

  function detectCsvSeparator(text) {
    const separators = [",", ";", "\t", "|"];
    const counts = new Map(separators.map((separator) => [separator, 0]));
    let insideQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
      const char = text[i];
      const next = text[i + 1];

      if (char === '"' && insideQuotes && next === '"') {
        i += 1;
        continue;
      }

      if (char === '"') {
        insideQuotes = !insideQuotes;
        continue;
      }

      if (!insideQuotes && (char === "\n" || char === "\r")) {
        break;
      }

      if (!insideQuotes && counts.has(char)) {
        counts.set(char, counts.get(char) + 1);
      }
    }

    let bestSeparator = ",";
    let bestCount = -1;

    counts.forEach((count, separator) => {
      if (count > bestCount) {
        bestCount = count;
        bestSeparator = separator;
      }
    });

    if (bestCount && [...counts.values()].filter(count => count === bestCount).length > 1)
      fail("The CSV separator is unclear. Quote fields that contain separators.");
    return bestSeparator;
  }

  function parseCsvText(text, separator) {
    const rows = [];
    let row = [];
    let cell = "";
    let insideQuotes = false;
    let justClosedQuote = false;

    for (let i = 0; i < text.length; i += 1) {
      const char = text[i];
      const next = text[i + 1];

      if (char === '"') {
        if (insideQuotes && next === '"') {
          cell += '"';
          i += 1;
        } else if (insideQuotes) {
          insideQuotes = false;
          justClosedQuote = true;
        } else if (cell === "" && !justClosedQuote) {
          insideQuotes = true;
        } else {
          fail("CSV contains a quote in an invalid position.");
        }
      } else if (char === separator && !insideQuotes) {
        row.push(cell);
        cell = "";
        justClosedQuote = false;
      } else if ((char === "\n" || char === "\r") && !insideQuotes) {
        if (char === "\r" && next === "\n") i += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
        justClosedQuote = false;
      } else {
        if (justClosedQuote) {
          fail("CSV contains extra text after a closing quote.");
        }
        cell += char;
      }
    }

    if (insideQuotes) {
      fail("CSV contains an unterminated quoted field.");
    }

    if (justClosedQuote || cell !== "" || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }

    if (!rows.length || !text.trim()) fail("The CSV file is empty.");
    return rows;
  }

  function csvRows(buffer) {
    const text = decode(buffer);
    return parseCsvText(text, detectCsvSeparator(text));
  }

  return { checkExcelRows, checkCells, csvRows, xmlLayout, xmlNodeToObject, objectToXml, read, parse, layout, ExactNumber, safeNumber, records, checkWorkbook, decode, fail };
})();
