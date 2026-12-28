"use strict";

function initXmlJsonConverter() {
  const inputData = document.getElementById("inputData");
  const outputData = document.getElementById("outputData");

  const xmlToJsonBtn = document.getElementById("xmlToJsonBtn");
  const jsonToXmlBtn = document.getElementById("jsonToXmlBtn");
  const sampleBtn = document.getElementById("sampleBtn");
  const formatBtn = document.getElementById("formatBtn");
  const minifyBtn = document.getElementById("minifyBtn");
  const copyBtn = document.getElementById("copyBtn");
  const downloadBtn = document.getElementById("downloadBtn");
  const clearBtn = document.getElementById("clearBtn");

  const inputChars = document.getElementById("inputChars");
  const outputChars = document.getElementById("outputChars");
  const lineCount = document.getElementById("lineCount");
  const statusText = document.getElementById("statusText");
  const message = document.getElementById("message");

  const required = [
    inputData,
    outputData,
    xmlToJsonBtn,
    jsonToXmlBtn,
    sampleBtn,
    formatBtn,
    minifyBtn,
    copyBtn,
    downloadBtn,
    clearBtn,
    inputChars,
    outputChars,
    lineCount,
    statusText,
    message,
  ];

  if (required.some((element) => !element)) {
    console.error("XML ↔ JSON Converter: HTML and JS do not match.");
    return;
  }

  let outputType = "";

  function setInlineMessage(text, type) {
    setXavertInlineMessage(message, text, type);
  }

  function notify(text, type) {
    notifyXavertMessage(setInlineMessage, text, type);
  }

  function clearPersistentMessage() {
    if (typeof window.clearMessage === "function") {
      window.clearMessage();
    } else {
      setInlineMessage("");
    }
  }

  function announceActionSuccess() {
    setInlineMessage("Action completed successfully.", "success");

    if (typeof window.showActionSuccess === "function") {
      window.showActionSuccess();
    } else if (typeof window.showMessage === "function") {
      window.showMessage("Action completed successfully.", "success");
    }
  }

  function updateStats() {
    inputChars.textContent = String(Array.from(inputData.value).length);

    outputChars.textContent = String(Array.from(outputData.value).length);

    lineCount.textContent = String(
      outputData.value ? outputData.value.split(/\r?\n/).length : 0,
    );
  }

  function parseXml(xml) {
    const parser = new DOMParser();
    const documentNode = parser.parseFromString(xml, "application/xml");

    const parserError = documentNode.querySelector("parsererror");

    if (parserError) {
      throw new Error("Invalid XML.");
    }

    return documentNode;
  }

  function resetOutput() {
    outputData.value = "";
    outputType = "";
    statusText.textContent = "Ready";

    copyBtn.disabled = true;
    downloadBtn.disabled = true;

    updateStats();
  }

  function xmlToJson({ announce = true } = {}) {
    const input = inputData.value;

    if (!input) {
      resetOutput();
      notify("Please enter XML.", "error");
      inputData.focus();
      return false;
    }

    try {
      const documentNode = parseXml(input);
      const root = documentNode.documentElement;

      const result = {
        [root.nodeName]: XavertData.xmlNodeToObject(root),
      };

      outputData.value = JSON.stringify(result, null, 2);
      outputType = "json";
      statusText.textContent = "XML → JSON";

      copyBtn.disabled = false;
      downloadBtn.disabled = false;

      updateStats();

      if (announce) {
        announceActionSuccess();
      }

      return true;
    } catch (error) {
      resetOutput();
      statusText.textContent = "Error";
      notify(error.xavertConversionError ? error.message : "Invalid XML.", "error");
      return false;
    }
  }

  function jsonToXml() {
    const input = inputData.value;

    if (!input) {
      resetOutput();
      notify("Please enter JSON.", "error");
      inputData.focus();
      return;
    }

    try {
      const json = XavertData.parse(input);
      const keys = Object.keys(json ?? {});

      if (
        !json ||
        typeof json !== "object" ||
        Array.isArray(json) ||
        keys.length !== 1
      ) {
        throw new Error("JSON must contain exactly one root property.");
      }

      // A document must contain one root element, not an array of siblings.
      if (Array.isArray(json[keys[0]])) {
        throw new Error("The XML root must be a single element, not an array.");
      }

      const xml = XavertData.objectToXml(keys[0], json[keys[0]]);
      parseXml(xml); // Validate the generated document, including namespaces.
      outputData.value = xml;
      outputType = "xml";
      statusText.textContent = "JSON → XML";

      copyBtn.disabled = false;
      downloadBtn.disabled = false;

      updateStats();
      announceActionSuccess();

      return true;
    } catch (error) {
      resetOutput();
      statusText.textContent = "Error";

      notify(error instanceof Error ? error.message : "Invalid JSON.", "error");
      return false;
    }
  }

  function formatOutput() {
    if (!outputData.value.trim()) {
      notify("Nothing to format.", "error");
      return;
    }

    try {
      if (outputType === "json") {
        outputData.value = XavertData.layout(outputData.value, true).output;
      } else if (outputType === "xml") {
        outputData.value = XavertData.xmlLayout(parseXml(outputData.value), true);
      } else {
        throw new Error();
      }

      updateStats();
      announceActionSuccess();
    } catch {
      resetOutput();
      notify("Unable to format output.", "error");
    }
  }

  function minifyOutput() {
    if (!outputData.value.trim()) {
      notify("Nothing to minify.", "error");
      return;
    }

    try {
      if (outputType === "json") {
        outputData.value = XavertData.layout(outputData.value, false).output;
      } else if (outputType === "xml") {
        outputData.value = XavertData.xmlLayout(parseXml(outputData.value), false);
      } else {
        throw new Error();
      }

      updateStats();
      announceActionSuccess();
    } catch {
      resetOutput();
      notify("Unable to minify output.", "error");
    }
  }

  async function copyOutput() {
    if (!outputData.value) {
      notify("Nothing to copy.", "error");
      return;
    }

    if (typeof window.xavertCopyText !== "function") {
      notify("Copy utility is unavailable.", "error");
      return;
    }

    await window.xavertCopyText(outputData.value);
  }

  function downloadOutput() {
    if (!outputData.value) {
      notify("Nothing to download.", "error");
      return;
    }

    if (typeof window.downloadFile !== "function") {
      notify("Download utility is unavailable.", "error");
      return;
    }

    if (outputType === "json") {
      window.downloadFile(
        "xavert-data.json",
        outputData.value,
        "application/json;charset=utf-8",
      );
      return;
    }

    if (outputType === "xml") {
      window.downloadFile(
        "xavert-data.xml",
        outputData.value,
        "application/xml;charset=utf-8",
      );
      return;
    }

    notify("Unknown output format.", "error");
  }

  function invalidateOutput() {
    if (outputData.value) {
      resetOutput();
    } else {
      updateStats();
    }

    clearPersistentMessage();
  }

  function loadSample() {
    inputData.value = [
      "<catalog>",
      '  <book id="1">',
      "    <title>XAVERT Guide</title>",
      "    <author>Example Author</author>",
      "  </book>",
      '  <book id="2">',
      "    <title>Browser Tools</title>",
      "    <author>Example Author</author>",
      "  </book>",
      "</catalog>",
    ].join("\n");

    resetOutput();
    clearPersistentMessage();

    const converted = xmlToJson({ announce: false });

    if (!converted) {
      return;
    }

    setInlineMessage("Sample loaded successfully.", "success");

    if (typeof window.showSampleSuccess === "function") {
      window.showSampleSuccess();
    } else if (typeof window.showMessage === "function") {
      window.showMessage("Sample loaded successfully.", "success");
    }

    inputData.focus();
  }

  function clearTool() {
    inputData.value = "";
    resetOutput();
    clearPersistentMessage();
    inputData.focus();
  }

  inputData.addEventListener("input", invalidateOutput);

  xmlToJsonBtn.addEventListener("click", () => {
    xmlToJson();
  });

  jsonToXmlBtn.addEventListener("click", jsonToXml);

  sampleBtn.addEventListener("click", loadSample);

  formatBtn.addEventListener("click", formatOutput);

  minifyBtn.addEventListener("click", minifyOutput);

  copyBtn.addEventListener("click", () => {
    void copyOutput();
  });

  downloadBtn.addEventListener("click", downloadOutput);

  clearBtn.addEventListener("click", clearTool);

  resetOutput();
}

initXmlJsonConverter();
