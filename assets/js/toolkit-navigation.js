"use strict";
// Native option values are stable route keys. Titles are independent of translated DOM text.
(() => {
  const page = location.pathname.split("/").pop().replace(/\.html$/, "");
  const direct = {"image-redact-annotate":["image-toolkit","redact"],"bulk-rename":["file-toolkit","rename"],"zip-manager":["file-toolkit","zip"]};
  const published = document.body?.dataset.startOperation;
  const [name,initial] = published ? [document.body.dataset.tool,published] : direct[page] || [page,null];
  const catalog = {
    "pdf-toolkit": [
      ["Organize pages",[
        ["merge","join","Merge PDFs","Combine several PDFs into one file."],
        ["split","split","Split a PDF","Save groups of pages as separate files."],
        ["extract","pages","Extract pages","Save selected pages in a new PDF."],
        ["delete","trash","Delete pages","Remove unwanted pages from a copy."],
        ["reorder","sort","Reorder pages","Choose a new sequence for the pages."],
        ["rotate","rotate","Rotate pages","Turn pages to the correct orientation."]
      ]],
      ["Layout and finishing",[
        ["compose","layout","Arrange PDF pages and images","Place pages and photos on sheets for printing."],
        ["crop","crop","Crop pages","Adjust the visible margins of each page."],
        ["numbers","number","Add page numbers","Place a running number on each page."],
        ["watermark","stamp","Add a watermark","Add a text label across the pages."],
        ["sign","pen","Sign a PDF","Place a visible signature on a page."],
        ["compress","compress","Compress a PDF","Reduce file size for sharing."]
      ]],
      ["Convert and read",[
        ["images","photo","Images to PDF","Turn photos into pages of a PDF."],
        ["pdfjpg","photo","PDF to JPG","Save pages as JPG images."],
        ["png","photo","PDF to PNG","Save pages as lossless PNG images."],
        ["ocr","text","Extract text","Read selectable text or recognize words in scans."]
      ]],
      ["Review and privacy",[
        ["compare","compare","Compare PDFs","View pages side by side to identify changes."],
        ["redact","shield","Redact a PDF","Cover sensitive areas before sharing a copy."]
      ]]
    ],
    "image-toolkit": [
      ["Size and orientation",[
        ["resize","resize","Resize an image","Set the width and height in pixels."],
        ["crop","crop","Crop an image","Keep just the part you need."],
        ["rotate","rotate","Rotate an image","Turn the picture to a new angle."],
        ["flip","flip","Flip an image","Mirror a picture horizontally or vertically."]
      ]],
      ["Appearance and privacy",[
        ["redact","pen","Cover details and annotate","Hide private information or highlight part of an image."],
        ["watermark","stamp","Add a watermark","Place your own text over the image."],
        ["grayscale","contrast","Black and white","Convert colors to shades of gray."],
        ["metadata","shield","Remove metadata","Create a copy without embedded file details."]
      ]],
      ["Save and convert",[
        ["compress","compress","Compress an image","Reduce the file size by adjusting quality."],
        ["convert","convert","Convert an image","Save the picture in another image format."],
        ["pdf","pages","Image to PDF","Put the picture in a PDF document."]
      ]]
    ],
    "spreadsheet-toolkit": [["",[
      ["edit","table","Edit a spreadsheet","Sort rows, clean cells, combine sheets and download the result."],
      ["compare","compare","Compare spreadsheets","Match rows in two files and see what changed."]
    ]]],
    "word-toolkit": [
      ["Read and inspect",[
        ["preview","pages","Preview a document","Read the contents of a Word document in the browser."],
        ["info","info","Document details","Check properties, headings and document structure."],
        ["assets","photo","Links and images","Inspect links and download embedded images."],
        ["privacy","shield","Clean document properties","Remove common metadata from a copy of the Word file."]
      ]],
      ["Convert a Word document",[
        ["text","text","Word to plain text","Copy or save the words without formatting."],
        ["html","code","Word to HTML","Save the document as a web page."],
        ["markdown","code","Word to Markdown","Keep headings, lists and links in a text file."]
      ]]
    ],
    "file-toolkit": [["",[
      ["rename","pen","Rename files","Change several names together and download copies."],
      ["zip","archive","Create a ZIP file","Collect files and folders in one archive."],
      ["open","folder","Open a ZIP file","Check the contents and extract selected files."]
    ]]],
    "json-toolkit": [["",[
      ["format","code","Format and check JSON","Make data easier to read, compact it or find errors."],
      ["escape","text","Escape or unescape text","Add or remove special characters for use in JSON strings."],
      ["compare","compare","Compare JSON","Find differences between two sets of data."]
    ]]],
    "color-toolkit": [["",[
      ["converter","convert","Convert a color","Find matching color values in other formats."],
      ["generator","shuffle","Random color","Generate a color and copy its values."],
      ["contrast","contrast","Check contrast","See how easily text can be read on a background."],
      ["palette","palette","Create a palette","Find colors that work with your starting color."]
    ]]],
    "password-toolkit": [["",[
      ["generator","key","Generate passwords","Choose the length and characters for new passwords."],
      ["passphrase","text","Generate a passphrase","Combine random words into a memorable phrase."],
      ["checker","shield","Check password strength","Estimate how difficult a password is to guess."],
      ["hash","number","Generate a hash","Turn text into a fixed-length digital fingerprint."]
    ]]],
    "date-time-toolkit": [["",[
      ["difference","calendar","Time between dates","Measure the interval between two dates."],
      ["age","calendar","Calculate age","Find the age of a person on a chosen date."],
      ["dateadd","add","Add or subtract days","Find a date before or after a starting day."],
      ["countdown","clock","Countdown","See how long remains until an event."],
      ["timezone","globe","Convert time zones","Check the same moment in different places."],
      ["timestamp","convert","Convert timestamps","Switch between a calendar date and Unix time."]
    ]]],
    "text-toolkit": [
      ["Review and edit",[
        ["counter","number","Count words and characters","Measure the length of your text."],
        ["case","text","Change capitalization","Switch between uppercase, lowercase and title styles."],
        ["findreplace","search","Find and replace","Change matching words or phrases in one go."]
      ]],
      ["Clean up lists",[
        ["spaces","compress","Remove extra spaces","Clean up uneven spacing in text."],
        ["duplicates","pages","Remove duplicate lines","Keep one copy of each repeated line."],
        ["sort","sort","Sort lines","Arrange a list in alphabetical or reverse order."]
      ]],
      ["Prepare for the web",[
        ["slug","link","Create a URL slug","Turn a title into a short, link-friendly phrase."],
        ["url","link","URL encoding","Make text safe for a web address or restore it."],
        ["base64","code","Base64 encoding","Convert text to Base64 or read encoded text."]
      ]]
    ],
    "url-toolkit": [["",[
      ["encode","link","Encode a URL","Make special characters safe for a web address."],
      ["decode","text","Decode a URL","Restore readable text in an encoded address."],
      ["parse","search","Inspect a URL","See the domain, path and parameters separately."],
      ["utm","stamp","Build a campaign link","Add tracking labels to a web address."]
    ]]],
    "data-converter": [
      ["Spreadsheets and tables",[
        ["csvxlsx","table","CSV to Excel","Open a table of text values as an Excel workbook."],
        ["xlsxcsv","table","Excel to CSV","Save worksheet data as rows of text."],
        ["xlsxjson","code","Excel to JSON","Turn spreadsheet rows into structured records."],
        ["jsonxlsx","table","JSON to Excel","Put structured records into a workbook."],
        ["jsoncsv","table","JSON to CSV","Save records in a plain text table."],
        ["csvjson","code","CSV to JSON","Convert rows and headings into records."]
      ]],
      ["Convert structured data",[
        ["xmljson","convert","XML to JSON","Turn XML tags into JSON data."],
        ["jsonxml","convert","JSON to XML","Create an XML document from JSON data."]
      ]],
      ...["JSON","XML"].map(type=>[type+" formatting and checks",[
        [type.toLowerCase()+"format","text","Format "+type,"Add spacing and line breaks for easier reading."],
        [type.toLowerCase()+"minify","compress","Compact "+type,"Remove unnecessary spacing to reduce size."],
        [type.toLowerCase()+"validate","shield","Check "+type,"Find mistakes in the document structure."]
      ]])
    ],
    "javascript-formatter-minifier":[["",[
      ["beautify","text","Format JavaScript","Add indentation and line breaks for easier reading."],
      ["minify","compress","Minify JavaScript","Reduce the size of a script for delivery."]
    ]]],
    "yaml-json-converter":[["",[
      ["yaml-json","code","YAML to JSON","Convert a YAML document into JSON data."],
      ["json-yaml","code","JSON to YAML","Turn JSON data into an indented YAML document."]
    ]]],
    "unix-timestamp-converter":[["",[
      ["timestamp-date","calendar","Timestamp to date","Display a Unix timestamp as a date and time."],
      ["date-timestamp","clock","Date to timestamp","Convert a calendar date into Unix time."]
    ]]],
    "pdf-workspace":[["Edit pages",[
      ["rotate","rotate","Rotate pages","Turn all pages together."],
      ["delete","trash","Delete pages","Remove pages by number."],
      ["keep","pages","Keep pages","Keep only selected pages."],
      ["reorder","sort","Reorder pages","Set the page sequence."],
      ["append","join","Append PDF","Add another PDF at the end."]
    ]],["Add text",[
      ["numbers","number","Page numbers","Number the pages in order."],
      ["watermark","stamp","Watermark","Add text across pages."]
    ]]]
  };

  // The directory and the tool pages use the same operation keys and names.
  window.xavertOperations = Object.entries(catalog).flatMap(([slug, groups]) =>
      groups.flatMap(([, entries]) => entries.map(([key, , title, description]) => ({
        slug, key, title, description, href: "tools/" + slug + ".html?tool=" + key
      })))
    );
  for (const [key,title,description] of [
    ["calculate","Calculate Italian tax code","Italy codice fiscale birth place Belfiore"],
    ["decode","Decode a tax ID","Italy codice fiscale inverso Poland PESEL"],
    ["validate","Validate a tax ID","Italian VAT partita IVA Spain DNI NIE Brazil CPF Poland PESEL France Germany Netherlands Portugal Switzerland UK UTR US EIN India PAN"],
    ["batch","Batch validation of tax IDs","Mixed countries Excel XLSX CSV duplicates omocodia"]
  ]) window.xavertOperations.push({slug:"international-tax-toolkit",key,title,description,href:"tools/international-tax-toolkit.html?tool="+key});
  // A module import requests only the catalog, without mounting a second toolkit.
  if (!document.currentScript || document.getElementById("toolSearch")) return;

  // A single, local set of line icons. Each is paired with an accessible text label.
  const paths = {
    join:"M4 3v4l8 6 8-6V3M12 13v8m-4-4 4 4 4-4",
    split:"M12 21v-8L4 5m0 6V5h6m2 8 8-8m-6 0h6v6",
    pages:"M8 3h12v14H8ZM4 7v14h12M11 8h6m-6 4h4",
    trash:"M3 6h18M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7",
    sort:"M4 5h11M4 10h8M4 15h5m8-6v12m-4-4 4 4 4-4",
    rotate:"M4 10a8 8 0 1 1 1 7M4 4v6h6",
    layout:"M3 3h18v18H3zM3 10h18M11 10v11",
    crop:"M6 3v15h15M3 6h15v15",
    number:"M10 3 6 21M18 3l-4 18M4 9h17M3 15h17",
    stamp:"M5 21h14M3 17h18l-2-5h-5V9a4 4 0 1 0-4 0v3H5z",
    pen:"M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4M13 21h8",
    compress:"M3 3l7 7M4 10h6V4M21 21l-7-7m0 6v-6h6",
    photo:"M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8h.1",
    text:"M3 5h18M3 10h12M3 15h18M3 20h9",
    compare:"M10 4H3v16h7zM14 4h7v16h-7z",
    shield:"M12 2l9 4v5q-1 7-9 11Q4 18 3 11V6zM8 12l3 3 5-6",
    resize:"M3 3h18v18H3zM7 17 17 7m-6 0h6v6",
    flip:"M12 2v20M8 5 2 19h6zM16 5l6 14h-6z",
    contrast:"M12 3a9 9 0 1 0 .01 0M12 3v18m3-15v12m3-9v6",
    convert:"M3 8h18l-5-5m5 13H3l5 5",
    table:"M3 4h18v16H3zM3 10h18M3 15h18M10 10v10",
    info:"M12 3a9 9 0 1 0 .01 0M12 8h.1M11 12h1v5h1",
    code:"M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
    archive:"M4 3h16v18H4zM10 4h3m-1 3h3m-5 3h3m-2 3h3v4h-3z",
    folder:"M3 19V5h7l3 3h8v11zM3 11h18",
    shuffle:"M3 6h4l10 12h4m-3-3 3 3-3 3M3 18h4l3-4m4-5 3-3h4m-3-3 3 3-3 3",
    palette:"M12 3a9 9 0 1 0 0 18q3 0 2-3t3-3q4 0 4-4a9 9 0 0 0-9-8M7 12h.2M10 8h.2M15 8h.2",
    key:"M14 4a5 5 0 1 1-1 9L5 21H3v-4l8-8a5 5 0 0 1 3-5",
    calendar:"M3 6h18v15H3zM7 3v6m10-6v6M3 12h18",
    add:"M12 4v16M4 12h16",
    clock:"M12 3a9 9 0 1 0 .01 0M12 7v5l4 2",
    globe:"M12 3a9 9 0 1 0 .01 0M3 12h18M12 3q-8 9 0 18 8-9 0-18",
    search:"M10 3a7 7 0 1 0 .01 0M15 15l6 6",
    link:"M10 14l4-4m-6 1-3 3a4 4 0 0 0 6 6l3-3m2-4 3-3a4 4 0 0 0-6-6l-3 3"
  };

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  function card(key,icon,title,description) {
    const button=node("button","op-card");
    button.type="button";
    button.dataset.operationKey=key;
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("aria-hidden","true");
    svg.setAttribute("viewBox","0 0 24 24");
    const path=document.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("d",paths[icon]);
    svg.append(path);
    button.append(svg,node("strong",null,title),node("span",null,description));
    return button;
  }

  function init() {
    const groups=catalog[name];
    if(!groups)return;
    const byId=id=>document.getElementById(id);
    const word=name==="word-toolkit", sheets=name==="spreadsheet-toolkit";
    const json=name==="json-toolkit", files=name==="file-toolkit", workspace=name==="pdf-workspace";
    const select=document.querySelector("#toolSelector,#fileMode,#operationSelect,#conversionMode,#xw-operation");
    const hero=document.querySelector(".tool-hero");
    const choices=new Map(), menu=node("section","op-menu");
    const heading=node("h2","op-heading","Choose an operation");
    heading.id="operation-heading";
    menu.setAttribute("aria-labelledby",heading.id);
    menu.append(heading);
    const bar=node("div","op-bar");
    const back=node(published?"a":"button","op-back","← All operations");
    if (published) back.href=name+".html";
    else back.type="button";
    const title=node("strong","op-current");
    bar.append(back,title);
    for(const [label,entries] of groups){
      if(label)menu.append(node("h3","op-group",label));
      const grid=node("div","op-grid");
      for(const entry of entries){
        const button=card(...entry);
        choices.set(entry[0],button);
        grid.append(button);
      }
      menu.append(grid);
    }

    // Only enhance the selector once every native operation has a card.
    if(select && [...select.options].some(o=>!choices.has(o.value)))return;
    const main=hero.closest("main");
    const panels=new Map();
    if(sheets){
      hero.querySelector(".sheet-actions")?.classList.add("op-off");
      panels.set("edit",main.querySelector('[aria-labelledby="workspace-title"]'));
      panels.set("compare",byId("compare"));
    }
    if(json){
      for(const [key,id] of [["format","main"],["escape","escape"],["compare","compare"]]){
        panels.set(key,byId(id+"-workspace-title").closest(".tool-card"));
      }
    }
    const surfaces=workspace?[byId("xw-operation-options"),byId("xw-apply")]:
      [...main.querySelectorAll(":scope > .tool-sections,:scope > .tool-card")];
    let active=null;
    const selected=()=>files && select.value==="zip" && byId("zipTask").value==="open"?"open":select?.value;
    const route=()=>{
      const url=new URL(location.href);
      const key=url.searchParams.get("tool");
      const hash=byId(url.hash.slice(1));
      if(hash){
        for(const [k,panel] of panels)if(panel.contains(hash))return k;
        for(const k of choices.keys()){
          if(byId(k+"Tool")?.contains(hash) || (word && (byId(k+"Panel").contains(hash)||hash===byId(k+"Tab"))))return k;
        }
        if(files && byId("zipPanel").contains(hash))return byId("zipOpen").contains(hash)?"open":"zip";
        if(files && byId("renamePanel").contains(hash))return "rename";
        if(surfaces.some(s=>s.contains(hash)) && !choices.has(key))return selected()||initial||choices.keys().next().value;
      }
      return choices.has(key)?key:initial;
    };
    if(workspace){
      select.before(menu,bar);
      select.hidden=true;
      main.querySelector('label[for="xw-operation"]').hidden=true;
    }else{
      hero.after(menu,bar);
      if(select){
        const holder=select.closest(".form-group,.file-fields");
        (holder.closest('[aria-labelledby="selector-title"]') || holder).classList.add("op-off");
      }
      if(files)byId("zipTask").closest(".file-fields").classList.add("op-off");
      if(word)main.querySelector(".word-tabs").classList.add("op-off");
      // Dedicated action pages keep their own descriptions and canonical links.
      if(!initial)hero.querySelectorAll(".tool-route:has(a)").forEach(p=>{
        if(!p.querySelector('[href="pdf-workspace.html"]'))p.classList.add("op-off");
      });
    }
    function wordView(){
      if(active)byId(active+"Tab").click();
    }
    if(word)new MutationObserver(wordView).observe(byId("resultSection"),{attributes:true,attributeFilter:["hidden"]});
    function setValue(field,value){
      if(field.value===value)return;
      field.value=value;
      field.dispatchEvent(new Event("change",{bubbles:true}));
    }
    const canonical = document.querySelector('link[rel="canonical"]');
    const baseUrl = canonical?.href;
    function show(key,focus){
      if (canonical && !initial) {
        const preferred = [...main.querySelectorAll("a[data-mode-link]")].find(a=>a.dataset.modeLink===key);
        canonical.href = preferred ? new URL(preferred.getAttribute("href"),baseUrl).href : baseUrl;
      }
      if(published)key=initial;
      const choice=choices.get(key);
      menu.hidden=!!choice;
      if(!initial)hero.querySelectorAll(".tool-route:not(:has(a))").forEach(note=>note.classList.toggle("op-off",!choice));
      bar.hidden=!choice;
      surfaces.forEach(s=>s.classList.toggle("op-off",!choice));
      for(const [k,panel] of panels)panel.classList.toggle("op-off",key!==k);
      if(choice){
        active=key;
        title.textContent=choice.querySelector("strong").textContent;
        if(files){
          setValue(select,key==="rename"?"rename":"zip");
          if(key!=="rename")setValue(byId("zipTask"),key==="open"?"open":"create");
        }else if(select)setValue(select,key);
        if(word)wordView();
      }
      if(focus){
        const target=choice?back:choices.get(active)||menu.querySelector("button");
        target.focus({preventScroll:true});
        (choice?bar:target).scrollIntoView({block:choice?"start":"center",behavior:"instant"});
      }
    }

    const resultSelector={
      "image-toolkit":"#resultBox","url-toolkit":"#resultBox","color-toolkit":"#previewBox",
      "javascript-formatter-minifier":"#resultSection","unix-timestamp-converter":"#resultBox",
      "yaml-json-converter":"#outputText"
    }[name];
    function navigate(key){
      if(select?.matches(":disabled"))return;
      if(key && active && key!==active && resultSelector){
        const result=byId(resultSelector.slice(1));
        if(result && (result.tagName==="TEXTAREA"?result.value:!result.hidden) &&
          !confirm("Changing operations clears the current result. Save it first if needed. Continue?"))return;
      }
      const url=new URL(location.href);
      url.hash="";
      if(key)url.searchParams.set("tool",key);
      else url.searchParams.delete("tool");
      history.pushState({xavertOperation:key},"",url);
      show(key,true);
    }
    if(!published)back.onclick=()=>navigate(null);
    menu.onclick=e=>{
      const button=e.target.closest(".op-card");
      if(button)navigate(button.dataset.operationKey);
    };
    function follow(){
      const key=history.state?.xavertOperation===null?null:route();
      show(key,false);
      if(location.hash)byId(location.hash.slice(1))?.scrollIntoView();
    }
    window.addEventListener("popstate",follow);
    window.addEventListener("hashchange",follow);
    follow();
  }
  if(document.readyState!=="complete")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
