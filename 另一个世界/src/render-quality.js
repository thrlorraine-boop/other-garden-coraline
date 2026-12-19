// Fine supersamples even a standard-DPI screen. The budget limits the
// additional pixels on large displays; Fine never falls below Balanced.
export const finePixelBudget=3_700_000;
export function scenePixelRatio(width,height,dpr,quality){
  if(quality<2)return Math.min(dpr,quality);
  const balanced=Math.min(dpr,1.5);
  return Math.max(balanced,Math.min(2,dpr*1.25,Math.sqrt(finePixelBudget/Math.max(1,width*height))));
}
