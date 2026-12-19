// Promote once rendering has been consistently smooth, fall back sooner than
// we promote, and stop retrying a level that already proved too expensive.
export function createAutoQuality(){
  let level,fastWindows,blocked,count,time;
  function clear(){count=0;time=0;fastWindows=0;}
  function reset(){level=1;blocked=false;clear();}
  reset();
  return {reset,clear,get level(){return level;},sample(seconds){
    if(!Number.isFinite(seconds)||seconds<=0||(blocked&&level===1))return level;
    count++;time+=seconds;
    if(time<2)return level;
    const fps=count/time;count=0;time=0;
    if(level===1){
      fastWindows=fps>=53?fastWindows+1:0;
      if(fastWindows>=3){level=1.5;clear();}
    }else if(fps<33){level=1;blocked=true;clear();}
    return level;
  }};
}
