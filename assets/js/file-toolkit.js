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
      const active=worker;
      worker.onerror=worker.onmessageerror=()=>{ if (active===worker) fail(); };
      timer=setTimeout(fail,60000);
      worker.onmessage=({data})=>{
        if (worker!==active) return;
        if (Number.isFinite(data.progress)) {
          status("Processing ZIP file: "+data.progress+"%");
          return;
        }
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
    if ($("fileMode").value==="zip") {
      resetZip();
      return;
    }
    $("renamePanel").querySelectorAll("input,select").forEach(field=>{
      if (field.type==="checkbox") field.checked=false;
      else if (field.tagName==="SELECT") field.selectedIndex=0;
      else field.value=field.defaultValue;
    });
    preview();
  };

  let basket=[], entries=[], verified=[];
  function button(tr,label,action) {
    const b=document.createElement("button");
    b.className="btn btn-secondary";
    b.textContent=label;
    b.setAttribute("aria-label",label+" "+tr.cells[0].textContent);
    b.onclick=action;
    tr.insertCell().append(b);
  }
  function showBasket() {
    const body=$("createRows");
    body.replaceChildren();
    for (const [i,row] of basket.entries()) {
      const tr=body.insertRow();
      cell(tr,row.name);
      cell(tr,row.size);
      button(tr,"Remove",()=>{
        basket.splice(i,1);
        showBasket();
      });
    }
    $("zipSave").disabled=!basket.length;
    status(basket.length+" archive entries.");
  }
  function append(input) {
    try {
      const dest=$("zipPath").value;
      const prefix=dest ? dest.replace(/\/$/,"")+"/" : "";
      if (input && !input.files.length) return;
      if (input) FileTools.check(input.files.length<=FileTools.maxEntries,"Choose up to 500 files.");
      const additions=input ? Array.from(input.files,file=>({
        file,name:prefix+(file.webkitRelativePath||file.name),size:file.size,dir:false
      })) : [{name:prefix,size:0,dir:true}];
      const next=basket.concat(additions);
      ZipTools.validate(next);
      basket=next;
      showBasket();
    } catch (e) {status(e.message);}
    finally {if (input) input.value="";}
  }
  for (const id of ["zipFiles","zipFolder"]) $(id).onchange=()=>append($(id));
  $("zipEmpty").onclick=()=>append();
  $("zipSave").onclick=()=>run({op:"create",rows:basket},({blob})=>{
    download(blob,"archive.zip");
    status("ZIP exported.");
  });

  function clearOutput() {
    verified=[];
    $("extractedRows").replaceChildren();
    $("extracted").hidden=true;
  }
  function clearList() {
    clearOutput();
    entries=[];
    $("zipRows").replaceChildren();
    $("zipSelection").hidden=true;
  }
  function updateSelection() {
    clearOutput();
    const count=entries.filter(e=>e.box.checked).length;
    $("zipAll").checked=count===entries.length;
    $("zipAll").indeterminate=count>0 && count<entries.length;
    $("extract").disabled=!count;
    status(count+" of "+entries.length+" entries selected.");
  }
  $("zipAll").onchange=()=>{
    entries.forEach(e=>e.box.checked=$("zipAll").checked);
    updateSelection();
  };
  $("zipInput").onchange=()=>{
    clearList();
    const file=$("zipInput").files[0];
    if (!file) return;
    run({op:"list",file},({rows})=>{
      entries=rows.map(row=>{
        const tr=$("zipRows").insertRow();
        const box=document.createElement("input");
        box.type="checkbox";
        box.checked=true;
        box.setAttribute("aria-label","Extract "+row.name);
        box.onchange=()=>{
          if (row.dir) entries.filter(e=>e.name.startsWith(row.name)).forEach(e=>e.box.checked=box.checked);
          updateSelection();
        };
        tr.insertCell().append(box);
        cell(tr,row.name);
        cell(tr,row.size);
        cell(tr,row.packed);
        return {...row,box};
      });
      $("zipSelection").hidden=false;
      updateSelection();
    });
  };
  $("extract").onclick=()=>{
    clearOutput();
    const indices=entries.flatMap((e,i)=>e.box.checked?[i]:[]);
    run({op:"extract",file:$("zipInput").files[0],indices},({files})=>{
      verified=files;
      for (const {name,dir,blob} of files) {
        const tr=$("extractedRows").insertRow();
        cell(tr,name);
        if (!dir) button(tr,"Download",()=>download(blob,name.split("/").pop()));
        else cell(tr,"Folder");
      }
      $("saveFolder").hidden=!window.showDirectoryPicker;
      $("extracted").hidden=false;
      status(files.length+" entries extracted in memory. CRC checks passed.");
    });
  };

  // Always create a new destination. Never write into an existing tree.
  $("saveFolder").onclick=async ()=>{
    $("fileControls").disabled=true;
    let started=false;
    try {
      const root=await window.showDirectoryPicker({mode:"readwrite"});
      const name="XAVERT-"+crypto.randomUUID();
      const empty=async (folder,part)=>{
        try {await folder.getFileHandle(part);}
        catch(e) {if (e.name==="NotFoundError") return; throw e;}
        throw Error("Destination exists.");
      };
      await empty(root,name);
      const base=await root.getDirectoryHandle(name,{create:true});
      started=true;
      for (const entry of verified) {
        const parts=entry.name.split("/");
        const leaf=parts.pop();
        let folder=base;
        for (const part of parts) folder=await folder.getDirectoryHandle(part,{create:true});
        if (!leaf) continue;
        await empty(folder,leaf);
        const handle=await folder.getFileHandle(leaf,{create:true});
        const writer=await handle.createWritable();
        await entry.blob.stream().pipeTo(writer);
      }
      status("Saved in "+name);
    } catch(e) {
      status(started ? "Save interrupted. Some entries may have been written." :
        e.name==="AbortError" ? "Save cancelled." : "Unable to save. Use individual downloads.");
    } finally {$("fileControls").disabled=false;}
  };
  function resetZip() {
    basket=[];
    $("zipInput").value=$("zipPath").value="";
    clearList();
    showBasket();
    $("zipCreate").hidden=$("zipTask").value!=="create";
    $("zipOpen").hidden=!$("zipCreate").hidden;
    if (!$("zipOpen").hidden) status("Choose an archive.");
  }
  $("zipTask").onchange=()=>{
    $("zipCreate").hidden=$("zipTask").value!=="create";
    $("zipOpen").hidden=!$("zipCreate").hidden;
    if ($("zipOpen").hidden) showBasket();
    else if (entries.length) status(entries.length+" entries.");
    else status("Choose an archive.");
  };
  $("fileMode").onchange=()=>{
    $("zipPanel").hidden=$("fileMode").value!=="zip";
    $("renamePanel").hidden=!$("zipPanel").hidden;
    if ($("zipPanel").hidden) preview();
    else $("zipTask").onchange();
  };
  if (new URLSearchParams(location.search).get("tool")==="zip") $("fileMode").value="zip";
  $("fileMode").onchange();
})();
