"use strict";

function createRedactionEditor(invalidate) {
  const ui = name => document.getElementById("mark"+name);
  const canvas = ui("Canvas"), ctx = canvas.getContext("2d");
  const history=[], future=[];
  let source, drag, ready=false;
  const status = text => ui("Status").textContent=text;

  function blackout({x,y,w,h}) {
    ctx.fillStyle="#000";
    ctx.fillRect(x,y,w,h);
  }

  function paint(m) {
    const {x,y,w,h,size,type,a,b,u,v}=m;
    ctx.save();
    ctx.fillStyle=ctx.strokeStyle=m.color;
    ctx.lineWidth=Math.max(1,size/6);
    ctx.beginPath();
    if (type==="highlight") {
      ctx.globalAlpha=.4;
      ctx.fillRect(x,y,w,h);
    } else if (type==="rect") {
      ctx.strokeRect(x,y,w,h);
    } else if (type==="circle") {
      ctx.arc(x+w/2,y+h/2,Math.min(w,h)/2,0,Math.PI*2);
      ctx.stroke();
    } else if (type==="text") {
      ctx.font="bold "+size+"px sans-serif";
      ctx.textBaseline="top";
      ctx.fillText(m.text,a,b);
    } else if (type==="arrow") {
      ctx.moveTo(a,b);
      ctx.lineTo(u,v);
      const angle=Math.atan2(v-b,u-a);
      for (const t of [angle-.55,angle+.55]) {
        ctx.moveTo(u,v);
        ctx.lineTo(u-size*Math.cos(t),v-size*Math.sin(t));
      }
      ctx.stroke();
    } else {
      const tile=document.createElement("canvas");
      const factor=type==="pixel" ? Math.max(2,size) : 1;
      tile.width=Math.ceil(w/factor);
      tile.height=Math.ceil(h/factor);
      tile.getContext("2d").drawImage(canvas,x,y,w,h,0,0,tile.width,tile.height);
      ctx.rect(x,y,w,h);
      ctx.clip();
      ctx.clearRect(x,y,w,h);
      if (type==="blur") ctx.filter="blur("+Math.max(1,size/3)+"px)";
      else ctx.imageSmoothingEnabled=false;
      ctx.drawImage(tile,x,y,w,h);
      tile.width=0;
    }
    ctx.restore();
  }

  function render() {
    ready=false;
    ui("Undo").disabled=!history.length;
    ui("Redo").disabled=!future.length;
    if (!source) return;
    try {
      canvas.width=canvas.width;
      ctx.drawImage(source,0,0,canvas.width,canvas.height);
      // Remove secrets before any sampling, then keep the final mask fully opaque.
      const masks=history.filter(m=>m.type==="black");
      masks.forEach(blackout);
      history.filter(m=>m.type!=="black").forEach(paint);
      masks.forEach(blackout);
      ready=!ctx.isContextLost?.();
      status(canvas.width+" × "+canvas.height+" px · "+history.length+" marks · "+masks.length+" secure blackouts");
    } catch {
      status("Preview failed. Undo the last mark or choose a smaller image.");
    }
  }

  function add(a,b,u,v) {
    if (!source) return status("Choose an image first.");
    const type=ui("Type").value, size=ui("Size").valueAsNumber, text=ui("Text").value;
    if (history.length>=100) return status("Limit reached. Undo a mark first.");
    if (![a,b,u,v,size].every(Number.isFinite) || size<1 || size>500 ||
        Math.min(a,u,b,v)<0 || Math.max(a,u)>canvas.width || Math.max(b,v)>canvas.height)
      return status("Use coordinates inside the image and a size from 1 to 500.");
    const x=Math.floor(Math.min(a,u)), y=Math.floor(Math.min(b,v));
    const w=Math.ceil(Math.max(a,u))-x, h=Math.ceil(Math.max(b,v))-y;
    if (type==="text" ? !text.trim() : type==="arrow" ? a===u&&b===v : !w||!h)
      return status("Enter text or drag a larger area.");
    invalidate();
    history.push({a,b,u,v,x,y,w,h,type,size,text,color:ui("Color").value});
    future.length=0;
    render();
  }

  function point(e) {
    const r=canvas.getBoundingClientRect();
    return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*canvas.width,
            Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*canvas.height];
  }
  canvas.onpointerdown=e=>{
    if (ui("Pan").checked || !source || drag || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,start:point(e)};
  };
  canvas.onpointermove=e=>{
    if (drag?.id!==e.pointerId) return;
    const [a,b]=drag.start,[u,v]=point(e);
    ui("Box").hidden=false;
    Object.assign(ui("Box").style,{
      left:100*Math.min(a,u)/canvas.width+"%",top:100*Math.min(b,v)/canvas.height+"%",
      width:100*Math.abs(u-a)/canvas.width+"%",height:100*Math.abs(v-b)/canvas.height+"%"
    });
  };
  function cancel() {drag=null;ui("Box").hidden=true;}
  canvas.onlostpointercapture=canvas.onpointercancel=cancel;
  canvas.onpointerup=e=>{
    if (drag?.id!==e.pointerId) return;
    add(...drag.start,...point(e));
    cancel();
  };
  ui("Pan").onchange=()=>{
    cancel();
    canvas.style.touchAction=ui("Pan").checked ? "auto" : "none";
    canvas.style.cursor=ui("Pan").checked ? "grab" : "crosshair";
  };
  ui("Add").onclick=()=>add(...["X","Y","U","V"].map(k=>ui(k).valueAsNumber));
  ui("Zoom").onchange=()=>ui("Stage").style.width=ui("Zoom").value+"%";
  for (const [action,from,to] of [["Undo",history,future],["Redo",future,history]]) {
    ui(action).onclick=()=>{
      if (!from.length) return;
      invalidate();
      to.push(from.pop());
      render();
    };
  }
  ui("Type").querySelector('[value="blur"]').disabled=!("filter" in ctx);
  function reset() {
    cancel();
    source=null;
    history.length=future.length=0;
    canvas.width=canvas.height=0;
    canvas.hidden=true;
    ui("Pan").checked=false;
    ui("Pan").onchange();
    ui("Text").value="";
    ui("Type").value="black";
    ui("Zoom").value="100";
    ui("Zoom").onchange();
    status("Choose an image and drag to mark it, or use pixel coordinates.");
    render();
  }
  reset();
  return {
    reset,
    load(image,width,height) {
      if (source===image) return;
      source=image;
      canvas.width=width;
      canvas.height=height;
      canvas.hidden=false;
      render();
    },
    output() {
      if (!history.length || !ready || drag || ctx.isContextLost?.()) throw Error("Add and review a mark first.");
      return canvas;
    }
  };
}
