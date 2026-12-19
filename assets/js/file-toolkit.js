"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const status=text=>$("fileStatus").textContent=text;
  const cell=(tr,text)=>{tr.insertCell().textContent=text;};
  let worker,timer;
  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker=null;
    $("fileControls").disabled=false;
    $("fileCancel").hidden=true;
  }
  function download(blob,name) {
    const link=document.createElement("a");
    link.download=name;
    link.href=URL.createObjectURL(blob);
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function run(data,done) {
    stop();
    status("Working locally…");
    $("fileCancel").hidden=false;
    $("fileControls").disabled=true;
    const fail=()=>{stop();status("Processing interrupted. Try a smaller selection.");};
    try {
      worker=new Worker("../assets/js/file-worker.js");
      worker.onerror=fail;
      timer=setTimeout(fail,60000);
      worker.onmessage=({data})=>{
        stop();
        if (data.error) status(data.error);
        else done(data);
      };
      worker.postMessage(data);
    } catch {fail();}
  }
  $("fileCancel").onclick=()=>{stop();status("Cancelled.");};
  function preview() {
    const body=$("renameRows");
    body.replaceChildren();
    $("renameSave").disabled=true;
    const files=[...$("renameFiles").files];
    if (!files.length) {status("Choose files to preview new names.");return;}
    try {
      const rows=FileTools.rename(files,{
        prefix:$("prefix").value,suffix:$("suffix").value,mode:$("caseMode").value,
        find:$("findName").value,replace:$("replaceName").value,number:$("sequence").checked,
        start:$("seqStart").valueAsNumber,pad:$("padding").valueAsNumber
      });
      for (const row of rows) {
        const tr=body.insertRow();
        cell(tr,row.file.name);
        cell(tr,row.name);
        cell(tr,row.error||"Ready");
        if (row.error) tr.className="file-error";
      }
      const errors=rows.filter(r=>r.error).length;
      status(errors ? errors+" conflicts. Adjust the rules or enable numbering." : rows.length+" files ready.");
      $("renameSave").disabled=!!errors;
      if (!errors) return rows;
    } catch (e) {status(e.message);}
  }
  $("renamePanel").oninput=preview;
  $("renameFiles").onchange=preview;
  $("renameSave").onclick=()=>{
    const rows=preview();
    if (rows) run({op:"rename",rows},({blob})=>{
      download(blob,"renamed.zip");
      status("Renamed copies exported.");
    });
  };
  $("fileReset").onclick=()=>{
    $("renamePanel").querySelectorAll("input,select").forEach(field=>{
      if (field.type==="checkbox") field.checked=false;
      else if (field.tagName==="SELECT") field.selectedIndex=0;
      else field.value=field.defaultValue;
    });
    preview();
  };
  preview();
})();
