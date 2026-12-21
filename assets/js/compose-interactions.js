"use strict";
// Geometry stays in millimetres. DOM overlays and zoom never enter the export pipeline.
window.createComposeInteractions = function({canvas,controls,state,restore,bounds,validate,refresh,draw,point,status}) {
  const $=id=>document.getElementById(id);
  const board=canvas.closest(".xe-board"), paper=canvas.parentElement, box=$("xeBox");
  const past=[], future=[];
  let zoom=null, pan=null, gesture=null, moving=false;
  let formatName=$("cpFormat").value;
  const snapshot=()=>{
    const s=state();
    return {width:s.width,height:s.height,sheets:s.sheets,sheet:s.sheet,index:s.items.indexOf(s.current),
      format:formatName,items:s.items.map(i=>({...i}))};
  };
  function buttons(){
    $("xeUndo").disabled=!past.length;
    $("xeRedo").disabled=!future.length;
  }
  function record(before){
    if (!before) return;
    const s=state();
    if(before.width===s.width && before.height===s.height && before.sheets===s.sheets &&
      before.items.length===s.items.length && before.items.every((i,n)=>Object.keys(i).every(k=>i[k]===s.items[n][k]))) return;
    past.push(before);
    if(past.length>50)past.shift();
    future.length=0;
    buttons();
  }
  function reset(){
    past.length=future.length=0;
    buttons();
  }
  function history(from,to){
    if(controls.disabled || !from.length || gesture || moving)return;
    to.push(snapshot());
    restore(from.pop());
    buttons();
    status(from===past?"Change undone.":"Change restored.");
  }
  $("xeUndo").onclick=()=>history(past,future);
  $("xeRedo").onclick=()=>history(future,past);
  document.addEventListener("keydown",event=>{
    if($("composeTool").hidden || !(event.ctrlKey||event.metaKey) ||
      event.target.closest("input,textarea,[contenteditable=true]"))return;
    const k=event.key.toLowerCase();
    if(k!=="z" && k!=="y")return;
    event.preventDefault();
    if(k==="y" || event.shiftKey)history(future,past);
    else history(past,future);
  });
  const units={Width:"width",Height:"height",X:"x",Y:"y",W:"w",H:"h",Angle:"angle",L:"l",R:"r",T:"t",B:"b"};
  function format(){
    const s=state();
    for(const [id,key] of Object.entries(units)){
      const input=$("cp"+id), value=key in s?s[key]:s.current?.[key];
      input.value=value==null?"":document.activeElement===input?String(value):value.toFixed(2);
    }
  }
  for(const id of Object.keys(units)){
    const input=$("cp"+id);
    input.addEventListener("focus",format);
    input.addEventListener("blur",()=>queueMicrotask(format));
  }

  const px=96/25.4;
  function size(){
    const {width,height}=state();
    board.style.overflow=zoom===null?"hidden":"auto";
    const fit=Math.min((board.clientWidth-48)/width,(board.clientHeight-58)/height);
    if(fit<=0)return;
    const ratio=zoom===null?fit:zoom*px;
    paper.style.width=width*ratio+"px";
    paper.style.height=height*ratio+"px";
    $("xeScale").textContent=Math.round(ratio/px*100)+"%";
  }
  new ResizeObserver(size).observe(board);
  function magnify(value){
    const r=paper.getBoundingClientRect(), b=board.getBoundingClientRect();
    const x=(b.left+b.width/2-r.left)/r.width,y=(b.top+b.height/2-r.top)/r.height;
    zoom=value;
    size();
    const next=paper.getBoundingClientRect();
    board.scrollLeft+=next.left+next.width*x-b.left-b.width/2;
    board.scrollTop+=next.top+next.height*y-b.top-b.height/2;
  }
  const step=f=>magnify(Math.min(5,Math.max(.025,(zoom??paper.getBoundingClientRect().width/state().width/px)*f)));
  $("xePlus").onclick=()=>step(1.25);
  $("xeMinus").onclick=()=>step(.8);
  $("xeActual").onclick=()=>magnify(1);
  $("xeFit").onclick=()=>magnify(null);
  $("xePan").onclick=()=>{
    const enabled=board.classList.toggle("xe-panning");
    $("xePan").setAttribute("aria-pressed",String(enabled));
    canvas.focus({preventScroll:true});
  };
  board.addEventListener("pointerdown",e=>{
    if(!board.classList.contains("xe-panning") || controls.disabled || !e.isPrimary)return;
    e.stopPropagation();
    board.setPointerCapture(e.pointerId);
    pan={id:e.pointerId,x:e.clientX+board.scrollLeft,y:e.clientY+board.scrollTop};
  },true);
  board.onpointermove=e=>{
    if(pan?.id!==e.pointerId)return;
    board.scrollLeft=pan.x-e.clientX;
    board.scrollTop=pan.y-e.clientY;
  };
  board.onlostpointercapture=()=>{pan=null;};
  function edges(i){
    const [w,h]=bounds(i), x=i.x+i.w/2,y=i.y+i.h/2;
    return [[x-w/2,x,x+w/2],[y-h/2,y,y+h/2]];
  }
  function render(){
    formatName=$("cpFormat").value;
    const {current:i,width,height,items}=state();
    size();
    box.hidden=!i;
    if(i){
      Object.assign(box.style,{left:i.x/width*100+"%",top:i.y/height*100+"%",width:i.w/width*100+"%",
        height:i.h/height*100+"%",transform:"rotate("+i.angle+"deg)"});
    }
    const clipped=items.flatMap((it,n)=>{
      const [x,y]=edges(it);
      return x[0]<-1e-7||x[2]>width+1e-7||y[0]<-1e-7||y[2]>height+1e-7?[n+1]:[];
    });
    const warning=$("xeWarning");
    warning.hidden=!clipped.length;
    const message=clipped.length?"Items outside the sheet will be clipped on download. Check item numbers "+clipped.slice(0,6).join(", ")+(clipped.length>6?"…":""):"";
    if(warning.textContent!==message)warning.textContent=message;
  }
  function hideGuides(){
    $("xeVertical").hidden=$("xeHorizontal").hidden=true;
    moving=false;
  }
  function snap(event){
    hideGuides();
    moving=true;
    if(!$("xeSnap").checked || event.altKey)return;
    const {current:i,items,width,height,sheet}=state();
    const others=items.filter(o=>o!==i && o.sheet===sheet).map(edges);
    edges(i).forEach((points,axis)=>{
      const limit=axis?height:width;
      const targets=[0,limit/2,limit,...others.flatMap(o=>o[axis])];
      let best=Math.min(2,5*width/canvas.getBoundingClientRect().width),match;
      for(const a of points)for(const b of targets){
        if(Math.abs(b-a)<best){best=Math.abs(b-a);match={delta:b-a,line:b};}
      }
      if(!match)return;
      i[axis?"y":"x"]+=match.delta;
      const guide=$(axis?"xeHorizontal":"xeVertical");
      guide.style[axis?"top":"left"]=match.line/limit*100+"%";
      guide.hidden=false;
    });
  }
  function apply(next){
    try{validate(next);}catch(error){status(error.message);return;}
    Object.assign(state().current,next);
    format();
    draw();
  }
  function resize(start,handle,dx,dy){
    const sx=handle.includes("w")?-1:1, sy=handle.includes("n")?-1:1;
    const angle=start.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
    let dw=sx*(dx*c+dy*s), dh=sy*(dy*c-dx*s);
    if($("cpLock").checked){
      const f=(dw*start.w+dh*start.h)/(start.w**2+start.h**2);
      dw=f*start.w;dh=f*start.h;
    }
    return {...start,w:start.w+dw,h:start.h+dh,x:start.x+(sx*dw*c-sy*dh*s-dw)/2,
      y:start.y+(sx*dw*s+sy*dh*c-dh)/2};
  }
  box.onpointerdown=e=>{
    if(!e.target.dataset.handle || !e.isPrimary || e.button!==0 || controls.disabled)return;
    const [x,y]=point(e);
    gesture={id:e.pointerId,handle:e.target.dataset.handle,before:snapshot(),start:{...state().current},x,y};
    e.target.setPointerCapture(e.pointerId);
  };
  box.onpointermove=e=>{
    if(gesture?.id!==e.pointerId)return;
    const [x,y]=point(e),{start:i,handle,x:x0,y:y0}=gesture;
    if(Math.hypot(x-x0,y-y0)*canvas.getBoundingClientRect().width/state().width>3) gesture.moved=true;
    if(handle==="rotate"){
      if(!gesture.moved)return;
      const angle=(a,b)=>Math.atan2(b-i.y-i.h/2,a-i.x-i.w/2);
      const degrees=i.angle+(angle(x,y)-angle(x0,y0))*180/Math.PI;
      apply({...i,angle:(e.shiftKey?Math.round(degrees/15)*15:degrees)%360});
    }else apply(resize(i,handle,x-x0,y-y0));
  };
  box.onlostpointercapture=box.onpointerup=box.onpointercancel=e=>{
    if(gesture?.id!==e.pointerId)return;
    if(e.type==="pointerup" && gesture.handle==="rotate" && !gesture.moved){
      apply({...gesture.start,angle:(gesture.start.angle+90)%360});
    }
    record(gesture.before);
    gesture=null;
  };
  function keyboard(e){
    const handle=e.target.dataset.handle;
    const direction={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if(!direction || controls.disabled)return;
    e.preventDefault();
    const [x,y]=direction;
    if(board.classList.contains("xe-panning")){board.scrollBy(x*40,y*40);return;}
    const i=state().current;
    if(!i)return;
    const before=snapshot(),d=e.shiftKey ? 0.1 : 1;
    if(handle==="rotate")apply({...i,angle:(i.angle+x+y)%360});
    else if(handle)apply(resize(i,handle,x*d,y*d));
    else apply({...i,x:i.x+x*d,y:i.y+y*d});
    record(before);
  }
  canvas.onkeydown=box.onkeydown=keyboard;
  box.onclick=e=>{
    if(e.detail || !e.target.dataset.handle || !state().current)return;
    const before=snapshot(),i=state().current,h=e.target.dataset.handle;
    apply(h==="rotate"?{...i,angle:(i.angle+90)%360}:resize(i,h,h.includes("w")?-1:1,h.includes("n")?-1:1));
    record(before);
  };
  return {render,format,record,snapshot,reset,snap,hideGuides};
};
