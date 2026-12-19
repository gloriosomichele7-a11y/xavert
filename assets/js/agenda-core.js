/* XAVERT Agenda Toolkit — pure parsing/matching engine. No network or storage. */
export const normalizeName = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const normalizeAddress = value => normalizeName(value).replace(/\bN\s+(\d)\b/g,"N $1");
const normalizePhone = value => String(value ?? "").replace(/\D/g, "");
const unique = arr => [...new Set(arr.filter(x => x !== null && x !== undefined && String(x).trim()))];
const compare = (a,b) => String(a).localeCompare(String(b),"it",{numeric:true,sensitivity:"base"});
const formatDate = iso => /^(\d{4})-(\d{2})-(\d{2})$/.test(iso||"") ? `${iso.slice(8,10)}/${iso.slice(5,7)}/${iso.slice(0,4)}` : (iso||"");
const blank = "Non rilevato";
export { formatDate, normalizePhone, unique, compare };

// Expected input: PDF.js TextContent.items (str, transform) and PDF page height.
// Works on columnar, searchable 'Agenda per Operatore' PDFs; never guesses scanned text.
export function parseAgendaTextItems(textItems, pageHeight, fileName="agenda.pdf", pageNumber=1, sourceId="") {
  const items = (textItems || []).filter(t => t && t.str && t.transform && Number.isFinite(Number(t.transform[4])) && Number.isFinite(Number(t.transform[5])))
    .map(t=>({x:Number(t.transform[4]),y:pageHeight-Number(t.transform[5]),s:String(t.str).trim()})).filter(t=>t.s);
  if(!items.length) return {visits:[],operator:"",warnings:[`Pagina ${pageNumber}: nessun testo selezionabile. Un PDF scannerizzato richiede OCR.`]};
  const allText=items.map(x=>x.s).join(" ");
  // Summary pages sometimes contain only totals and must be skipped quietly.
  const range=allText.match(/Agenda\s+per\s+Operatore\s+Dal\s+(\d{2})\/(\d{2})\/(20\d{2})\s+Al\s+(\d{2})\/(\d{2})\/(20\d{2})/i);
  const yearFallback=allText.match(/(?:Dal|Al)\s+\d{2}\/\d{2}\/(20\d{2})/i);
  const baseYear=Number(range?.[3] || yearFallback?.[1] || 0);
  const headers=[];
  const headItems=items.filter(x=>x.y<150).sort((a,b)=>a.y-b.y || a.x-b.x);
  const lines=[];
  for(const item of headItems){
    const found=lines.find(l=>Math.abs(l.y-item.y)<3.2);
    if(found) found.fragments.push(item);else lines.push({y:item.y,fragments:[item]});
  }
  for(const line of lines){
    const parts=line.fragments.sort((a,b)=>a.x-b.x);
    for(let i=0;i<parts.length;i++){
      const joined=parts.slice(i,i+3).map(p=>p.s).join(" ");
      const m=joined.match(/^(?:Lun|Mar|Mer|Gio|Ven|Sab|Dom)\s+(\d{2})\/(\d{2})\b/i);
      if(!m) continue;
      let year=baseYear;
      if(range && Number(m[2]) < Number(range[2]) && Number(range[5]) < Number(range[2])) year=Number(range[6]);
      headers.push({x:parts[i].x,y:line.y,date:`${year}-${m[2]}-${m[1]}`});
    }
  }
  headers.sort((a,b)=>a.x-b.x);
  const uniqueHeaders=[];headers.forEach(h=>{if(!uniqueHeaders.some(d=>Math.abs(d.x-h.x)<12))uniqueHeaders.push(h)});
  if(!uniqueHeaders.length){
    if(/Totale\s*\(Ore\)|Pagina\s+\d+\s*\/\s*\d+/i.test(allText))
      return {visits:[],operator:"",warnings:[]};
    return {visits:[],operator:"",warnings:[`Pagina ${pageNumber}: colonne dei giorni non riconosciute; formato da verificare.`]};
  }
  if(!baseYear) return {visits:[],operator:"",warnings:[`Pagina ${pageNumber}: anno dell'agenda non rilevato.`]};
  const firstX=uniqueHeaders[0].x;
  const opItems=items.filter(x=>x.x<firstX-12&&x.y>uniqueHeaders[0].y+10&&x.y<uniqueHeaders[0].y+70)
    .sort((a,b)=>a.y-b.y).map(x=>x.s).filter(x=>/^[A-ZÀ-Ú'\s-]{2,}$/.test(x));
  const operator=opItems.slice(0,3).join(" ").replace(/\s+/g," ").trim();
  const visits=[],warnings=[];
  for(let ci=0;ci<uniqueHeaders.length;ci++){
    const h=uniqueHeaders[ci];
    const rightEdge=ci+1<uniqueHeaders.length ? uniqueHeaders[ci+1].x-6 :
      (uniqueHeaders.length>1 ? h.x+(h.x-uniqueHeaders[ci-1].x)-7 : pageHeight*1.1);
    const fragments=items.filter(x=>x.x>=h.x-5&&x.x<rightEdge&&x.y>h.y+11&&x.y<pageHeight-25)
      .sort((a,b)=>a.y-b.y||a.x-b.x);
    const rows=[];
    for(const f of fragments){const prev=rows.at(-1);if(prev&&Math.abs(prev.y-f.y)<=3.1)prev.parts.push(f);else rows.push({y:f.y,parts:[f]});}
    const ordered=rows.map(l=>l.parts.sort((a,b)=>a.x-b.x).map(x=>x.s).join(" ").replace(/\s+/g," ").trim());
    let block=[];
    const flush=()=>{
      if(!block.length)return;
      const raw=block.join(" ").replace(/\s+/g," ").trim();block=[];
      const m=raw.match(/^(\d{2}:\d{2})\s+([^:]+?)\s*:\s*(.+)$/);
      if(!m){warnings.push(`Pagina ${pageNumber}, ${formatDate(h.date)}: accesso non riconosciuto (${raw.slice(0,60)}).`);return;}
      const [,time,patient,rest]=m;
      if(!/^[A-ZÀ-Ú][\p{L}\s'’.-]+$/u.test(patient.trim())){warnings.push(`Pagina ${pageNumber}: nominativo incerto (${patient}).`);return;}
      const care=rest.match(/^(.+?)\s+ACCESSO\s+OSS\b/i);
      const address=rest.match(/\bRes:\s*(.*?)(?=,?\s*(?:Tel|Cel):|$)/i);
      const tel=rest.match(/\bTel:\s*([\d\s/+-]+?)(?=,?\s*Cel:|$)/i);
      const cel=rest.match(/\bCel:\s*([\d\s/+-]+?)(?=,?\s*Tel:|$)/i);
      const service=rest.match(/\bServizio:\s*(.*?),\s*Res:/i);
      const performed=rest.match(/\bEseguita:\s*(\d+)/i);
      const planned=rest.match(/\bPrevista:\s*(\d+)/i);
      visits.push({fileName,page:pageNumber,sourceId,date:h.date,time,patient:patient.trim(),
        category:care?care[1].trim().replace(/\.$/,""):blank,service:service?service[1].trim():"",
        address:address?address[1].trim().replace(/[,\s]+$/,""):"",
        phone:tel?tel[1].trim().replace(/[,\s]+$/,""):"",mobile:cel?cel[1].trim().replace(/[,\s]+$/,""):"",
        performed:performed?Number(performed[1]):null,planned:planned?Number(planned[1]):null});
    };
    for(const line of ordered){
      if(/^\d{2}:\d{2}\s+/.test(line)){flush();block=[line];}
      else if(/^Totale\s+(Eseguito|Pianificato)/i.test(line))flush();
      else if(block.length)block.push(line);
    }
    flush();
  }
  return {visits,operator,warnings};
}

// Two agenda files may cover overlapping days. Keep the most complete observation,
// never double-count the same operator/patient/date/time/service slot.
export function dedupeVisits(input){
  const bySlot=new Map(),duplicates=[];
  const completeness=v=>[v.address,v.phone,v.mobile,v.service,v.category].filter(Boolean).length + (v.performed!=null?2:0)+(v.planned!=null?1:0);
  for(const v of input){
    const key=[normalizeName(v.operator),v.date,v.time,normalizeName(v.patient),normalizeName(v.category),normalizeName(v.service)].join("|");
    if(!bySlot.has(key)){bySlot.set(key,v);continue;}
    const prev=bySlot.get(key),better=completeness(v)>completeness(prev)?v:prev;
    bySlot.set(key,better);
    duplicates.push({operator:v.operator,patient:v.patient,date:v.date,time:v.time,
      kept:better.fileName,skipped:(better===v?prev:v).fileName,kind:"Accesso sovrapposto in più agende"});
  }
  return {visits:[...bySlot.values()],duplicates};
}

function levenshtein(a,b){
  if(a===b)return 0;let previous=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++) {let next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));previous=next;}
  return previous[b.length];
}
const visitPhones = v => unique([v.phone,v.mobile].map(normalizePhone));
function intersects(a, b) {
  if (a.size > b.size) return intersects(b, a);
  for (const value of a) if (b.has(value)) return true;
  return false;
}

export function suggestAliases(visits) {
  const names = new Map();
  for (const visit of visits) {
    const key = normalizeName(visit.patient);
    if (!names.has(key)) names.set(key, { phones: new Set(), addresses: new Set() });
    if (names.size > 900) return [];
    const profile = names.get(key);
    for (const phone of visitPhones(visit)) {
      if (phone.length >= 6) profile.phones.add(phone);
    }
    if (visit.address) profile.addresses.add(normalizeAddress(visit.address));
  }
  const keys = [...names.keys()].sort(compare);
  const suggestions = [];
  for (let i = 0; i < keys.length; i++) {
    const a = keys[i], left = names.get(a);
    for (let j = i + 1; j < keys.length; j++) {
      const b = keys[j], right = names.get(b);
      let reason;
      if (intersects(left.phones, right.phones)) reason = "Recapito coincidente";
      else if (intersects(left.addresses, right.addresses)) reason = "Indirizzo coincidente";
      else {
        const length = Math.min(a.length, b.length);
        const threshold = Math.max(1, Math.floor(length * 0.13));
        if (length <= 7 || Math.abs(a.length - b.length) > threshold ||
            levenshtein(a, b) > threshold) continue;
        reason = "Nominativo simile";
      }
      suggestions.push({a, b, reason});
      if (suggestions.length === 100) return suggestions;
    }
  }
  return suggestions;
}

function makeClusters(rows){
  // Respect an explicit split even when a family shares the same phone/address.
  // Group only identical observation profiles, not inferred relationships.
  const map=new Map();
  for(const v of rows){
    const key=[normalizeName(v.patient),normalizeAddress(v.address),normalizePhone(v.phone),normalizePhone(v.mobile)].join("|");
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(v);
  }
  return [...map.values()];
}

// Manual aliases use pairs of normalized name keys; identity is never inferred
// solely from a phone/address. Same normalized name is provisional, not verified.
export function buildModel(input, decisions=new Map(), manualAliases=[]){
  const {visits,duplicates}=dedupeVisits(input);
  const byName=new Map();for(const v of visits){const k=normalizeName(v.patient);if(!k)continue;if(!byName.has(k))byName.set(k,[]);byName.get(k).push(v)}
  const keys=[...byName.keys()].sort(compare),parent=new Map(keys.map(k=>[k,k]));
  const find=k=>{const p=parent.get(k);return p===k?k:(parent.set(k,find(p)),parent.get(k))};
  for(const [a,b] of manualAliases){if(parent.has(a)&&parent.has(b)&&a!==b)parent.set(find(a),find(b));}
  const byRoot=new Map();for(const k of keys){const root=find(k);if(!byRoot.has(root))byRoot.set(root,[]);byRoot.get(root).push(k)}
  const patients=[],warnings=[];
  for(const nameKeys of [...byRoot.values()].sort((a,b)=>compare(a[0],b[0]))){
    const rows=nameKeys.flatMap(k=>byName.get(k));
    const addressVariants=unique(rows.map(r=>normalizeAddress(r.address)));
    const phoneVariants=unique(rows.map(r=>normalizePhone(r.phone)));
    const mobileVariants=unique(rows.map(r=>normalizePhone(r.mobile)));
    // Tel and Cel are two legitimate fields: their difference alone is not a conflict.
    const conflict=addressVariants.length>1||phoneVariants.length>1||mobileVariants.length>1||nameKeys.length>1;
    const reviewKey=nameKeys.join("|");const decision=decisions instanceof Map ? decisions.get(reviewKey):decisions[reviewKey];
    if(conflict&&decision!=="approve"&&decision!=="split") warnings.push({key:reviewKey,name:nameKeys.join(" / "),rows:rows.length,
      addresses:unique(rows.map(r=>r.address)),phones:unique(rows.flatMap(r=>[r.phone,r.mobile])),names:unique(rows.map(r=>r.patient))});
    const groups=conflict&&decision==="split"?makeClusters(rows):[rows];
    for(let gi=0;gi<groups.length;gi++){
      const group=groups[gi].slice().sort((a,b)=>compare(a.date,b.date)||compare(a.time,b.time));
      const latest=group.at(-1),operators=unique(group.map(v=>v.operator)).sort(compare);
      const newestWith=field=>group.slice().reverse().find(v=>v[field])?.[field]||"";
      const patient={id:"",name:group[0].patient,nameKeys,reviewKey,visits:group,operators,
        categories:unique(group.map(v=>v.category)),addresses:unique(group.map(v=>v.address)),phones:unique(group.map(v=>v.phone)),mobiles:unique(group.map(v=>v.mobile)),
        latestAddress:newestWith("address"),latestPhone:newestWith("phone"),latestMobile:newestWith("mobile"),
        status:conflict?(decision==="approve"?"Unione confermata":decision==="split"?"Separazione manuale":"IDENTITÀ DA VERIFICARE"):"Raggruppato per nominativo"};
      patients.push(patient);
    }
  }
  patients.sort((a,b)=>compare(a.name,b.name)||compare(a.latestAddress,b.latestAddress));
  patients.forEach((p,i)=>{p.id=`AS-${String(i+1).padStart(4,"0")}`});
  const relationships=[];
  for(const p of patients)for(const operator of p.operators){
    const rows=p.visits.filter(v=>v.operator===operator);
    relationships.push({patientId:p.id,operator,patient:p.name,category:unique(rows.map(v=>v.category)).join(" | "),visits:rows.length,
      days:unique(rows.map(v=>v.date)).sort().map(formatDate).join(", "),address:p.latestAddress,phone:p.latestPhone,mobile:p.latestMobile,
      allAddresses:p.addresses.join(" | "),status:p.status});
  }
  relationships.sort((a,b)=>compare(a.operator,b.operator)||compare(a.patient,b.patient));
  return {visits,duplicates,patients,relationships,warnings,suggestions:suggestAliases(visits)};
}
