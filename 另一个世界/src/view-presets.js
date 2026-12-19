import {MathUtils, Vector3} from 'three';

export const palaceView = 0, poolView = 1, doorstepView = 2, gardenView = 3;
const views = [
  {position:[22.2,17.2,30.8],target:[-2.9,3.5,0],fov:39,portrait:[37,25,57],portraitTarget:[0,2.8,0],portraitFov:52,description:'viewPalace'},
  {position:[-10.5,9.7,23],target:[0,2.9,-.2],fov:39,portrait:[-3.1,7.1,18.5],portraitTarget:[0,2.6,2.7],portraitFov:55,description:'viewPool'},
  // Desktop compositions fitted to the Doorstep and Garden references. Portraits keep the same viewing side with more room around the main subjects.
  {position:[-12.51,5.95,6.64],target:[-2.32,1.2,-1.94],fov:42,portrait:[-17,8,10],portraitTarget:[-1.9,2.4,-1.75],portraitFov:57,description:'viewDoor'},
  {position:[27.07,10.25,4.67],target:[1.24,0,.73],fov:39,portrait:[50,25,3.2],portraitTarget:[0,2.6,0],portraitFov:60,description:'viewGarden'}
];
export const viewDescriptions = views.map(v => v.description);

export function frameView(index,width,height){
  const v=views[index],aspect=width/height;
  const blend=MathUtils.smoothstep(aspect,.56,.98);
  const pos=new Vector3(...v.portrait).lerp(new Vector3(...v.position),blend);
  const target=new Vector3(...v.portraitTarget).lerp(new Vector3(...v.target),blend);
  const fov=MathUtils.lerp(v.portraitFov,v.fov,blend);
  // Maintain horizontal coverage on devices even narrower than the portrait composition.
  return {pos,target,fov:MathUtils.radToDeg(2*Math.atan(Math.tan(MathUtils.degToRad(fov/2))*Math.max(1,.45/aspect)))};
}

export function reflectionForView(index,quality,inTransit){
  if(inTransit||(index!==poolView&&index!==gardenView))return 'overview';
  return quality===1?'detail':quality>=2?'fine':'full';
}
