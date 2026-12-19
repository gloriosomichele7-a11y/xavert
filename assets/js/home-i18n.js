"use strict";

(() => {
  const translations = {
    en: {
      title: "Free PDF, Image and Spreadsheet Tools | XAVERT",
      description: "Compose PDFs, compare spreadsheets, redact images and manage ZIP files in your browser. Explore free developer tools and guided workflows without signing up.",
      navTools: "Tools", navWork: "Work", navAi: "AI", exploreTools: "Explore tools",
      eyebrow: "64 focused tools · built for real work",
      heroTitle: "Free browser tools for PDFs, images and data.",
      heroText: "Convert files, clean data, build developer assets and prepare better work for AI in one focused, privacy-conscious workspace.",
      searchPlaceholder: "Search a tool, format or task...",
      trustTools: "64 focused tools", trustPrivacy: "Browser processing where supported", trustSignup: "No sign-up",
      consoleTools: "Quick tools", consoleToolsText: "Convert, clean, create and check",
      consoleWork: "Workflows", consoleWorkText: "Documents and repeatable tasks",
      consoleAi: "AI collaboration", consoleAiText: "From human intent to useful output",
      consoleNote: "Your files stay on your device whenever the tool allows it.",
      pathKicker: "Choose the right path", pathTitle: "Less hunting. More doing.",
      pathText: "Start with a quick utility, follow a complete workflow or prepare a task for AI.",
      pathTools: "XAVERT Tools", pathToolsText: "Fast utilities for files, code, data, images and everyday tasks.", browseTools: "Browse all tools →",
      pathWork: "XAVERT Work", pathWorkText: "Connected steps for documents, office work and repeatable processes.",
      pathAi: "XAVERT AI", pathAiText: "Guided collaboration that turns your goal into a useful, verifiable result.",
      inDevelopment: "In development", openWorkspace: "Open workspace →", openAi: "Open AI workspace →", installEyebrow: "XAVERT on every device",
      installTitle: "Keep your workspace one tap away.", installText: "Add XAVERT to your phone or install it on your computer.", installGuide: "How to add it", installButton: "Install XAVERT",
      installIos: "iPhone or iPad: In Safari, tap Share, then Add to Home Screen. In Chrome, tap Share beside the address bar, then Add to Home Screen.",
      installAndroid: "Android: Open the browser menu and choose Install app or Add to Home screen.",
      installComputer: "Computer: In Chrome or Edge, use the install icon in the address bar or the browser menu.",
      installNote: "An internet connection is still required to use the tools.",
      directoryLabel: "The complete toolkit",
      developerTitle: "Developer Tools", developerDescription: "Build, format, test and manage code, SEO, structured data and web projects.",
      documentTitle: "Document Tools", documentDescription: "Work with PDF and Word documents directly in your browser.",
      imageTitle: "Image & Design Tools", imageDescription: "Create, inspect and improve images, graphics, QR codes and visual assets.",
      utilityTitle: "Utility Tools", utilityDescription: "Practical everyday tools for text, security, time, measurements and files.",
      dataTitle: "Data Conversion Tools", dataDescription: "Transform spreadsheet and structured data into useful formats for analysis and reporting.", aiTitle: "AI Collaboration Tools", aiDescription: "Prepare clearer AI requests and review responses before using them in real work.",
      showMore: "Show all", showLess: "Show less", openTool: "Open tool  →", noResults: "No matching tools",
      contact: "Contact", privacyPolicy: "Privacy Policy", termsOfUse: "Terms of Use", legalLabel: "Legal", supportEmailAria: "Email XAVERT support",
      skipToMain: "Skip to main content", navPrimary: "Primary navigation", searchAria: "Search XAVERT tools", searchSuggestions: "Tool search suggestions", advantagesAria: "XAVERT advantages", productAreasAria: "XAVERT product areas", browserStatus: "Browser ready"
    }
  };

  Object.assign(translations.en, {
  "exploreTools": "Explore tools",
  "navTools": "Tools",
  "navWork": "Work",
  "navAi": "AI",
  "eyebrow": "64 focused tools · built for real work",
  "heroTitle": "Free browser tools for PDFs, images and data.",
  "heroText": "Convert files, clean data, build developer assets and prepare better work for AI in one focused, privacy-conscious workspace.",
  "searchPlaceholder": "Search a tool, format or task...",
  "searchAria": "Search XAVERT tools",
  "searchSuggestions": "Tool search suggestions",
  "trustTools": "64 focused tools",
  "trustPrivacy": "Browser processing where supported",
  "trustSignup": "No sign-up",
  "browserStatus": "Browser ready",
  "consoleTools": "Quick tools",
  "consoleToolsText": "Convert, clean, create and check",
  "consoleWork": "Workflows",
  "consoleWorkText": "Documents and repeatable tasks",
  "consoleAi": "AI collaboration",
  "consoleAiText": "From human intent to useful output",
  "consoleNote": "Your files stay on your device whenever the tool allows it.",
  "quickKicker": "Start with a common task",
  "quickTitle": "Useful from the first click.",
  "quickText": "Six practical starting points for documents, images, data, development and AI-assisted work.",
  "quickPdf": "Prepare a PDF",
  "quickPdfText": "Merge, compress, convert or OCR",
  "quickImage": "Improve an image",
  "quickImageText": "Resize, crop, compress or convert",
  "quickData": "Convert structured data",
  "quickDataText": "CSV, XLSX, JSON and XML",
  "quickJson": "Work with JSON",
  "quickJsonText": "Format, validate and compare",
  "quickQr": "Create a QR code",
  "quickQrText": "Links, Wi-Fi, contacts and more",
  "quickAi": "Prepare an AI brief",
  "quickAiText": "Clarify goals, facts and constraints",
  "pathKicker": "Choose the right path",
  "pathTitle": "Less hunting. More doing.",
  "pathText": "Start with a quick utility, follow a complete workflow or prepare a task for AI.",
  "pathToolsText": "Fast utilities for files, code, data, images and everyday tasks.",
  "browseTools": "Browse all tools →",
  "pathWorkText": "Connected steps for documents, office work and repeatable processes.",
  "openWorkspace": "Open workspace →",
  "pathAiText": "Guided collaboration that turns your goal into a useful, verifiable result.",
  "openAi": "Open AI workspace →",
  "smartTitle": "Start with your file or text.",
  "smartText": "Find a suitable XAVERT tool without guessing which one to open.",
  "smartDrop": "Drop a file or choose one",
  "smartFormats": "PDF, DOCX, XLSX, CSV, images, code and more",
  "smartPaste": "Or paste text to identify it",
  "smartFind": "Find matching tools",
  "smartStatus": "File types and pasted text are examined locally. Nothing is uploaded.",
  "smartPlaceholder": "Paste JSON, XML, SQL, code or plain text...",
  "savedTitle": "Your quick access.",
  "savedText": "Favorites and recently opened tools are stored only in this browser.",
  "savedFav": "Favorites",
  "savedRecent": "Recently used",
  "savedClear": "Clear history",
  "installEyebrow": "XAVERT on every device",
  "installTitle": "Keep your workspace one tap away.",
  "installText": "Add XAVERT to your phone or install it on your computer.",
  "installGuide": "How to add it",
  "installButton": "Install XAVERT",
  "installIos": "iPhone or iPad: In Safari, tap Share, then Add to Home Screen. In Chrome, tap Share beside the address bar, then Add to Home Screen.",
  "installAndroid": "Android: Open the browser menu and choose Install app or Add to home screen.",
  "installComputer": "Computer: In Chrome or Edge, use the install icon in the address bar or the browser menu.",
  "installNote": "An internet connection is still required to use the tools.",
  "directoryLabel": "The complete toolkit",
  "directoryTitle": "Everything, clearly organized.",
  "directoryHelp": "Browse by category or press / to search by tool, format or task.",
  "directoryCount": "browser tools",
  "filterAll": "All tools",
  "filterDev": "Developer",
  "filterDoc": "Documents",
  "filterImg": "Images",
  "filterUtil": "Utilities",
  "filterData": "Data",
  "developerTitle": "Developer Tools",
  "developerDescription": "Build, format, test and manage code, SEO, structured data and web projects.",
  "documentTitle": "Document Tools",
  "documentDescription": "Work with PDF and Word documents directly in your browser.",
  "imageTitle": "Image & Design Tools",
  "imageDescription": "Create, inspect and improve images, graphics, QR codes and visual assets.",
  "utilityTitle": "Utility Tools",
  "utilityDescription": "Practical everyday tools for text, security, time, measurements and files.",
  "dataTitle": "Data Conversion Tools",
  "dataDescription": "Transform spreadsheet and structured data into useful formats for analysis and reporting.",
  "aiTitle": "AI Collaboration Tools",
  "aiDescription": "Prepare clearer AI requests and review responses before using them in real work.",
  "showMore": "Show all",
  "showLess": "Show less",
  "openTool": "Open tool →",
  "noResults": "No matching tools",
  "contact": "Contact",
  "privacyPolicy": "Privacy Policy",
  "termsOfUse": "Terms of Use",
  "footerText": "Tools, workflows and human-guided AI.",
  "skipToMain": "Skip to main content",
  "navPrimary": "Primary navigation",
  "advantagesAria": "XAVERT advantages",
  "productAreasAria": "XAVERT product areas",
  "legalLabel": "Legal",
  "supportEmailAria": "Email XAVERT support",
  "homeAria": "XAVERT home",
  "directoryAria": "64 browser tools",
  "filterAria": "Filter tools by category",
  "smartFileAria": "Choose a file for tool suggestions",
  "themeDark": "Dark theme",
  "themeLight": "Light theme"
});

  function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element && value) element.textContent = value;
  }

  function applyEnglish() {
    const code = "en";
    const copy = translations.en;
    document.documentElement.lang = code;
    // Keep the canonical English SEO metadata unchanged.

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const value = copy[element.dataset.i18n];
      if (value) element.textContent = value;
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
      const value = copy[element.dataset.i18nPlaceholder];
      if (value) element.setAttribute("placeholder", value);
    });

    document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
      const value = copy[element.dataset.i18nAriaLabel];
      if (value) element.setAttribute("aria-label", value);
    });

    setText("#developer-tools", copy.developerTitle);
    setText("#developer-tools + .category-description", copy.developerDescription);
    setText("#document-tools", copy.documentTitle);
    setText("#document-tools + .category-description", copy.documentDescription);
    setText("#image-tools", copy.imageTitle);
    setText("#image-tools + .category-description", copy.imageDescription);
    setText("#utility-tools", copy.utilityTitle);
    setText("#utility-tools + .category-description", copy.utilityDescription);
    setText("#data-tools", copy.dataTitle);
    setText("#data-tools + .category-description", copy.dataDescription);
    setText("#ai-tools", copy.aiTitle);
    setText("#ai-tools + .category-description", copy.aiDescription);

    document.querySelectorAll(".card").forEach((card) => {
      card.dataset.openLabel = copy.openTool;
    });
    document.documentElement.style.setProperty("--open-tool-label", `"${copy.openTool}"`);

    document.querySelectorAll(".category-button").forEach((button) => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.dataset.originalText = copy.showMore;
      button.textContent = expanded ? copy.showLess : copy.showMore;
    });

    window.xavertLocale = { code, copy };
    window.dispatchEvent(new CustomEvent("xavert:languagechange", { detail: window.xavertLocale }));
  }

  const themeButton = document.getElementById("homeTheme");
  function read(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch { /* preference is optional */ } }
  function setTheme(theme) {
    const dark = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.homeTheme = dark ? "dark" : "light";
    const copy = window.xavertLocale?.copy || translations.en;
    const label = dark ? copy.themeLight : copy.themeDark;
    themeButton?.setAttribute("aria-pressed", String(dark));
    themeButton?.setAttribute("aria-label", copy.themeDark);
    themeButton?.setAttribute("title", label);
  }
  // The home page is English-only. Discard the previous beta's language preference.
  try { localStorage.removeItem("xavert-home-language-v1"); localStorage.removeItem("xavert-language"); } catch { /* storage may be unavailable */ }
  applyEnglish();
  setTheme(read("xavert-home-theme-v1"));
  themeButton?.addEventListener("click", () => {
    const theme = document.documentElement.dataset.homeTheme === "dark" ? "light" : "dark";
    setTheme(theme);
    save("xavert-home-theme-v1", theme);
  });
})();
