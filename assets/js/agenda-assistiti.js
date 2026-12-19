/* XAVERT Agenda & Assistiti — local-only controller. No remote API, storage or analytics. */
import {parseAgendaTextItems,buildModel,normalizeName,compare,unique,formatDate} from "./agenda-core.js";
const $=id=>document.getElementById(id);
const MAX_FILES=12, MAX_BYTES=35*1024*1024, MAX_PAGES=60, MAX_SESSION_BYTES=12*1024*1024;
const state={sources:[],review:new Map(),aliases:[],currentView:"byOperator",search:"",busy:false};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const txt=s=>esc(s||"—");
const xlsSafe=s=>typeof s!=="string"?s:(/^[\s\u0000-\u001f]*[=+@-]/.test(s)?"'"+s:s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"");
const combinedVisits=()=>state.sources.flatMap(s=>s.visits.map(v=>({...v,operator:s.operator,sourceId:s.id,fileName:s.fileName})));
const model=()=>buildModel(combinedVisits(),state.review,state.aliases);
let pdfjsReady;
async function getPdfjs(){
  if(!pdfjsReady)pdfjsReady=import("../js/vendor/pdfjs-dist/legacy/build/pdf.min.mjs").then(lib=>{
    lib.GlobalWorkerOptions.workerSrc=new URL("../js/vendor/pdfjs-dist/legacy/build/pdf.worker.min.mjs",import.meta.url).href;
    return lib;
  }).catch(e=>{pdfjsReady=null;throw Error("PDF.js locale non trovato. Controlla assets/js/vendor/pdfjs-dist/legacy/build/. " + String(e?.message||""))});
  return pdfjsReady;
}
function status(s,type="normal") {const el=$("status");el.textContent=s;el.classList.toggle("is-error",type==="error");el.classList.toggle("is-success",type==="success");}
function busy(value){state.busy=value;$("choose-files").disabled=value;$("session-file").disabled=value;$("pdf-files").disabled=value;$("save-json").disabled=value||!state.sources.length;$("export-xlsx").disabled=value||!state.sources.length;}
async function digest(bytes){
  if(globalThis.crypto?.subtle){const b=await crypto.subtle.digest("SHA-256",bytes.slice(0));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}
  // Insecure contexts: only used for duplicate warnings, not security decisions.
  const a=new Uint8Array(bytes),len=a.length;let n=2166136261;for(let i=0;i<len;i++)n=Math.imul(n^a[i],16777619)>>>0;
  return `${len}-${n.toString(16)}`;
}
async function importPDFs(fileList){
  if(state.busy)return;const files=Array.from(fileList||[]);if(!files.length)return;
  if(state.sources.length+files.length>MAX_FILES){status(`La sessione può contenere al massimo ${MAX_FILES} PDF. Rimuovi un file o salva una sessione JSON.`,"error");return;}
  busy(true);let successes=0,problems=[];
  for(const file of files){
    let task;
    try{
      if(!/\.pdf$/i.test(file.name)||file.size>MAX_BYTES||!file.size)throw Error("Formato non PDF o dimensioni fuori limite (35 MB per file).");
      status(`Lettura locale: ${file.name}…`);
      const buffer=await file.arrayBuffer(),bytes=new Uint8Array(buffer);
      if(String.fromCharCode(...bytes.slice(0,5))!=="%PDF-")throw Error("Il file non è un PDF valido.");
      const id=await digest(bytes);
      if(state.sources.some(s=>s.id===id))throw Error("File già importato: non è stato aggiunto due volte.");
      const pdfjs=await getPdfjs();
      task=pdfjs.getDocument({data:bytes,enableXfa:false,isEvalSupported:false,
        cMapUrl:new URL("../js/vendor/pdfjs-dist/cmaps/",import.meta.url).href,
        standardFontDataUrl:new URL("../js/vendor/pdfjs-dist/standard_fonts/",import.meta.url).href});
      const pdf=await task.promise;
      if(pdf.numPages>MAX_PAGES)throw Error(`Documento con ${pdf.numPages} pagine (massimo ${MAX_PAGES}).`);
      const visits=[],warnings=[];let operator="";
      for(let i=1;i<=pdf.numPages;i++){
        const page=await pdf.getPage(i),tc=await page.getTextContent({normalizeWhitespace:true});
        if(tc.items.length>50000)throw Error(`Pagina ${i} troppo complessa per una lettura sicura.`);
        const r=parseAgendaTextItems(tc.items,page.view[3],file.name,i,id);
        visits.push(...r.visits);warnings.push(...r.warnings);if(r.operator){if(operator&&normalizeName(operator)!==normalizeName(r.operator))warnings.push(`Pagina ${i}: operatore discordante (${r.operator}).`);else operator=r.operator;}
      }
      if(!visits.length)throw Error("Nessun accesso riconosciuto. Servono PDF testuali «Agenda per Operatore»; le scansioni richiedono OCR.");
      if(!operator)warnings.push("Operatore non riconosciuto: inseriscilo manualmente.");
      state.sources.push({id,fileName:file.name,operator:operator||"OPERATORE DA VERIFICARE",visits,warnings});
      successes++;
    }catch(e){problems.push(`${file.name}: ${e?.message||"lettura non riuscita"}`);}
    finally{try{await task?.destroy();}catch{};render();}
  }
  busy(false);render();
  const summary=successes?`${successes} PDF importati. Verifica gli operatori, i casi dubbi e gli accessi prima dell'esportazione.`:"Nessun PDF aggiunto.";
  status(problems.length?`${summary} ${problems.join(" | ")}`:summary,problems.length?"error":"success");
}
// Filters and tabs only change the view. Data mutations call render().
let displayedModel;
function render(){
  const m=model();
  displayedModel=m;
  const sourceWarnings=state.sources.flatMap(s=>s.warnings.map(x=>`${s.fileName}: ${x}`));
  const issues=m.warnings.length+sourceWarnings.length+m.duplicates.length;
  $("stat-operators").textContent=String(unique(m.relationships.map(x=>x.operator)).length);
  $("stat-patients").textContent=String(m.patients.length);
  $("stat-links").textContent=String(m.relationships.length);
  $("stat-visits").textContent=String(m.visits.length);
  $("stat-issues").textContent=String(issues);
  $("empty").hidden=!!m.visits.length;$("results").hidden=!m.visits.length;
  $("source-block").hidden=!state.sources.length;
  $("save-json").disabled=!state.sources.length||state.busy;
  $("reset").disabled=!state.sources.length||state.busy;
  $("export-xlsx").disabled=!state.sources.length||state.busy;
  $("source-list").innerHTML=state.sources.map(s=>`<div class="source-line"><div><strong>${txt(s.fileName)}</strong><small>${s.visits.length} accessi · ${s.warnings.length} segnalazioni di lettura</small></div><label>Nome operatore<input data-source-id="${esc(s.id)}" value="${esc(s.operator)}" maxlength="90" /></label><button type="button" class="source-remove" data-remove-id="${esc(s.id)}">Rimuovi</button></div>`).join("");
  const ops=unique(m.relationships.map(x=>x.operator)).sort(compare),filter=$("operator-filter"),previous=filter.value;
  filter.innerHTML='<option value="">Tutti gli operatori</option>'+ops.map(op=>`<option value="${esc(op)}">${txt(op)}</option>`).join("");
  filter.value=ops.includes(previous)?previous:"";
  renderReviews(m);
  $("extraction-panel").hidden=!(sourceWarnings.length||m.duplicates.length);
  $("extraction-list").innerHTML=sourceWarnings.map(s=>`<div class="agenda-quality-item">${txt(s)}</div>`).join("")+m.duplicates.map(d=>`<div class="agenda-quality-item"><strong>Accesso sovrapposto:</strong> ${txt(d.patient)}, ${txt(d.operator)}, ${txt(formatDate(d.date))} ${txt(d.time)}. Mantenuto ${txt(d.kept)}, escluso il doppione ${txt(d.skipped)} dal conteggio.</div>`).join("");
  renderTable(m);
}
function renderReviews(m){
  const decisions=[...state.review.entries()].filter(([key])=>key.split("|").every(k=>m.visits.some(v=>normalizeName(v.patient)===k)));
  const allKeys=unique(m.visits.map(v=>normalizeName(v.patient))).sort(compare);
  const hasReview=!!(m.warnings.length||decisions.length||state.aliases.length||m.suggestions.length||allKeys.length>1);
  $("review-panel").hidden=!hasReview;$("review-count").textContent=m.warnings.length;
  let blocks=m.warnings.map(w=>`<div class="agenda-issue"><div><strong>${txt(w.name)}</strong><p>${w.rows} accessi con informazioni differenti. Conferma l'identità oppure separa per dati compatibili.</p><small>Indirizzi: ${txt(w.addresses.join(" / "))}<br>Recapiti: ${txt(w.phones.join(" / "))}</small></div><div class="agenda-issue-actions"><button type="button" data-action="approve" data-review="${esc(w.key)}">Stessa persona</button><button type="button" class="quiet" data-action="split" data-review="${esc(w.key)}">Separa identità</button></div></div>`).join("");
  blocks+=decisions.map(([key,decision])=>`<div class="agenda-issue"><div><strong>${txt(key.replace(/\|/g," / "))}</strong><p>Decisione attiva: ${decision==="approve"?"unione confermata":"separazione per dati"}.</p></div><div class="agenda-issue-actions"><button class="quiet" data-action="reset" data-review="${esc(key)}" type="button">Annulla scelta</button></div></div>`).join("");
  $("review-list").innerHTML=blocks||'<div class="agenda-quality-item">Nessun conflitto di identità rilevato nei nominativi identici. Le identità restano comunque provvisorie senza un identificativo certo.</div>';
  const a=$("manual-a"),b=$("manual-b"),oldA=a.value,oldB=b.value;
  const options='<option value="">Seleziona un nominativo</option>'+allKeys.map(n=>`<option value="${esc(n)}">${txt(n)}</option>`).join("");
  a.innerHTML=options;b.innerHTML=options;a.value=allKeys.includes(oldA)?oldA:"";b.value=allKeys.includes(oldB)?oldB:"";
  $("manual-merge").disabled=allKeys.length<2;
  $("alias-list").innerHTML=state.aliases.map(([x,y],i)=>`<span class="agenda-alias-tag">${txt(x)} ⇄ ${txt(y)} <button type="button" data-unalias="${i}" aria-label="Annulla abbinamento">Rimuovi ×</button></span>`).join("");
  const shown=m.suggestions.filter(s=>!state.aliases.some(([a,b])=>(a===s.a&&b===s.b)||(a===s.b&&b===s.a)));
  $("suggestions-block").hidden=!shown.length;
  $("suggestions-list").innerHTML=shown.slice(0,20).map(s=>`<div class="agenda-issue"><div><strong>${txt(s.a)} / ${txt(s.b)}</strong><p>${txt(s.reason)}. È soltanto un suggerimento: controlla l'identità.</p></div><div class="agenda-issue-actions"><button class="quiet" data-suggest-a="${esc(s.a)}" data-suggest-b="${esc(s.b)}">Seleziona per il confronto</button></div></div>`).join("");
}
function renderTable(m){
  const tab=state.currentView;
  for(const [id,value] of [["tab-operator","byOperator"],["tab-patients","patients"],["tab-visits","visits"]])$(id).setAttribute("aria-selected",String(tab===value));
  const term=normalizeName(state.search),filter=$("operator-filter").value;
  let headers=[],rows=[];
  if(tab==="byOperator"){
    headers=["Operatore","Assistito","Identità","Accessi","Giorni","Assistenza","Ultimo indirizzo","Telefono","Cellulare","ID"];
    rows=m.relationships.filter(x=>(!filter||x.operator===filter)&&(!term||normalizeName(x.operator+" "+x.patient).includes(term))).map(x=>[x.operator,x.patient,x.status,x.visits,x.days,x.category,x.address,x.phone,x.mobile,x.patientId]);
  }else if(tab==="patients"){
    headers=["ID","Assistito","Operatori","N. operatori","Accessi","Indirizzi","Telefoni","Cellulari","Identità"];
    rows=m.patients.filter(x=>(!filter||x.operators.includes(filter))&&(!term||normalizeName(x.name+" "+x.operators.join(" ")).includes(term))).map(x=>[x.id,x.name,x.operators.join(" | "),x.operators.length,x.visits.length,x.addresses.join(" | "),x.phones.join(" | "),x.mobiles.join(" | "),x.status]);
  }else{
    headers=["Operatore","Data","Ora","Assistito","Assistenza","Eseguita (min)","Prevista (min)","Indirizzo","Origine"];
    rows=m.visits.filter(x=>(!filter||x.operator===filter)&&(!term||normalizeName(x.patient+" "+x.operator).includes(term))).sort((a,b)=>compare(a.date,b.date)||compare(a.time,b.time)||compare(a.operator,b.operator)).map(x=>[x.operator,formatDate(x.date),x.time,x.patient,x.category,x.performed??"—",x.planned??"—",x.address,`${x.fileName}, p. ${x.page}`]);
  }
  $("table-head").innerHTML=`<tr>${headers.map(x=>`<th scope="col">${txt(x)}</th>`).join("")}</tr>`;
  const visible=rows.slice(0,2500);
  $("table-body").innerHTML=visible.map(row=>`<tr>${row.map(v=>`<td>${txt(v)}</td>`).join("")}</tr>`).join("")||`<tr><td colspan="${headers.length}">Nessun risultato.</td></tr>`;
  $("table-count").textContent=`${rows.length} righe${rows.length>visible.length?" (mostrate le prime 2.500; Excel include tutte)":""}. L'Excel include tutti gli operatori, anche con filtri attivi.`;
}
function makeSheet(headers,rows,widths){
  const ws=window.XLSX.utils.aoa_to_sheet([headers,...rows.map(row=>row.map(xlsSafe))]);
  ws["!cols"]=widths.map(w=>({wch:w}));ws["!rows"]=[{hpt:30}];
  ws["!autofilter"]={ref:`A1:${window.XLSX.utils.encode_col(headers.length-1)}${Math.max(1,rows.length+1)}`};
  return ws;
}
function exportExcel(){
  if(!window.XLSX?.utils){status("Libreria Excel locale non caricata: verifica assets/js/vendor/xlsx.full.min.js.","error");return;}
  const m=model();if(!m.visits.length)return;const wb=window.XLSX.utils.book_new();
  const append=(name,head,rows,width)=>window.XLSX.utils.book_append_sheet(wb,makeSheet(head,rows,width),name);
  append("Operatore-Assistiti",["OPERATORE","ASSISTITO","ID ASSISTITO","STATO IDENTITÀ","N. ACCESSI","GIORNI","TIPO ASSISTENZA","ULTIMO INDIRIZZO","TELEFONO","CELLULARE","TUTTI GLI INDIRIZZI"],m.relationships.map(x=>[x.operator,x.patient,x.patientId,x.status,x.visits,x.days,x.category,x.address,x.phone,x.mobile,x.allAddresses]),[25,32,18,29,14,32,28,44,21,21,58]);
  append("Assistiti unici",["ID ASSISTITO","NOMINATIVO","OPERATORI","N. OPERATORI","N. ACCESSI","STATO IDENTITÀ","TIPO ASSISTENZA","ULTIMO INDIRIZZO","TUTTI GLI INDIRIZZI","TELEFONI","CELLULARI"],m.patients.map(p=>[p.id,p.name,p.operators.join(" | "),p.operators.length,p.visits.length,p.status,p.categories.join(" | "),p.latestAddress,p.addresses.join(" | "),p.phones.join(" | "),p.mobiles.join(" | ")]),[18,32,42,18,14,30,30,43,60,32,32]);
  append("Accessi",["OPERATORE","DATA","ORA","ASSISTITO","TIPO ASSISTENZA","SERVIZIO","INDIRIZZO","TELEFONO","CELLULARE","ESEGUITA (MIN)","PREVISTA (MIN)","PDF ORIGINE","PAGINA"],m.visits.sort((a,b)=>compare(a.date,b.date)||compare(a.time,b.time)).map(v=>[v.operator,v.date,v.time,v.patient,v.category,v.service,v.address,v.phone,v.mobile,v.performed??"Non indicata",v.planned??"Non indicata",v.fileName,v.page]),[28,16,10,31,26,20,45,20,20,20,20,46,12]);
  const reviews=m.warnings.map(w=>["IDENTITÀ DA VERIFICARE",w.name,"",w.rows,w.addresses.join(" | "),w.phones.join(" | "),"Confermare persona o separare"]);
  for(const [k,d] of state.review)reviews.push(["DECISIONE MANUALE",k,"", "", "", "",d==="approve"?"Stessa persona confermata":"Separazione confermata"]);
  for(const [a,b] of state.aliases)reviews.push(["ABBINAMENTO MANUALE",`${a} / ${b}`,"","","","","Stessa persona: grafie diverse"]);
  for(const s of state.sources)for(const issue of s.warnings)reviews.push(["LETTURA PDF",s.fileName,"","","","",issue]);
  for(const hint of m.suggestions)if(!state.aliases.some(([a,b])=>(a===hint.a&&b===hint.b)||(a===hint.b&&b===hint.a)))reviews.push(["POSSIBILE ABBINAMENTO",`${hint.a} / ${hint.b}`,"","","","",hint.reason]);
  append("Verifiche",["TIPO","NOMINATIVO / FILE","OPERATORE","ACCESSI","INDIRIZZI","TELEFONI","NOTA"],reviews,[28,44,27,13,56,35,75]);
  append("Duplicati",["OPERATORE","ASSISTITO","DATA","ORA","PDF MANTENUTO","PDF NON CONTEGGIATO","MOTIVO"],m.duplicates.map(d=>[d.operator,d.patient,d.date,d.time,d.kept,d.skipped,d.kind]),[27,34,16,10,46,46,45]);
  append("Riepilogo",["INDICATORE","VALORE"],[
    ["File PDF importati",state.sources.length],["Operatori distinti",unique(m.relationships.map(x=>x.operator)).length],
    ["Assistiti distinti (identità provvisorie)",m.patients.length],["Abbinamenti operatore-assistito",m.relationships.length],
    ["Accessi unici",m.visits.length],["Accessi sovrapposti esclusi",m.duplicates.length],
    ["Casi di identità ancora da verificare",m.warnings.length],["Pagine/estrazioni da controllare",state.sources.reduce((n,s)=>n+s.warnings.length,0)],
    ["Metodo","Identità provvisorie da nominativo; conflitti da verificare manualmente"],
    ["Privacy","Elaborazione locale. Il file Excel contiene dati potenzialmente sanitari: proteggere e condividere soltanto se autorizzati."],
    ["Origine","PDF testuali nel formato Agenda per Operatore: confrontare sempre con il PDF originale."]],[48,110]);
  const name=`XAVERT-Agenda-Assistiti-${new Date().toISOString().slice(0,10)}.xlsx`;
  try{const bytes=window.XLSX.write(wb,{bookType:"xlsx",type:"array",compression:true});downloadBytes(name,bytes,"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");status(`Excel creato: ${m.patients.length} assistiti, ${m.relationships.length} abbinamenti e ${m.visits.length} accessi unici.`,"success");}
  catch(e){status(`Esportazione Excel non riuscita: ${e.message}`,"error");}
}
function saveJSON(){
  if(!state.sources.length)return;
  const data={format:"xavert-agenda-session",version:1,created:new Date().toISOString(),sources:state.sources,review:[...state.review],aliases:state.aliases};
  downloadText(`XAVERT-Agenda-Sessione-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(data,null,2),"application/json");
  status("Sessione JSON salvata localmente. Contiene dati potenzialmente sanitari: custodiscila come un archivio riservato.","success");
}
function downloadBytes(name,data,mime){const url=URL.createObjectURL(new Blob([data],{type:mime}));const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);}
function downloadText(name,data,mime){downloadBytes(name,data,mime); }
async function loadJSON(file){
  if(state.busy)return;try{
    if(file.size>MAX_SESSION_BYTES||!file.name.toLowerCase().endsWith(".json"))throw Error("Sessione JSON non valida o superiore a 12 MB.");
    const parsed=JSON.parse(await file.text());
    if(parsed?.format!=="xavert-agenda-session"||parsed?.version!==1||!Array.isArray(parsed.sources)||parsed.sources.length>MAX_FILES)throw Error("Formato della sessione non riconosciuto.");
    const sources=parsed.sources.map(s=>{
      if(typeof s.id!=="string"||typeof s.fileName!=="string"||typeof s.operator!=="string"||!Array.isArray(s.visits)||s.visits.length>10000||!Array.isArray(s.warnings))throw Error("Dati della sessione non validi.");
      return {id:s.id.slice(0,140),fileName:s.fileName.slice(0,220),operator:s.operator.slice(0,90),warnings:s.warnings.slice(0,300).map(x=>String(x).slice(0,400)),visits:s.visits.map(v=>{
        if(!v||typeof v.patient!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v.date)||!/^\d{2}:\d{2}$/.test(v.time))throw Error("Una riga della sessione è danneggiata.");
        const day=new Date(v.date+"T00:00:00Z");
        if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0,10)!==v.date ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.time)) throw Error("Data o orario non valido nella sessione.");
        const out={};for(const k of ["date","time","patient","category","service","address","phone","mobile","fileName"] )out[k]=String(v[k]??"").slice(0,550);
        out.page=Number.isInteger(v.page)?v.page:0;out.performed=Number.isFinite(v.performed)?v.performed:null;out.planned=Number.isFinite(v.planned)?v.planned:null;return out;
      })};
    });
    if (new Set(sources.map(source=>source.id)).size!==sources.length)
      throw Error("La sessione contiene identificativi PDF duplicati.");
    const decisionPairs=Array.isArray(parsed.review)?parsed.review.filter(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==="string"&&["approve","split"].includes(x[1])):[];
    const aliases=Array.isArray(parsed.aliases)?parsed.aliases.filter(x=>Array.isArray(x)&&x.length===2&&x.every(y=>typeof y==="string"&&y.length<=150)).slice(0,300):[];
    if(state.sources.length && !confirm("Caricare la sessione salvata sostituendo i PDF attuali?"))return;
    state.sources=sources;state.review=new Map(decisionPairs);state.aliases=aliases;state.search="";$("search").value="";
    render();status(`Sessione ripristinata: ${sources.length} PDF. Controlla gli abbinamenti prima di esportare.`,"success");
  }catch(e){status(`Impossibile ripristinare: ${e.message}`,"error");}
}
function init(){
  $("choose-files").addEventListener("click",e=>{e.stopPropagation();$("pdf-files").click()});
  $("pdf-files").addEventListener("change",e=>{importPDFs(e.target.files);e.target.value=""});
  const drop=$("drop-zone");
  for(const name of ["dragenter","dragover"])drop.addEventListener(name,e=>{e.preventDefault();drop.classList.add("dragover")});
  for(const name of ["dragleave","drop"])drop.addEventListener(name,e=>{e.preventDefault();drop.classList.remove("dragover")});
  drop.addEventListener("drop",e=>importPDFs(e.dataTransfer?.files));
  drop.addEventListener("click",e=>{if(e.target===drop||e.target.closest(".agenda-upload-icon")||e.target.tagName==="STRONG")$("pdf-files").click()});
  $("source-list").addEventListener("change",e=>{const el=e.target.closest("[data-source-id]");if(!el)return;const s=state.sources.find(s=>s.id===el.dataset.sourceId);if(!s)return;const next=String(el.value).trim().replace(/\s+/g," ").toUpperCase();s.operator=next||"OPERATORE DA VERIFICARE";state.review.clear();render();});
  $("source-list").addEventListener("click",e=>{const b=e.target.closest("[data-remove-id]");if(!b)return;state.sources=state.sources.filter(s=>s.id!==b.dataset.removeId);state.review.clear();render();status("PDF rimosso dalla memoria della sessione.","success")});
  $("review-list").addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(!b)return;const key=b.dataset.review;if(b.dataset.action==="reset")state.review.delete(key);else state.review.set(key,b.dataset.action);render()});
  $("manual-merge").addEventListener("click",()=>{const a=$("manual-a").value,b=$("manual-b").value;
    if(!a||!b||a===b){status("Seleziona due nominativi diversi da confrontare.","error");return;}
    if(state.aliases.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a))){status("Abbinamento già inserito.","error");return;}
    if(!confirm(`Confermi che «${a}» e «${b}» identificano la STESSA persona? Questa scelta modifica il conteggio degli assistiti.`))return;
    state.aliases.push([a,b]);state.review.clear();render();status("Nominativi collegati. Verifica anche eventuali differenze di indirizzo/telefono.","success");
  });
  $("alias-list").addEventListener("click",e=>{const b=e.target.closest("[data-unalias]");if(!b)return;state.aliases.splice(Number(b.dataset.unalias),1);state.review.clear();render()});
  $("suggestions-list").addEventListener("click",e=>{const b=e.target.closest("[data-suggest-a]");if(!b)return;$("manual-a").value=b.dataset.suggestA;$("manual-b").value=b.dataset.suggestB;$("manual-merge").focus()});
  for(const [id,view] of [["tab-operator","byOperator"],["tab-patients","patients"],["tab-visits","visits"]])$(id).addEventListener("click",()=>{state.currentView=view;renderTable(displayedModel)});
  $("search").addEventListener("input",e=>{state.search=e.target.value;renderTable(displayedModel)});
  $("operator-filter").addEventListener("change",()=>renderTable(displayedModel));
  $("export-xlsx").addEventListener("click",exportExcel);
  $("save-json").addEventListener("click",saveJSON);
  $("session-file").addEventListener("change",e=>{const f=e.target.files?.[0];if(f)loadJSON(f);e.target.value=""});
  $("reset").addEventListener("click",()=>{if(!confirm("Vuoi eliminare tutti i dati e le decisioni dalla memoria di questa pagina?"))return;state.sources=[];state.review.clear();state.aliases=[];state.search="";$("search").value="";render();status("Sessione svuotata. Nessun dato conservato da questo strumento.","success")});
  render();
}
if(typeof document!=="undefined"){
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
}
export {state,model,exportExcel};
