// Local vector fixture. No sample files or remote resources are required.
module.exports = async function populateEditor() {
  const {PDFDocument,rgb} = await window.loadToolLibrary("PDFLib");
  const pdf = await PDFDocument.create();
  const colors = [[.1,.24,.46],[.05,.37,.36],[.66,.25,.16],[.27,.23,.47],[.1,.32,.5]];
  for(const [i,title] of ["LAGO","BOSCO","TERRA","NOTTE","MARE"].entries()){
    const page = pdf.addPage([280,390]);
    const ink = rgb(...colors[i]), white = rgb(1,1,1);
    page.drawRectangle({x:0,y:0,width:280,height:390,color:ink});
    page.drawText("STUDIO   /   0"+(i+1),{x:22,y:352,size:12,color:white});
    page.drawText(title,{x:20,y:290,size:42,color:white});
    page.drawCircle({x:90+i*24,y:184,size:62,color:rgb(1,.79,.43)});
    for(let n=0;n<6;n++){
      page.drawLine({start:{x:0,y:88+n*12},end:{x:280,y:40+n*18+i*9},thickness:7,color:white});
    }
  }
  const transfer = new DataTransfer();
  transfer.items.add(new File([await pdf.save()],"Studio.pdf",{type:"application/pdf"}));
  document.querySelector(".xe-board").dispatchEvent(new DragEvent("drop",{dataTransfer:transfer,cancelable:true}));
  for(let n=0;n<120 && !document.querySelector("#xeItems button");n++) await new Promise(resolve=>setTimeout(resolve,50));
  if(document.querySelectorAll("#xeItems button").length!==5) throw Error(document.querySelector("#cpStatus").textContent || "No import");
  document.querySelector("#xeItems button").click();
  window.scrollTo({top:0,behavior:"instant"});
};
