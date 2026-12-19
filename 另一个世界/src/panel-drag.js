export function clampPanelPosition(x,y,width,height,viewportWidth,viewportHeight,margin=12){
  const insetX=Math.min(margin,Math.max(0,(viewportWidth-width)/2));
  const insetY=Math.min(margin,Math.max(0,(viewportHeight-height)/2));
  return {x:Math.max(insetX,Math.min(x,viewportWidth-width-insetX)),y:Math.max(insetY,Math.min(y,viewportHeight-height-insetY))};
}

export function bindPanelDrag(panel,handle){
  let anchor=null,drag=null;
  function place(x,y){
    const {width,height}=panel.getBoundingClientRect();
    if(!width||!height)return;
    anchor=clampPanelPosition(x,y,width,height,document.documentElement.clientWidth,document.documentElement.clientHeight);
    panel.style.setProperty('--panel-x',`${anchor.x}px`);
    panel.style.setProperty('--panel-y',`${anchor.y}px`);
  }
  function fit(){if(anchor&&!panel.hidden)place(anchor.x,anchor.y);}
  function release(){
    if(!drag)return;
    const {id}=drag;drag=null;
    panel.classList.remove('is-dragging');
    if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);
  }
  handle.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.target.closest('button,a,input,select,textarea'))return;
    const {left,top}=panel.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX-left,y:e.clientY-top};
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    panel.classList.add('is-dragging');
  });
  handle.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId)place(e.clientX-drag.x,e.clientY-drag.y);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    handle.addEventListener(event,e=>{if(drag?.id===e.pointerId)release();});
  }
  addEventListener('resize',fit);
  document.addEventListener('fullscreenchange',fit);
  new ResizeObserver(fit).observe(panel);
  return {fit,release};
}
