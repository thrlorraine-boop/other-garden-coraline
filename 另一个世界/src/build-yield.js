// Give the loading screen and input a chance to paint between expensive steps.
export function afterPaint(){
  return new Promise(resolve=>{
    if(document.hidden){setTimeout(resolve,0);return;}
    // A hidden tab may stop its animation-frame callbacks mid-load.
    const fallback=setTimeout(()=>{cancelAnimationFrame(frame);resolve();},100);
    const frame=requestAnimationFrame(()=>{clearTimeout(fallback);setTimeout(resolve,0);});
  });
}

export async function runBuildSteps(steps){
  let deadline=performance.now()+24,step;
  while(!(step=steps.next()).done){
    if(performance.now()>=deadline){await afterPaint();deadline=performance.now()+24;}
  }
  return step.value;
}