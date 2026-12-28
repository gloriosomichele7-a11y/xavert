"use strict";
(() => {
  const id = name=>document.getElementById(name);
  const el = name=>id("compare"+name);
  const sides=["old","new"];
  const statuses=["Added","Missing","Modified","Identical","Duplicate","Missing key"];
  const node=(tag,text)=>{
    const n=document.createElement(tag);
    n.textContent=text;
    return n;
  };
  let worker, timer, page, debounce;
  function reset(clear=true) {
    clearTimeout(timer);
    clearTimeout(debounce);
    worker?.terminate();
    worker=null;
    el("Controls").disabled=false;
    el("Reset").textContent="Reset comparison";
    el("Message").textContent="";
    for (const name of ["Sheets","Setup","Results"]) el(name).hidden=true;
    for (const name of ["Map","Body","Head","Stats","Sort"]) el(name).replaceChildren();
    for (const side of sides) {
      id(side+"Sheet").replaceChildren();
      if (clear) {
        id(side+"File").value="";
        id(side+"Header").checked=true;
      }
    }
    if (clear) {
      el("Fold").checked=el("Space").checked=false;
      el("Tol").value="0";
      el("Search").value="";
    }
  }
  function request(op,data,done) {
    clearTimeout(debounce);
    const restoreSearch=document.activeElement===el("Search");
    el("Controls").disabled=true;
    el("Reset").textContent="Cancel comparison";
    el("Message").textContent="Processing locally…";
    function finish(error) {
      clearTimeout(timer);
      el("Controls").disabled=false;
      el("Reset").textContent="Reset comparison";
      el("Message").textContent=error||"";
      if (restoreSearch) el("Search").focus({preventScroll:true});
    }
    function fail() {
      reset(false);
      finish("Processing stopped. Try smaller files or reload the page.");
    }
    try {
      worker??=new Worker("../assets/js/compare-worker.js");
      timer=setTimeout(fail,60000);
      const active = worker;
      worker.onerror=()=>{ if (active === worker) fail(); };
      worker.onmessage=({data})=>{
        if (active !== worker) return;
        finish(data.error);
        if (data.error) {
          if (op !== "export") el("Results").hidden=true;
          return;
        }
        done(data);
      };
      worker.postMessage({op,...data});
    } catch { fail(); }
  }
  el("Reset").onclick=()=>reset();
  sides.forEach(side=>id(side+"File").onchange=()=>reset(false));
  el("Open").onclick=()=>{
    reset(false);
    const files=sides.map(side=>id(side+"File").files[0]);
    if (!files.every(Boolean)) {
      el("Message").textContent="Choose both files first.";
      return;
    }
    request("open",{files},({names})=>{
      names.forEach((list,i)=>id(sides[i]+"Sheet").replaceChildren(...list.map(n=>new Option(n))));
      el("Sheets").hidden=false;
      setup();
    });
  };
  el("Sheets").onchange=setup;
  function setup() {
    el("Setup").hidden=el("Results").hidden=true;
    request("sheet",{
      index:sides.map(s=>id(s+"Sheet").selectedIndex),
      header:sides.map(s=>id(s+"Header").checked)
    },({columns:[left,right],counts})=>{
      el("Setup").hidden=false;
      el("Counts").textContent=counts[0]+" previous rows · "+counts[1]+" new rows";
      const title=(v,i)=>XLSX.utils.encode_col(i)+"  "+v.slice(0,100);
      const clean=list=>list.map(v=>v.trim().toLowerCase());
      const a=clean(left), b=clean(right);
      el("Map").replaceChildren(...left.map((name,i)=>{
        const tr=node("tr","");
        const key=node("input","");
        key.type="checkbox";
        key.setAttribute("aria-label","Key "+title(name,i));
        const select=node("select","");
        select.setAttribute("aria-label","Match "+title(name,i));
        select.add(new Option("Skip","-1"));
        right.forEach((v,j)=>select.add(new Option(title(v,j),j)));
        const j=b.indexOf(a[i]);
        if (a[i] && a.indexOf(a[i])===a.lastIndexOf(a[i]) && j>=0 && j===b.lastIndexOf(a[i])) select.value=j;
        else if (!a[i] && b[i]==="") select.value=i;
        for (const child of [key,title(name,i),select]) {
          const td=node("td","");
          td.append(child);
          tr.append(td);
        }
        return tr;
      }));
    });
  }
  el("Setup").oninput=()=>{el("Results").hidden=true; clearTimeout(debounce);};
  el("Run").onclick=()=>{
    const pairs=Array.from(el("Map").rows,(row,a)=>({
      a,b:+row.querySelector("select").value,key:row.querySelector("input").checked
    })).filter(p=>p.b>=0||p.key);
    if (new Set(pairs.map(p=>p.b)).size!==pairs.length) {
      el("Message").textContent="Map each new column only once.";
      return;
    }
    request("compare",{pairs,fold:el("Fold").checked,space:el("Space").checked,tol:el("Tol").valueAsNumber},
      ({stats,headings})=>{
        el("Status").replaceChildren(new Option("All",""),...statuses.map(s=>new Option(s)));
        el("Stats").replaceChildren(...statuses.map(s=>{
          const button=node("button",s+" · "+(stats[s]||0));
          button.onclick=()=>{el("Status").value=s;filter();};
          return button;
        }));
        const tr=node("tr","");
        tr.append(...headings.map(h=>node("th",h)));
        el("Head").replaceChildren(tr);
        el("Sort").replaceChildren(...headings.map(h=>new Option(h)));
        el("Search").value="";
        el("Desc").checked=false;
        el("Scope").selectedIndex=0;
        filter();
      });
  };
  function render({total,rows}) {
    el("Csv").disabled=el("Xlsx").disabled=false;
    el("Results").hidden=false;
    el("Body").replaceChildren(...rows.map(([values,changes])=>{
      const tr=node("tr","");
      values.forEach((v,i)=>{
        const td=node("td",v);
        if (changes.includes(Math.floor((i-4)/3))) td.className="changed";
        tr.append(td);
      });
      return tr;
    }));
    el("Page").textContent=total ? (page*50+1)+"–"+(page*50+rows.length)+" of "+total : "No results";
    el("Prev").disabled=!page;
    el("Next").disabled=(page+1)*50>=total;
    el("Body").closest(".scroll").scrollTop=0;
  }
  function filter() {
    page=0;
    request("filter",{status:el("Status").value,q:el("Search").value,
      col:el("Sort").selectedIndex,desc:el("Desc").checked},render);
  }
  for (const name of ["Status","Sort","Desc"]) el(name).onchange=filter;
  el("Search").oninput=()=>{
    clearTimeout(debounce);
    for (const name of ["Csv","Xlsx","Next","Prev"]) el(name).disabled=true;
    debounce=setTimeout(filter,350);
  };
  for (const [name,step] of [["Next",1],["Prev",-1]])
    el(name).onclick=()=>request("page",{page:page+=step},render);
  for (const format of ["Csv","Xlsx"]) el(format).onclick=()=>{
    request("export",{format:format.toLowerCase(),all:el("Scope").value==="all"},({blob})=>{
      if (!window.downloadFile("spreadsheet-compare."+format.toLowerCase(), blob))
        el("Message").textContent="Download failed. Try again.";
    });
  };
})();
