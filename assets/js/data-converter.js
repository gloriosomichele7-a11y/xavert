"use strict";

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.dataset.tool !== "data-converter") {
    return;
  }

  const elements = {
    toolSelector: document.getElementById("toolSelector"),
    workflowContent: document.getElementById("workflowContent"),
    workflowTitle: document.getElementById("workflowTitle"),
    workflowDescription: document.getElementById("workflowDescription"),
  };

  const requiredElements = Object.values(elements);

  if (requiredElements.some((element) => !element)) {
    console.error("Data Converter missing required elements.", elements);
    return;
  }

  let revision = 0;
  const state = {
    activeMode: "csvxlsx",
    xlsxWorkbooks: new Map(),
    xlsxLoadTokens: new Map(),
  };

  const modeConfigs = {
    csvxlsx: {
      title: "CSV to XLSX",
      description: "Convert a CSV file into an Excel XLSX spreadsheet.",
      body: `
                <div class="workflow-body">
                    <div
    class="drop-zone"
    data-input="csvXlsxFile"
    role="button"
    tabindex="0"
>
    <strong>Choose or Drop a CSV File</strong>

    <span>
        Click anywhere here or drag and drop a CSV file
    </span>
</div>
                    <input type="file" id="csvXlsxFile" accept=".csv,text/csv" hidden aria-label="Choose CSV file">
                    <div id="csvXlsxCount" class="file-count">No file selected</div>
                    <div class="button-group">
                        <button type="button" data-action="primary">Convert to XLSX</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <div id="csvXlsxMessage" class="message"></div>
                </div>`,
    },
    xlsxcsv: {
      title: "XLSX to CSV",
      description:
        "Convert one Excel worksheet to CSV or export every worksheet as separate CSV files in a ZIP archive.",
      body: `
                <div class="workflow-body">
                    <div
    class="drop-zone"
    data-input="xlsxCsvFile"
    role="button"
    tabindex="0"
>
    <strong>Choose or Drop an XLSX File</strong>

    <span>
        Click anywhere here or drag and drop an Excel file
    </span>
</div>
                    <input type="file" id="xlsxCsvFile" accept=".xlsx,.xls" hidden aria-label="Choose XLSX file">
                    <div id="xlsxCsvCount" class="file-count">No file selected</div>
                    <div id="xlsxCsvOptions" class="xlsx-sheet-panel" hidden>
                      <div class="xlsx-sheet-toolbar">
                        <div class="form-group">
                          <label for="xlsxCsvSheet">Worksheet</label>
                          <select id="xlsxCsvSheet" aria-describedby="xlsxCsvSheetInfo"></select>
                        </div>
                        <div id="xlsxCsvSheetInfo" class="xlsx-sheet-info" aria-live="polite"></div>
                      </div>
                      <div class="xlsx-preview-block">
                        <div class="xlsx-preview-heading">
                          <strong>Preview</strong>
                          <span id="xlsxCsvPreviewLabel"></span>
                        </div>
                        <div class="xlsx-preview-scroll">
                          <table id="xlsxCsvPreviewTable" class="xlsx-preview-table" aria-label="Selected worksheet preview"></table>
                        </div>
                      </div>
                    </div>
                    <div class="button-group">
                        <button type="button" data-action="primary">Convert to CSV</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <div id="xlsxCsvMessage" class="message"></div>
                </div>`,
    },
    xlsxjson: {
      title: "XLSX to JSON",
      description:
        "Convert one Excel worksheet to JSON or export every worksheet as separate JSON files in a ZIP archive.",
      body: `
                <div class="workflow-body">
                    <div
    class="drop-zone"
    data-input="xlsxJsonFile"
    role="button"
    tabindex="0"
>
    <strong>Choose or Drop an XLSX File</strong>

    <span>
        Click anywhere here or drag and drop an Excel file
    </span>
</div>
                    <input type="file" id="xlsxJsonFile" accept=".xlsx,.xls" hidden aria-label="Choose XLSX file">
                    <div id="xlsxJsonCount" class="file-count">No file selected</div>
                    <div id="xlsxJsonOptions" class="xlsx-sheet-panel" hidden>
                      <div class="xlsx-sheet-toolbar">
                        <div class="form-group">
                          <label for="xlsxJsonSheet">Worksheet</label>
                          <select id="xlsxJsonSheet" aria-describedby="xlsxJsonSheetInfo"></select>
                        </div>
                        <div id="xlsxJsonSheetInfo" class="xlsx-sheet-info" aria-live="polite"></div>
                      </div>
                      <div class="xlsx-preview-block">
                        <div class="xlsx-preview-heading">
                          <strong>Preview</strong>
                          <span id="xlsxJsonPreviewLabel"></span>
                        </div>
                        <div class="xlsx-preview-scroll">
                          <table id="xlsxJsonPreviewTable" class="xlsx-preview-table" aria-label="Selected worksheet preview"></table>
                        </div>
                      </div>
                    </div>
                    <div class="button-group">
                        <button type="button" data-action="primary">Convert to JSON</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <div id="xlsxJsonMessage" class="message"></div>
                </div>`,
    },
    jsonxlsx: {
      title: "JSON to XLSX",
      description: "Convert JSON data into an Excel XLSX spreadsheet.",
      body: `
                <div class="workflow-body">
                    <label for="jsonXlsxInput">JSON Input</label>
                    <textarea id="jsonXlsxInput" placeholder="Paste JSON data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Convert to XLSX</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <div id="jsonXlsxMessage" class="message"></div>
                </div>`,
    },
    jsoncsv: {
      title: "JSON to CSV",
      description: "Convert JSON data into a CSV file.",
      body: `
                <div class="workflow-body">
                    <label for="jsonCsvInput">JSON Input</label>
                    <textarea id="jsonCsvInput" placeholder="Paste JSON data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Convert to CSV</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <div id="jsonCsvMessage" class="message"></div>
                </div>`,
    },
    csvjson: {
      title: "CSV to JSON",
      description: "Convert a CSV file into a JSON file.",
      body: `
                <div class="workflow-body">
                    <div
    class="drop-zone"
    data-input="csvJsonFile"
    role="button"
    tabindex="0"
>
    <strong>Choose or Drop a CSV File</strong>

    <span>
        Click anywhere here or drag and drop a CSV file
    </span>
</div>
                    <input type="file" id="csvJsonFile" accept=".csv,text/csv" hidden aria-label="Choose CSV file">
                    <div id="csvJsonCount" class="file-count">No file selected</div>
                    <div class="button-group">
                        <button type="button" data-action="primary">Convert to JSON</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <div id="csvJsonMessage" class="message"></div>
                </div>`,
    },
    xmljson: {
      title: "XML to JSON",
      description: "Convert XML data into JSON.",
      body: `
                <div class="workflow-body">
                    <label for="xmlJsonInput">XML Input</label>
                    <textarea id="xmlJsonInput" placeholder="Paste XML data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Convert to JSON</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <label for="xmlJsonOutput">JSON Output</label>
                    <textarea id="xmlJsonOutput" readonly></textarea>
                    <div class="button-group">
                        <button type="button" data-action="copy">Copy result</button>
                        <button type="button" data-action="download">Download</button>
                    </div>
                    <div id="xmlJsonMessage" class="message"></div>
                </div>`,
    },
    jsonxml: {
      title: "JSON to XML",
      description: "Convert JSON data into XML.",
      body: `
                <div class="workflow-body">
                    <label for="jsonXmlInput">JSON Input</label>
                    <textarea id="jsonXmlInput" placeholder="Paste JSON data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Convert to XML</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <label for="jsonXmlOutput">XML Output</label>
                    <textarea id="jsonXmlOutput" readonly></textarea>
                    <div class="button-group">
                        <button type="button" data-action="copy">Copy result</button>
                        <button type="button" data-action="download">Download</button>
                    </div>
                    <div id="jsonXmlMessage" class="message"></div>
                </div>`,
    },
    jsonformat: {
      title: "JSON Formatter",
      description: "Format and beautify JSON data.",
      body: `
                <div class="workflow-body">
                    <label for="jsonFormatInput">JSON Input</label>
                    <div class="workflow-sample-link"><button type="button" id="loadJsonExampleLink" class="btn btn-secondary" data-sample-loader>Load Sample JSON</button></div>
                    <textarea id="jsonFormatInput" placeholder="Paste JSON data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Format JSON</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <label for="jsonFormatOutput">Formatted JSON</label>
                    <textarea id="jsonFormatOutput" readonly></textarea>
                    <div class="button-group">
                        <button type="button" data-action="copy">Copy result</button>
                        <button type="button" data-action="download">Download</button>
                    </div>
                    <div id="jsonFormatMessage" class="message"></div>
                </div>`,
    },
    jsonminify: {
      title: "JSON Minifier",
      description:
        "Minify JSON data by removing unnecessary spaces and line breaks.",
      body: `
                <div class="workflow-body">
                    <label for="jsonMinifyInput">JSON Input</label>
                    <textarea id="jsonMinifyInput" placeholder="Paste JSON data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Minify JSON</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <label for="jsonMinifyOutput">Minified JSON</label>
                    <textarea id="jsonMinifyOutput" readonly></textarea>
                    <div class="button-group">
                        <button type="button" data-action="copy">Copy result</button>
                        <button type="button" data-action="download">Download</button>
                    </div>
                    <div id="jsonMinifyMessage" class="message"></div>
                </div>`,
    },
    jsonvalidate: {
      title: "JSON Validator",
      description: "Validate JSON syntax.",
      body: `
                <div class="workflow-body">
                    <label for="jsonValidateInput">JSON Input</label>
                    <textarea id="jsonValidateInput" placeholder="Paste JSON data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Validate JSON</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <div id="jsonValidateMessage" class="message"></div>
                </div>`,
    },
    xmlformat: {
      title: "XML Formatter",
      description: "Format and beautify XML data.",
      body: `
                <div class="workflow-body">
                    <label for="xmlFormatInput">XML Input</label>
                    <div class="workflow-sample-link"><button type="button" id="loadXmlExampleLink" class="btn btn-secondary" data-sample-loader>Load Sample XML</button></div>
                    <textarea id="xmlFormatInput" placeholder="Paste XML data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Format XML</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <label for="xmlFormatOutput">Formatted XML</label>
                    <textarea id="xmlFormatOutput" readonly></textarea>
                    <div class="button-group">
                        <button type="button" data-action="copy">Copy result</button>
                        <button type="button" data-action="download">Download</button>
                    </div>
                    <div id="xmlFormatMessage" class="message"></div>
                </div>`,
    },
    xmlminify: {
      title: "XML Minifier",
      description:
        "Minify XML data by removing unnecessary spaces and line breaks.",
      body: `
                <div class="workflow-body">
                    <label for="xmlMinifyInput">XML Input</label>
                    <textarea id="xmlMinifyInput" placeholder="Paste XML data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Minify XML</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <label for="xmlMinifyOutput">Minified XML</label>
                    <textarea id="xmlMinifyOutput" readonly></textarea>
                    <div class="button-group">
                        <button type="button" data-action="copy">Copy result</button>
                        <button type="button" data-action="download">Download</button>
                    </div>
                    <div id="xmlMinifyMessage" class="message"></div>
                </div>`,
    },
    xmlvalidate: {
      title: "XML Validator",
      description: "Validate XML syntax.",
      body: `
                <div class="workflow-body">
                    <label for="xmlValidateInput">XML Input</label>
                    <textarea id="xmlValidateInput" placeholder="Paste XML data here"></textarea>
                    <div class="button-group">
                        <button type="button" data-action="primary">Validate XML</button>
                        <button type="button" data-action="clear">Clear</button>
                    </div>
                    <div id="xmlValidateMessage" class="message"></div>
                </div>`,
    },
  };

  function setMessage(id, text, type = "info") {
    const element = document.getElementById(id);

    if (!element) {
      return;
    }

    const allowedTypes = ["success", "error", "info"];

    const safeType = allowedTypes.includes(type) ? type : "info";

    element.textContent = text;
    element.className = "message";

    if (text) {
      element.classList.add(`message-${safeType}`);
    }

    element.setAttribute("role", "status");
    element.setAttribute("aria-live", "polite");
    element.setAttribute("aria-atomic", "true");
  }

  function showPrimarySuccess(messageId) {
    setMessage(messageId, "Action completed successfully.", "success");

    if (typeof window.showActionSuccess === "function") {
      window.showActionSuccess();
    } else if (typeof window.showMessage === "function") {
      window.showMessage("Action completed successfully.", "success");
    }
  }

  function normalizeButtons() {
    elements.workflowContent.querySelectorAll("button").forEach((button) => {
      if (!button.classList.contains("btn")) {
        button.classList.add("btn");
      }

      const action = button.dataset.action || "";
      if (action === "clear" || action === "copy" || action === "download") {
        button.classList.add("btn-secondary");
      }

      if (action === "primary") {
        button.setAttribute("data-primary-action", "");
      }

      if (action === "clear") {
        button.setAttribute("data-clear-action", "");
      }
    });
  }

  function initializeMessageAreas() {
    elements.workflowContent.querySelectorAll(".message").forEach((message) => {
      message.setAttribute("role", "status");
      message.setAttribute("aria-live", "polite");
      message.setAttribute("aria-atomic", "true");
    });
  }

  const MAX_INPUT_FILE_SIZE = 10 * 1024 * 1024;

  function validateInputFile(file, extensions, messageId) {
    if (!file) {
      setMessage(messageId, "Please select a file.", "error");
      return false;
    }

    if (file.size === 0) {
      setMessage(messageId, "The selected file is empty.", "error");
      return false;
    }

    if (file.size > MAX_INPUT_FILE_SIZE) {
      setMessage(messageId, "The file must be smaller than 10 MB.", "error");
      return false;
    }

    const name = file.name.toLowerCase();
    if (!extensions.some((extension) => name.endsWith(extension))) {
      setMessage(
        messageId,
        "The selected file format is not supported.",
        "error",
      );
      return false;
    }

    return true;
  }

  function formatFileSize(bytes) {
    const megabytes = bytes / (1024 * 1024);

    if (megabytes >= 1) {
      return `${megabytes.toFixed(2)} MB`;
    }

    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  function updateFileCount(inputId) {
    const input = document.getElementById(inputId);
    const files = input?.files || [];

    const mapping = {
      csvXlsxFile: "csvXlsxCount",
      xlsxCsvFile: "xlsxCsvCount",
      xlsxJsonFile: "xlsxJsonCount",
      csvJsonFile: "csvJsonCount",
    };

    const countId = mapping[inputId];
    const countElement = countId ? document.getElementById(countId) : null;

    if (!countElement) {
      return;
    }

    if (!files.length) {
      countElement.textContent = "No file selected";
      return;
    }

    const file = files[0];

    countElement.textContent = `${file.name} • ${formatFileSize(file.size)}`;
  }

  function clearFields(inputId, outputId, messageId) {
    const input = inputId ? document.getElementById(inputId) : null;
    const output = outputId ? document.getElementById(outputId) : null;
    const message = messageId ? document.getElementById(messageId) : null;

    if (input) {
      input.value = "";
    }

    if (output) {
      output.value = "";
    }

    if (message) {
      message.textContent = "";
      message.className = "message";
    }
  }

  function clearFileTool(fileInputId, countId, messageId) {
    const fileInput = document.getElementById(fileInputId);
    const count = document.getElementById(countId);
    const message = document.getElementById(messageId);

    if (fileInput) {
      fileInput.value = "";
    }

    if (count) {
      count.textContent = "No file selected";
    }

    if (message) {
      message.textContent = "";
      message.className = "message";
    }

    resetXlsxState(fileInputId);
  }

  async function requireLibrary(name, messageId, current) {
    try {
      await loadToolLibrary(name);
      return current();
    } catch (error) {
      if (current()) setMessage(messageId, error.message, "error");
      return false;
    }
  }

  function getXlsxUiConfig(inputId) {
    const configs = {
      xlsxCsvFile: {
        optionsId: "xlsxCsvOptions",
        selectId: "xlsxCsvSheet",
        infoId: "xlsxCsvSheetInfo",
        previewLabelId: "xlsxCsvPreviewLabel",
        previewTableId: "xlsxCsvPreviewTable",
        messageId: "xlsxCsvMessage",
      },
      xlsxJsonFile: {
        optionsId: "xlsxJsonOptions",
        selectId: "xlsxJsonSheet",
        infoId: "xlsxJsonSheetInfo",
        previewLabelId: "xlsxJsonPreviewLabel",
        previewTableId: "xlsxJsonPreviewTable",
        messageId: "xlsxJsonMessage",
      },
    };

    return configs[inputId] || null;
  }

  function getSheetDimensions(worksheet) {
    if (!worksheet || !worksheet["!ref"]) {
      return { rows: 0, columns: 0 };
    }

    try {
      const range = XLSX.utils.decode_range(worksheet["!ref"]);
      return {
        rows: Math.max(0, range.e.r - range.s.r + 1),
        columns: Math.max(0, range.e.c - range.s.c + 1),
      };
    } catch (error) {
      console.warn("Unable to read worksheet dimensions.", error);
      return { rows: 0, columns: 0 };
    }
  }

  function formatCount(value, singular, plural = `${singular}s`) {
    return `${value} ${value === 1 ? singular : plural}`;
  }

  function clearXlsxPreview(inputId) {
    const config = getXlsxUiConfig(inputId);
    if (!config) {
      return;
    }

    const options = document.getElementById(config.optionsId);
    const select = document.getElementById(config.selectId);
    const info = document.getElementById(config.infoId);
    const label = document.getElementById(config.previewLabelId);
    const table = document.getElementById(config.previewTableId);

    if (options) {
      options.hidden = true;
    }
    if (select) {
      select.onchange = null;
      select.replaceChildren();
    }
    if (info) {
      info.textContent = "";
    }
    if (label) {
      label.textContent = "";
    }
    if (table) {
      table.replaceChildren();
    }
  }

  function resetXlsxState(inputId) {
    state.xlsxWorkbooks.delete(inputId);
    state.xlsxLoadTokens.delete(inputId);
    clearXlsxPreview(inputId);
  }

  function getPreviewRows(worksheet, maxRows = 8, maxColumns = 8) {
    if (!worksheet?.["!ref"]) return [];
    const range = XLSX.utils.decode_range(worksheet["!ref"]);
    range.e.r = Math.min(range.e.r, range.s.r + maxRows - 1);
    range.e.c = Math.min(range.e.c, range.s.c + maxColumns - 1);
    const rows = XLSX.utils.sheet_to_json(worksheet, {
      range,
      header: 1,
      defval: "",
      raw: false,
      blankrows: false,
    });

    return rows;
  }

  function renderXlsxPreview(inputId, workbook) {
    const config = getXlsxUiConfig(inputId);
    const select = config ? document.getElementById(config.selectId) : null;
    if (!config || !select || !workbook?.SheetNames?.length) {
      return;
    }

    const selectedValue = select.value;
    const previewSheetName =
      selectedValue === "" ? workbook.SheetNames[0] : selectedValue;
    const worksheet = workbook.Sheets[previewSheetName];
    const dimensions = getSheetDimensions(worksheet);
    const info = document.getElementById(config.infoId);
    const label = document.getElementById(config.previewLabelId);
    const table = document.getElementById(config.previewTableId);

    if (info) {
      if (selectedValue === "") {
        info.textContent = `${formatCount(workbook.SheetNames.length, "sheet")} selected • previewing ${previewSheetName} • ${formatCount(dimensions.rows, "row")} × ${formatCount(dimensions.columns, "column")}`;
      } else {
        info.textContent = `${formatCount(workbook.SheetNames.length, "sheet")} in workbook • ${formatCount(dimensions.rows, "row")} × ${formatCount(dimensions.columns, "column")}`;
      }
    }

    if (label) {
      label.textContent =
        selectedValue === ""
          ? `${previewSheetName} (first sheet)`
          : previewSheetName;
    }

    if (!table) {
      return;
    }

    table.replaceChildren();
    const rows = getPreviewRows(worksheet);
    if (!rows.length) {
      const caption = document.createElement("caption");
      caption.textContent = "This worksheet is empty.";
      table.appendChild(caption);
      return;
    }

    const columnCount = Math.max(...rows.map((row) => row.length), 0);
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = XLSX.utils.encode_col(columnIndex);
      headerRow.appendChild(th);
    }
    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    rows.forEach((row) => {
      const tr = document.createElement("tr");
      for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
        const td = document.createElement("td");
        const value = row[columnIndex] ?? "";
        td.textContent = String(value);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  function populateXlsxSheetControls(inputId, workbook) {
    const config = getXlsxUiConfig(inputId);
    if (!config) {
      return;
    }

    const options = document.getElementById(config.optionsId);
    const select = document.getElementById(config.selectId);
    if (!options || !select) {
      return;
    }

    select.replaceChildren();

    if (workbook.SheetNames.length > 1) {
      const allOption = document.createElement("option");
      allOption.value = "";
      allOption.textContent = `All sheets (${workbook.SheetNames.length}) — ZIP`;
      select.appendChild(allOption);
    }

    workbook.SheetNames.forEach((sheetName) => {
      const option = document.createElement("option");
      option.value = sheetName;
      option.textContent = sheetName;
      select.appendChild(option);
    });

    // Preserve the old single-sheet workflow by selecting the first worksheet.
    select.value = workbook.SheetNames[0];
    options.hidden = false;
    renderXlsxPreview(inputId, workbook);

    select.onchange = () => {
      renderXlsxPreview(inputId, workbook);
    };
  }

  async function prepareXlsxInput(inputId) {
    const input = document.getElementById(inputId);
    const file = input?.files?.[0];
    const config = getXlsxUiConfig(inputId);
    if (!config || !file) {
      resetXlsxState(inputId);
      return null;
    }

    resetXlsxState(inputId);
    const token = Symbol(inputId);
    state.xlsxLoadTokens.set(inputId, token);
    setMessage(config.messageId, "Reading workbook...", "info");

    try {
      if (!await requireLibrary("XLSX", config.messageId, () => state.xlsxLoadTokens.get(inputId) === token)) return null;
      const buffer = await file.arrayBuffer();
      if (state.xlsxLoadTokens.get(inputId) !== token) {
        return null;
      }

      XavertData.checkWorkbook(buffer, file.name);
      if (!/\.xls$/i.test(file.name) && !await ZipTools.verifyOffice(buffer, undefined, () => state.xlsxLoadTokens.get(inputId) === token)) return null;
      const workbook = XLSX.read(buffer, {
        type: "array",
        cellDates: true, sheetStubs: true,
      });

      if (!workbook.SheetNames.length) {
        throw new Error("Workbook contains no worksheets.");
      }

      const record = {
        workbook,
        file,
      };
      state.xlsxWorkbooks.set(inputId, record);
      populateXlsxSheetControls(inputId, workbook);
      setMessage(
        config.messageId,
        `Workbook ready: ${formatCount(workbook.SheetNames.length, "sheet")}.`,
        "info",
      );
      return workbook;
    } catch (error) {
      if (state.xlsxLoadTokens.get(inputId) !== token) return null;
      resetXlsxState(inputId);
      setMessage(
        config.messageId,
        "Unable to read this Excel workbook. The file may be damaged or unsupported.",
        "error",
      );
      showMessage("Unable to read Excel workbook.", "error");
      return null;
    }
  }

  async function ensureXlsxWorkbook(inputId) {
    const input = document.getElementById(inputId);
    const file = input?.files?.[0];
    if (!file) {
      return null;
    }

    const cached = state.xlsxWorkbooks.get(inputId);
    if (cached?.file === file) {
      return cached.workbook;
    }

    return prepareXlsxInput(inputId);
  }

  function getSelectedSheetNames(inputId, workbook) {
    const config = getXlsxUiConfig(inputId);
    const select = config ? document.getElementById(config.selectId) : null;
    if (!select || !workbook?.SheetNames?.length) {
      return workbook?.SheetNames?.slice(0, 1) || [];
    }

    return select.value === ""
      ? [...workbook.SheetNames]
      : [select.value];
  }

  function sanitizeFilePart(value, fallback = "Sheet") {
    const cleaned = String(value || "")
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-")
      .replace(/\s+/g, " ")
      .replace(/[. ]+$/g, "")
      .trim();

    return (cleaned || fallback).slice(0, 80);
  }

  function getUniqueSheetFileName(sheetName, extension, usedNames) {
    const base = sanitizeFilePart(sheetName);
    let candidate = `${base}.${extension}`;
    let counter = 2;

    while (usedNames.has(candidate.toLowerCase())) {
      candidate = `${base}-${counter}.${extension}`;
      counter += 1;
    }

    usedNames.add(candidate.toLowerCase());
    return candidate;
  }

  function normalizeJsonValue(value) {
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? null : value.toISOString();
    }

    if (Array.isArray(value)) {
      return value.map(normalizeJsonValue);
    }

    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, normalizeJsonValue(item)]),
      );
    }

    return value;
  }

  function worksheetToJson(worksheet) {
    const rows = XLSX.utils.sheet_to_json(worksheet, {
      header: 1, defval: null, raw: true, blankrows: true,
    });
    return XavertData.records(normalizeJsonValue(rows));
  }

  function exportSheet(workbook, name) {
    const sheet = workbook.Sheets[name];
    if (!sheet?.["!ref"]) XavertData.fail("The selected sheet is empty.");
    XavertData.checkCells(sheet);
    for (const [address, cell] of Object.entries(sheet)) {
      if (address.startsWith("!")) continue;
      if (cell.f && (cell.t === "z" || cell.v == null))
        XavertData.fail("Fix cell errors and recalculate formulas before exporting.");
    }
    return sheet;
  }

  function tableSheet(rows, excel) {
    const headers = [...new Set(rows.flatMap(Object.keys))];
    if (!headers.length || headers.some(key => !key.trim())) XavertData.fail("Use non-empty column names.");
    const data = rows.map(row => headers.map(key => {
      const value = row[key];
      if (!Object.hasOwn(row, key) || value == null || typeof value === "object")
        XavertData.fail("Use the same columns in each row. Replace null and nested values before conversion.");
      if (typeof value !== "number") return value;
      // Avoid Excel's 15-digit limit and SheetJS display rounding in CSV.
      return !excel || Number(value.toPrecision(15)) !== value ? String(value) : value;
    }));
    const table = [headers, ...data];
    if (excel) XavertData.checkExcelRows(table);
    return XLSX.utils.aoa_to_sheet(table);
  }

  function getCsvSeparator() {
    const userLocale = navigator.language || navigator.userLanguage || "en-US";
    const semicolonLocales = [
      "it",
      "fr",
      "de",
      "es",
      "pt",
      "nl",
      "pl",
      "tr",
      "ru",
    ];
    const localePrefix = userLocale.split("-")[0].toLowerCase();
    return semicolonLocales.includes(localePrefix) ? ";" : ",";
  }

  function downloadBlob(blob, fileName) {
    if (!downloadFile(fileName, blob, blob.type || "application/octet-stream")) XavertData.fail("Download failed. Try again.");
  }

  function copyText(text) {
    if (!text) {
      showMessage("Nothing to copy.", "error");
      return;
    }

    void xavertCopyText(text);
  }

  function downloadText(text, fileName) {
    if (!text) {
      showMessage("Nothing to download.", "error");
      return;
    }

    const lowerName = fileName.toLowerCase();
    const mimeType = lowerName.endsWith(".json")
      ? "application/json;charset=utf-8"
      : lowerName.endsWith(".xml")
        ? "application/xml;charset=utf-8"
        : "text/plain;charset=utf-8";

    downloadFile(fileName, text, mimeType);
  }

  async function csvToXlsx() {
    const id = ++revision;
    if (!await requireLibrary("XLSX", "csvXlsxMessage", () => id === revision)) {
      return;
    }

    const file = document.getElementById("csvXlsxFile")?.files?.[0];

    if (!validateInputFile(file, [".csv"], "csvXlsxMessage")) {
      return;
    }

    try {
      setMessage("csvXlsxMessage", "Converting CSV to XLSX...", "info");
      const buffer = await file.arrayBuffer();
      if (id !== revision) return;
      const rows = XavertData.csvRows(buffer);

      XavertData.checkExcelRows(rows);
      const worksheet = XLSX.utils.aoa_to_sheet(rows);
      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
      const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array" });

      downloadBlob(
        new Blob([bytes], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        "XAVERT-CSV-to-XLSX.xlsx",
      );
      showPrimarySuccess("csvXlsxMessage");
    } catch (error) {
      if (id !== revision) return;
      setMessage("csvXlsxMessage", error.xavertConversionError ? error.message : "Unable to convert CSV.", "error");
    }
  }

  async function xlsxToCsv() {
    const id = ++revision;
    if (!await requireLibrary("XLSX", "xlsxCsvMessage", () => id === revision)) {
      return;
    }

    const file = document.getElementById("xlsxCsvFile")?.files?.[0];

    if (!validateInputFile(file, [".xlsx", ".xls"], "xlsxCsvMessage")) {
      return;
    }

    try {
      const workbook = await ensureXlsxWorkbook("xlsxCsvFile");
      if (id !== revision || !workbook) {
        return;
      }

      const sheetNames = getSelectedSheetNames("xlsxCsvFile", workbook);
      if (!sheetNames.length) {
        throw new Error("No worksheet selected.");
      }

      setMessage("xlsxCsvMessage", "Converting XLSX to CSV...", "info");
      const csvSeparator = getCsvSeparator();

      if (sheetNames.length === 1) {
        const sheetName = sheetNames[0];
        const worksheet = exportSheet(workbook, sheetName);
        const csv = XavertCSV.serialize(XLSX, worksheet, { FS: csvSeparator });
        const fileName =
          workbook.SheetNames.length === 1
            ? "XAVERT-XLSX-to-CSV.csv"
            : `XAVERT-XLSX-to-CSV-${sanitizeFilePart(sheetName)}.csv`;

        downloadBlob(
          new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
          fileName,
        );
        showPrimarySuccess("xlsxCsvMessage");
        return;
      }

      if (!await requireLibrary("JSZip", "xlsxCsvMessage", () => id === revision)) {
        return;
      }

      const zip = new JSZip();
      const usedNames = new Set();
      sheetNames.forEach((sheetName) => {
        const worksheet = exportSheet(workbook, sheetName);
        const csv = XavertCSV.serialize(XLSX, worksheet, { FS: csvSeparator });
        zip.file(
          getUniqueSheetFileName(sheetName, "csv", usedNames),
          `\ufeff${csv}`,
        );
      });

      const archive = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });
      if (id !== revision) return;
      downloadBlob(archive, "XAVERT-XLSX-to-CSV.zip");
      showPrimarySuccess("xlsxCsvMessage");
    } catch (error) {
      if (id !== revision) return;
      setMessage("xlsxCsvMessage", error.xavertConversionError ? error.message : "Unable to convert XLSX.", "error");
    }
  }

  async function xlsxToJson() {
    const id = ++revision;
    if (!await requireLibrary("XLSX", "xlsxJsonMessage", () => id === revision)) {
      return;
    }

    const file = document.getElementById("xlsxJsonFile")?.files?.[0];

    if (!validateInputFile(file, [".xlsx", ".xls"], "xlsxJsonMessage")) {
      return;
    }

    try {
      const workbook = await ensureXlsxWorkbook("xlsxJsonFile");
      if (id !== revision || !workbook) {
        return;
      }

      const sheetNames = getSelectedSheetNames("xlsxJsonFile", workbook);
      if (!sheetNames.length) {
        throw new Error("No worksheet selected.");
      }

      setMessage("xlsxJsonMessage", "Converting XLSX to JSON...", "info");

      if (sheetNames.length === 1) {
        const sheetName = sheetNames[0];
        const json = worksheetToJson(exportSheet(workbook, sheetName));
        const fileName =
          workbook.SheetNames.length === 1
            ? "XAVERT-XLSX-to-JSON.json"
            : `XAVERT-XLSX-to-JSON-${sanitizeFilePart(sheetName)}.json`;

        downloadBlob(
          new Blob([JSON.stringify(json, null, 2)], {
            type: "application/json;charset=utf-8",
          }),
          fileName,
        );
        showPrimarySuccess("xlsxJsonMessage");
        return;
      }

      if (!await requireLibrary("JSZip", "xlsxJsonMessage", () => id === revision)) {
        return;
      }

      const zip = new JSZip();
      const usedNames = new Set();
      sheetNames.forEach((sheetName) => {
        const json = worksheetToJson(exportSheet(workbook, sheetName));
        zip.file(
          getUniqueSheetFileName(sheetName, "json", usedNames),
          JSON.stringify(json, null, 2),
        );
      });

      const archive = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });
      if (id !== revision) return;
      downloadBlob(archive, "XAVERT-XLSX-to-JSON.zip");
      showPrimarySuccess("xlsxJsonMessage");
    } catch (error) {
      if (id !== revision) return;
      setMessage("xlsxJsonMessage", error.xavertConversionError ? error.message : "Unable to convert XLSX.", "error");
    }
  }

  async function jsonToXlsx() {
    const id = ++revision;
    const text = document.getElementById("jsonXlsxInput")?.value;

    if (!text) {
      setMessage("jsonXlsxMessage", "Please enter JSON data.", "error");
      return;
    }

    try {
      setMessage("jsonXlsxMessage", "Converting JSON to XLSX...", "info");
      const json = XavertData.parse(text);

      if (
        !Array.isArray(json) ||
        json.length === 0 ||
        json.some(
          (item) =>
            typeof item !== "object" || item === null || Array.isArray(item),
        )
      ) {
        setMessage(
          "jsonXlsxMessage",
          "JSON must be a non-empty array of objects.",
          "error",
        );
        return;
      }

      if (!await requireLibrary("XLSX", "jsonXlsxMessage", () => id === revision)) return;
      const worksheet = tableSheet(json, true);
      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
      const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array" });

      downloadBlob(
        new Blob([bytes], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        "XAVERT-JSON-to-XLSX.xlsx",
      );
      showPrimarySuccess("jsonXlsxMessage");
    } catch (error) {
      setMessage("jsonXlsxMessage", error.xavertConversionError ? error.message : "Conversion failed. Check the data.", "error");
    }
  }

  async function jsonToCsv() {
    const id = ++revision;
    const text = document.getElementById("jsonCsvInput")?.value;

    if (!text) {
      setMessage("jsonCsvMessage", "Please enter JSON data.", "error");
      return;
    }

    try {
      const json = XavertData.parse(text);

      if (
        !Array.isArray(json) ||
        json.length === 0 ||
        json.some(
          (item) =>
            typeof item !== "object" || item === null || Array.isArray(item),
        )
      ) {
        setMessage(
          "jsonCsvMessage",
          "JSON must be a non-empty array of objects.",
          "error",
        );
        return;
      }

      if (!await requireLibrary("XLSX", "jsonCsvMessage", () => id === revision)) return;
      const worksheet = tableSheet(json, false);
      const userLocale =
        navigator.language || navigator.userLanguage || "en-US";
      const semicolonLocales = [
        "it",
        "fr",
        "de",
        "es",
        "pt",
        "nl",
        "pl",
        "tr",
        "ru",
      ];
      const localePrefix = userLocale.split("-")[0].toLowerCase();
      const csvSeparator = semicolonLocales.includes(localePrefix) ? ";" : ",";
      const csv = XavertCSV.serialize(XLSX, worksheet, { FS: csvSeparator });

      downloadBlob(
        new Blob([csv], { type: "text/csv;charset=utf-8" }),
        "XAVERT-JSON-to-CSV.csv",
      );
      showPrimarySuccess("jsonCsvMessage");
    } catch (error) {
      setMessage("jsonCsvMessage", error.xavertConversionError ? error.message : "Conversion failed. Check the data.", "error");
    }
  }

  async function csvToJson() {
    const id = ++revision;
    const file = document.getElementById("csvJsonFile")?.files?.[0];

    if (!validateInputFile(file, [".csv"], "csvJsonMessage")) {
      return;
    }

    try {
      setMessage("csvJsonMessage", "Converting CSV to JSON...", "info");
      const buffer = await file.arrayBuffer();
      if (id !== revision) return;
      const rows = XavertData.csvRows(buffer);

      const json = XavertData.records(rows);

      downloadBlob(
        new Blob([JSON.stringify(json, null, 2)], {
          type: "application/json;charset=utf-8",
        }),
        "XAVERT-CSV-to-JSON.json",
      );
      showPrimarySuccess("csvJsonMessage");
    } catch (error) {
      if (id !== revision) return;
      setMessage("csvJsonMessage", error.xavertConversionError ? error.message : "Unable to convert CSV.", "error");
    }
  }

  function loadJsonExample() {
    document.getElementById("jsonFormatInput").value = `{
  "name": "XAVERT",
  "type": "Toolkit",
  "version": 1,
  "active": true
}`;

    formatJson({ announce: false });

    if (typeof window.showSampleSuccess === "function") {
      window.showSampleSuccess();
    } else {
      showMessage("Sample loaded successfully.", "success");
    }
  }

  function formatJson({ announce = true } = {}) {
    const input = document.getElementById("jsonFormatInput")?.value;

    if (!input) {
      setMessage("jsonFormatMessage", "Please enter JSON data.", "error");
      return;
    }

    try {
      document.getElementById("jsonFormatOutput").value = XavertData.layout(input, true).output;
      if (announce) {
        showPrimarySuccess("jsonFormatMessage");
      } else {
        setMessage("jsonFormatMessage", "", "info");
      }
    } catch (error) {
      setMessage("jsonFormatMessage", error.message, "error");
    }
  }

  function minifyJson() {
    const input = document.getElementById("jsonMinifyInput")?.value;

    if (!input) {
      setMessage("jsonMinifyMessage", "Please enter JSON data.", "error");
      return;
    }

    try {
      document.getElementById("jsonMinifyOutput").value = XavertData.layout(input, false).output;
      showPrimarySuccess("jsonMinifyMessage");
    } catch (error) {
      setMessage("jsonMinifyMessage", error.message, "error");
    }
  }

  function validateJson() {
    const input = document.getElementById("jsonValidateInput")?.value;

    if (!input) {
      setMessage("jsonValidateMessage", "Please enter JSON data.", "error");
      return;
    }

    try {
      const { unsafe } = XavertData.read(input, "validate");
      setMessage("jsonValidateMessage", unsafe ? "Valid JSON. Conversion may change a number." : "Valid JSON.", unsafe ? "info" : "success");
    } catch (error) {
      setMessage("jsonValidateMessage", error.message, "error");
    }
  }

  function xmlToJson() {
    const input = document.getElementById("xmlJsonInput")?.value;

    if (!input) {
      setMessage("xmlJsonMessage", "Please enter XML data.", "error");
      return;
    }

    try {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(input, "application/xml");

      if (xmlDoc.getElementsByTagName("parsererror").length) {
        setMessage("xmlJsonMessage", "Invalid XML.", "error");
        return;
      }

      const root = xmlDoc.documentElement;
      const json = { [root.nodeName]: XavertData.xmlNodeToObject(root) };

      document.getElementById("xmlJsonOutput").value = JSON.stringify(
        json,
        null,
        2,
      );
      showPrimarySuccess("xmlJsonMessage");
    } catch (error) {
      setMessage("xmlJsonMessage", error.xavertConversionError ? error.message : "Unable to convert XML.", "error");
    }
  }

  function jsonToXml() {
    const input = document.getElementById("jsonXmlInput")?.value;

    if (!input) {
      setMessage("jsonXmlMessage", "Please enter JSON data.", "error");
      return;
    }

    try {
      const json = XavertData.parse(input);

      if (
        !json ||
        typeof json !== "object" ||
        Array.isArray(json) ||
        Object.keys(json).length !== 1
      ) {
        throw new Error("JSON must have exactly one XML root property.");
      }

      const rootName = Object.keys(json)[0];
      if (Array.isArray(json[rootName])) {
        throw new Error("The XML root must be one element, not an array.");
      }

      const xml = XavertData.objectToXml(rootName, json[rootName]);
      const xmlDocument = new DOMParser().parseFromString(xml, "application/xml");
      if (xmlDocument.getElementsByTagName("parsererror").length) {
        throw new Error("Generated XML is invalid. Check element names and values.");
      }

      document.getElementById("jsonXmlOutput").value = xml;
      showPrimarySuccess("jsonXmlMessage");
    } catch (error) {
      document.getElementById("jsonXmlOutput").value = "";
      setMessage("jsonXmlMessage", error instanceof Error ? error.message : "Invalid JSON or XML.", "error");
    }
  }

  function loadXmlExample() {
    document.getElementById("xmlFormatInput").value = `<company>
  <name>XAVERT</name>
  <type>Toolkit</type>
  <version>1</version>
</company>`;

    formatXml({ announce: false });

    if (typeof window.showSampleSuccess === "function") {
      window.showSampleSuccess();
    } else {
      showMessage("Sample loaded successfully.", "success");
    }
  }

  function formatXml({ announce = true } = {}) {
    const input = document.getElementById("xmlFormatInput")?.value;

    if (!input) {
      setMessage("xmlFormatMessage", "Please enter XML data.", "error");
      return;
    }

    try {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(input, "application/xml");

      if (xmlDoc.getElementsByTagName("parsererror").length) {
        setMessage("xmlFormatMessage", "Invalid XML.", "error");
        return;
      }

      document.getElementById("xmlFormatOutput").value = XavertData.xmlLayout(xmlDoc, true);
      if (announce) {
        showPrimarySuccess("xmlFormatMessage");
      } else {
        setMessage("xmlFormatMessage", "", "info");
      }
    } catch (error) {
      setMessage("xmlFormatMessage", "Unable to format XML.", "error");
    }
  }

  function minifyXml() {
    const input = document.getElementById("xmlMinifyInput")?.value;

    if (!input) {
      setMessage("xmlMinifyMessage", "Please enter XML data.", "error");
      return;
    }

    try {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(input, "application/xml");

      if (xmlDoc.getElementsByTagName("parsererror").length) {
        setMessage("xmlMinifyMessage", "Invalid XML.", "error");
        return;
      }

      document.getElementById("xmlMinifyOutput").value = XavertData.xmlLayout(xmlDoc, false);
      showPrimarySuccess("xmlMinifyMessage");
    } catch (error) {
      setMessage("xmlMinifyMessage", "Unable to minify XML.", "error");
    }
  }

  function validateXml() {
    const input = document.getElementById("xmlValidateInput")?.value;

    if (!input) {
      setMessage("xmlValidateMessage", "Please enter XML data.", "error");
      return;
    }

    try {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(input, "application/xml");

      if (xmlDoc.getElementsByTagName("parsererror").length) {
        setMessage("xmlValidateMessage", "Invalid XML", "error");
        return;
      }

      setMessage("xmlValidateMessage", "Valid XML", "success");
    } catch (error) {
      setMessage("xmlValidateMessage", "Invalid XML", "error");
    }
  }

  function getFileModeConfig(inputId) {
    const configs = {
      csvXlsxFile: { extensions: [".csv"], messageId: "csvXlsxMessage" },
      xlsxCsvFile: {
        extensions: [".xlsx", ".xls"],
        messageId: "xlsxCsvMessage",
      },
      xlsxJsonFile: {
        extensions: [".xlsx", ".xls"],
        messageId: "xlsxJsonMessage",
      },
      csvJsonFile: { extensions: [".csv"], messageId: "csvJsonMessage" },
    };

    return configs[inputId] || null;
  }

  function attachDropZones() {
    elements.workflowContent.querySelectorAll(".drop-zone").forEach((zone) => {
      const input = document.getElementById(zone.getAttribute("data-input"));
      if (!input) {
        return;
      }

      zone.setAttribute("role", "button");
      zone.setAttribute("tabindex", "0");

      const openPicker = () => input.click();

      zone.addEventListener("click", openPicker);
      zone.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openPicker();
        }
      });

      zone.addEventListener("dragover", (event) => {
        event.preventDefault();
        zone.classList.add("dragover");
      });

      zone.addEventListener("dragleave", () => {
        zone.classList.remove("dragover");
      });

      zone.addEventListener("drop", (event) => {
        event.preventDefault();
        zone.classList.remove("dragover");

        revision++;
        input.value = "";
        if (getXlsxUiConfig(input.id)) resetXlsxState(input.id);
        updateFileCount(input.id);
        const files = event.dataTransfer?.files;
        const file = files?.[0];

        if (!file || files.length !== 1) {
          const config = getFileModeConfig(input.id);
          if (config) {
            setMessage(
              config.messageId,
              "Please drop exactly one file.",
              "error",
            );
          }
          return;
        }

        const config = getFileModeConfig(input.id);
        if (
          config &&
          !validateInputFile(file, config.extensions, config.messageId)
        ) {
          return;
        }

        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        input.files = dataTransfer.files;
        updateFileCount(input.id);
        if (getXlsxUiConfig(input.id)) {
          void prepareXlsxInput(input.id);
        }
      });

      input.addEventListener("change", () => {
        const file = input.files?.[0];
        const config = getFileModeConfig(input.id);

        if (
          file &&
          config &&
          !validateInputFile(file, config.extensions, config.messageId)
        ) {
          input.value = "";
        }

        updateFileCount(input.id);

        if (getXlsxUiConfig(input.id)) {
          if (input.files?.[0]) {
            void prepareXlsxInput(input.id);
          } else {
            resetXlsxState(input.id);
          }
        }
      });
    });
  }

  function attachWorkflowActions() {
    const buttons = elements.workflowContent.querySelectorAll("button");

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.action;

        if (action === "primary") {
          runPrimaryAction();
          return;
        }

        if (action === "clear") {
          clearCurrentWorkflow();
          return;
        }

        if (action === "copy") {
          copyCurrentResult();
          return;
        }

        if (action === "download") {
          downloadCurrentResult();
        }
      });
    });
  }

  function runPrimaryAction() {
    const output = elements.workflowContent.querySelector("textarea[readonly]");
    if (output) output.value = "";
    switch (state.activeMode) {
      case "csvxlsx":
        void csvToXlsx();
        break;
      case "xlsxcsv":
        void xlsxToCsv();
        break;
      case "xlsxjson":
        void xlsxToJson();
        break;
      case "jsonxlsx":
        jsonToXlsx();
        break;
      case "jsoncsv":
        jsonToCsv();
        break;
      case "csvjson":
        void csvToJson();
        break;
      case "xmljson":
        xmlToJson();
        break;
      case "jsonxml":
        jsonToXml();
        break;
      case "jsonformat":
        formatJson();
        break;
      case "jsonminify":
        minifyJson();
        break;
      case "jsonvalidate":
        validateJson();
        break;
      case "xmlformat":
        formatXml();
        break;
      case "xmlminify":
        minifyXml();
        break;
      case "xmlvalidate":
        validateXml();
        break;
      default:
        break;
    }
  }

  function clearCurrentWorkflow() {
    revision++;
    switch (state.activeMode) {
      case "csvxlsx":
        clearFileTool("csvXlsxFile", "csvXlsxCount", "csvXlsxMessage");
        break;
      case "xlsxcsv":
        clearFileTool("xlsxCsvFile", "xlsxCsvCount", "xlsxCsvMessage");
        break;
      case "xlsxjson":
        clearFileTool("xlsxJsonFile", "xlsxJsonCount", "xlsxJsonMessage");
        break;
      case "jsonxlsx":
        clearFields("jsonXlsxInput", null, "jsonXlsxMessage");
        break;
      case "jsoncsv":
        clearFields("jsonCsvInput", null, "jsonCsvMessage");
        break;
      case "csvjson":
        clearFileTool("csvJsonFile", "csvJsonCount", "csvJsonMessage");
        break;
      case "xmljson":
        clearFields("xmlJsonInput", "xmlJsonOutput", "xmlJsonMessage");
        break;
      case "jsonxml":
        clearFields("jsonXmlInput", "jsonXmlOutput", "jsonXmlMessage");
        break;
      case "jsonformat":
        clearFields("jsonFormatInput", "jsonFormatOutput", "jsonFormatMessage");
        break;
      case "jsonminify":
        clearFields("jsonMinifyInput", "jsonMinifyOutput", "jsonMinifyMessage");
        break;
      case "jsonvalidate":
        clearFields("jsonValidateInput", null, "jsonValidateMessage");
        break;
      case "xmlformat":
        clearFields("xmlFormatInput", "xmlFormatOutput", "xmlFormatMessage");
        break;
      case "xmlminify":
        clearFields("xmlMinifyInput", "xmlMinifyOutput", "xmlMinifyMessage");
        break;
      case "xmlvalidate":
        clearFields("xmlValidateInput", null, "xmlValidateMessage");
        break;
      default:
        break;
    }
  }

  function copyCurrentResult() {
    switch (state.activeMode) {
      case "xmljson":
        copyText(document.getElementById("xmlJsonOutput")?.value || "");
        break;
      case "jsonxml":
        copyText(document.getElementById("jsonXmlOutput")?.value || "");
        break;
      case "jsonformat":
        copyText(document.getElementById("jsonFormatOutput")?.value || "");
        break;
      case "jsonminify":
        copyText(document.getElementById("jsonMinifyOutput")?.value || "");
        break;
      case "xmlformat":
        copyText(document.getElementById("xmlFormatOutput")?.value || "");
        break;
      case "xmlminify":
        copyText(document.getElementById("xmlMinifyOutput")?.value || "");
        break;
      default:
        break;
    }
  }

  function downloadCurrentResult() {
    switch (state.activeMode) {
      case "xmljson":
        downloadText(
          document.getElementById("xmlJsonOutput")?.value || "",
          "XAVERT-Converted-JSON.json",
        );
        break;
      case "jsonxml":
        downloadText(
          document.getElementById("jsonXmlOutput")?.value || "",
          "XAVERT-Converted-XML.xml",
        );
        break;
      case "jsonformat":
        downloadText(
          document.getElementById("jsonFormatOutput")?.value || "",
          "XAVERT-Formatted-JSON.json",
        );
        break;
      case "jsonminify":
        downloadText(
          document.getElementById("jsonMinifyOutput")?.value || "",
          "XAVERT-Minified-JSON.json",
        );
        break;
      case "xmlformat":
        downloadText(
          document.getElementById("xmlFormatOutput")?.value || "",
          "XAVERT-Formatted-XML.xml",
        );
        break;
      case "xmlminify":
        downloadText(
          document.getElementById("xmlMinifyOutput")?.value || "",
          "XAVERT-Minified-XML.xml",
        );
        break;
      default:
        break;
    }
  }

  function attachSamples() {
    const jsonLink = elements.workflowContent.querySelector("#loadJsonExampleLink");
    const xmlLink = elements.workflowContent.querySelector("#loadXmlExampleLink");

    if (jsonLink) {
      jsonLink.addEventListener("click", (event) => {
        event.preventDefault();
        loadJsonExample();
      });
    }

    if (xmlLink) {
      xmlLink.addEventListener("click", (event) => {
        event.preventDefault();
        loadXmlExample();
      });
    }
  }

  function useSharedStatusPattern() {
    elements.workflowContent.querySelectorAll(".message").forEach((message) => {
      if (
        !message.classList.contains("message-success") &&
        !message.classList.contains("message-error") &&
        !message.classList.contains("message-info")
      ) {
        message.classList.add("message-info");
      }
    });
  }

  // Keep the original file inputs, selection and results while visiting another operation.
  // Workflow field IDs are unique. Asynchronous readers can still finish in a hidden panel.
  const workflows = new Map();
  const host = elements.workflowContent;
  function renderWorkflow(mode) {
    revision++;
    const config = modeConfigs[mode];
    if (!config) {
      return;
    }

    for (const [key,panel] of workflows) panel.hidden = key !== mode;
    state.activeMode = mode;
    elements.workflowTitle.textContent = config.title;
    elements.workflowDescription.textContent = config.description;
    if (workflows.has(mode)) {
      elements.workflowContent = workflows.get(mode);
      return;
    }
    const panel = document.createElement("div");
    panel.innerHTML = config.body;
    panel.addEventListener("change", () => { revision++; });
    panel.addEventListener("input", () => {
      revision++;
      const output = panel.querySelector("textarea[readonly]");
      if (output) output.value = "";
      const message = panel.querySelector('[id$="Message"]');
      if (message) setMessage(message.id, "");
    });
    workflows.set(mode,panel);
    host.append(panel);
    elements.workflowContent = panel;

    initializeMessageAreas();
    normalizeButtons();
    useSharedStatusPattern();
    attachDropZones();
    attachWorkflowActions();
    attachSamples();
    elements.toolSelector.value = mode;
  }

  function attachToolSwitch() {
    elements.toolSelector.addEventListener("change", () => {
      renderWorkflow(elements.toolSelector.value);
    });
  }

  function neutralizeInlineHandlers() {
    document
      .querySelectorAll("button[onclick], a[onclick]")
      .forEach((element) => {
        element.onclick = null;
      });
  }

  neutralizeInlineHandlers();
  attachToolSwitch();
  // Search deep link: select only a mode that actually exists in this toolkit.
  const requestedTool = new URLSearchParams(window.location.search).get("tool");
  if (requestedTool && Array.from(elements.toolSelector.options).some(option => option.value === requestedTool && !option.disabled)) {
    elements.toolSelector.value = requestedTool;
  }

  renderWorkflow(elements.toolSelector.value || state.activeMode);
});
