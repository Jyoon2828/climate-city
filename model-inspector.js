/* Touch and keyboard inspection uses precisely the model that is placed in the town. */
const FacilityInspector = (() => {
  const dialog=document.getElementById('facilityDialog');
  const canvas=document.getElementById('facilityCanvas');
  const select=document.getElementById('facilityType');
  const side=document.getElementById('facilitySide');
  let mesh, height, yaw, pitch, variant, initial, pointer=null, frame=0;

  function draw(){
    frame=0;
    if(!dialog.open||!mesh)return;
    const ratio=Math.min(window.devicePixelRatio||1,1.5);
    const w=Math.max(1,Math.round(canvas.clientWidth*ratio));
    const h=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    const vertical=height*Math.cos(pitch)+1.42*Math.abs(Math.sin(pitch))+.18;
    CityEngine.draw(canvas,mesh,{center:[.5,height/2-.075,.5],yaw,pitch,span:1.65,vertical},'inspect');
  }
  function queue(){
    if(dialog.open&&!frame)frame=requestAnimationFrame(draw);
  }
  function orient(y,p){
    yaw=y;pitch=Math.max(-.05,Math.min(1.22,p));
    side.setAttribute('aria-pressed',pitch<.16?'true':'false');
    queue();
  }
  function choose(){
    const model=new CityEngine.Mesh();
    model.box(.015,-.08,.015,.97,.08,.97,'#bfa281','#c9c59e');
    CoastalCity.addModel(model,select.value,0,.003,0,select.value===initial?variant:2);
    mesh=model.finish();height=.08;
    for(let i=1;i<mesh.coords.length;i+=3)height=Math.max(height,mesh.coords[i]+.08);
    canvas.setAttribute('aria-label',select.selectedOptions[0].textContent+' 입체 모형');
    orient(-.52,.46);
  }
  function open(types,kinds,type,index){
    initial=type;variant=index;
    select.replaceChildren(...types.map(key=>new Option(kinds[key][0],key)));
    select.value=type;dialog.showModal();choose();
  }
  select.onchange=choose;
  document.getElementById('facilityLeft').onclick=()=>orient(yaw-Math.PI/5,pitch);
  document.getElementById('facilityRight').onclick=()=>orient(yaw+Math.PI/5,pitch);
  side.onclick=()=>orient(yaw,pitch<.16?.46:.075);
  canvas.onpointerdown=e=>{
    if(pointer||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  canvas.onpointermove=e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    orient(yaw-(e.clientX-pointer.x)*.012,pitch+(e.clientY-pointer.y)*.008);
    pointer.x=e.clientX;pointer.y=e.clientY;
  };
  canvas.onlostpointercapture=()=>{pointer=null;};
  dialog.addEventListener('close',()=>{pointer=null;mesh=null;cancelAnimationFrame(frame);frame=0;});
  new ResizeObserver(queue).observe(canvas);
  return {open};
})();
