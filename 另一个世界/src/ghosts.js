import * as THREE from 'three';
import {lightFade} from './lighting.js';

export const ghostCapacity=18;
export const ghostScale=.68;
export const ghostTailSway=(height,time,phase=0)=>{
  const down=1-THREE.MathUtils.smoothstep(height,-.9,.45);
  return (Math.sin(height*5.3+time*1.35+phase)*.17+Math.sin(height*8.1-time*.8+phase*.7)*.055)*down*down;
};
// Three organic drifting lanes with distinct radius, altitude and gentle harmonic
// speed perturbations prevent carousel-like uniformity while respecting island bounds.
const routes=[
  new THREE.EllipseCurve(0,0,8.2,2.95,0,Math.PI*2,false,0),
  new THREE.EllipseCurve(0,0,7.8,2.70,0,Math.PI*2,false,0),
  new THREE.EllipseCurve(0,0,8.5,3.15,0,Math.PI*2,false,0)
];
routes.forEach(r=>{r.arcLengthDivisions=512;});
const baseLength=routes[0].getLength();
const slots=[0,3,6,9,12,15,1,10,4,13,7,16,2,11,5,14,8,17];
export function ghostPosition(index,time){
  const lane=index%3,route=routes[lane];
  const phase=index*2.399963;
  const speedPerturb=0.04*Math.sin(time*0.28+phase);
  const u=((slots[index%ghostCapacity]/ghostCapacity+(time*0.22+speedPerturb)/baseLength)%1+1)%1;
  const p=route.getPointAt(u);
  const radial=new THREE.Vector2(p.x/route.xRadius,p.y/route.yRadius).normalize();
  const wander=0.05*Math.sin(time*0.38+phase)+0.04*Math.sin(u*Math.PI*4);
  const x=p.x+radial.x*wander;
  const z=6.05+p.y+radial.y*wander;
  const y=4.22+lane*0.34+0.22*Math.sin(time*0.46+phase)+0.10*Math.sin(u*Math.PI*6);
  return new THREE.Vector3(x,y,z);
}

// Sparse encounters use the old drifting lanes. Select the member nearest the
// bridge landing at the middle of the pass, not the one nearest each frame.
const windows=[{start:10,end:18,x:4.8},{start:37,end:46,x:-4.8},{start:72,end:80,x:4.8}];
function encounterWindow(time){
  const whole=Math.floor(time/103)*103,local=time-whole;
  return {whole,local,w:windows.find(w=>local>=w.start&&local<w.end)};
}
function ghostEncounter(time,count){
  const {whole,local,w}=encounterWindow(time);
  if(!w||!count)return {index:-1,opacity:0};
  const midpoint=whole+(w.start+w.end)*.5;
  let index=-1,nearest=Infinity;
  for(let i=0;i<count;i++){
    const p=ghostPosition(i,midpoint),gap=Math.hypot(p.x-w.x,(p.z-3.15)*2.5);
    if(gap<nearest){index=i;nearest=gap;}
  }
  const envelope=THREE.MathUtils.smoothstep(local,w.start,w.start+2.1)*(1-THREE.MathUtils.smoothstep(local,w.end-2.5,w.end));
  return {index,opacity:envelope*(nearest<2.6?.79:.59)};
}

export function createGhosts({scene}){
  const root=new THREE.Group();root.name='Little wandering ghosts';root.userData.skipBatch=true;scene.add(root);
  const quad=new THREE.PlaneGeometry(1,1),geometry=new THREE.InstancedBufferGeometry();geometry.index=quad.index;geometry.attributes={...quad.attributes};geometry.instanceCount=ghostCapacity;
  const centers=new Float32Array(ghostCapacity*3),trails=new Float32Array(ghostCapacity*3),opacity=new Float32Array(ghostCapacity),scales=[],phases=[];
  for(let i=0;i<ghostCapacity;i++){scales.push((.8+(i%4)*.075)*ghostScale);phases.push(i*2.399963);}
  for(const [key,data,n] of [['aCenter',centers,3],['aTrail',trails,3],['aOpacity',opacity,1],['aScale',scales,1],['aPhase',phases,1]])geometry.setAttribute(key,new THREE.InstancedBufferAttribute(Array.isArray(data)?new Float32Array(data):data,n));
  let count=6,light=1,time=0,ensemble=null;
  const fades=Array.from({length:ghostCapacity},(_,i)=>lightFade(2.8,i<count?1:0,2.3));
  let previousIndex=-1,encounterIndex=-1;
  const uniforms={uTime:{value:0},uLight:{value:1}};
  const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,
    vertexShader:`attribute vec3 aCenter,aTrail;attribute float aOpacity,aScale,aPhase;
      varying vec2 vUv,vTail;varying float vOpacity,vPhase;uniform float uTime;
      void main(){vec4 center=modelViewMatrix*vec4(aCenter,1.);vec3 trail=mat3(viewMatrix)*aTrail;
        vTail=clamp(trail.xy,vec2(-.65),vec2(.65));vUv=uv;vOpacity=aOpacity;vPhase=aPhase;
        center.xy+=position.xy*vec2(1.45,2.25)*aScale;gl_Position=projectionMatrix*center;}`,
    fragmentShader:`uniform float uTime,uLight;varying vec2 vUv,vTail;varying float vOpacity,vPhase;
      void main(){vec2 p=(vUv-.5)*vec2(2.,2.7);float down=1.-smoothstep(-.9,.45,p.y);
        float wave=(sin(p.y*5.3+uTime*1.35+vPhase)*.17+sin(p.y*8.1-uTime*.8+vPhase*.7)*.055)*down*down;
        float x=p.x-vTail.x*down-wave;
        float head=length((p-vec2(0.,.43))/vec2(.34,.38));
        float cap=1.-smoothstep(.76,1.13,head);
        float width=mix(.045,.31,smoothstep(-.95,.37,p.y));
        float body=(1.-smoothstep(width*.5,width+ .085,abs(x)))*smoothstep(-1.05,-.50,p.y)*(1.-smoothstep(.29,.55,p.y));
        float wisps=(exp(-pow((x-.10*sin(p.y*5.+uTime*.7+vPhase))/.055,2.))+exp(-pow((x+.09)/.045,2.)))*smoothstep(-1.14,-.5,p.y)*(1.-smoothstep(-.3,.15,p.y))*.18;
        float silhouette=max(cap*.78,body*.51)+wisps;
        vec2 e1=(p-vec2(-.115,.44))/vec2(.047,.066),e2=(p-vec2(.115,.44))/vec2(.047,.066);
        float eyes=max(exp(-dot(e1,e1)*1.5),exp(-dot(e2,e2)*1.5));
        float halo=exp(-dot(p-vec2(0.,.2),p-vec2(0.,.2))*4.)*.065;
        float edge=smoothstep(0.,.10,vUv.x)*smoothstep(0.,.10,1.-vUv.x)*smoothstep(0.,.08,vUv.y)*smoothstep(0.,.08,1.-vUv.y);
        float alpha=(silhouette*.54+halo)*vOpacity*uLight*edge;
        vec3 tint=mix(vec3(.32,.59,.62),vec3(.72,.83,.82),cap*.8);tint*=1.-eyes*.85;
        if(alpha<.002)discard;gl_FragColor=vec4(tint,alpha);}`
  });
  const ghosts=new THREE.Mesh(geometry,material);ghosts.name='Translucent pearl ghosts';ghosts.frustumCulled=false;ghosts.renderOrder=3;root.add(ghosts);
  function setCount(value){count=THREE.MathUtils.clamp(Math.round(value),0,ghostCapacity);fades.forEach((f,i)=>f.set(i<count));}
  function update(dt,elapsed,hideEncounters=false){
    time=elapsed;uniforms.uTime.value=elapsed;uniforms.uLight.value=light;
    // Keep the outgoing density eligible through its existing fade. New density
    // takes effect at the next encounter rather than swapping a ghost mid-flight.
    if(!encounterWindow(elapsed).w){ensemble=null;}
    else if(ensemble===null){ensemble=count;}
    const encounter=ghostEncounter(elapsed,ensemble??count),index=encounterIndex=encounter.index;
    for(const fade of fades)if(fade.fading)fade.update(dt);
    const alpha=index<0||hideEncounters?0:fades[index].value*encounter.opacity;
    const oldIndex=previousIndex;
    if(oldIndex>=0&&oldIndex!==index)opacity[oldIndex]=0;
    ghosts.visible=light>.002&&alpha>.002;
    previousIndex=ghosts.visible?index:-1;
    if(!ghosts.visible){
      if(oldIndex>=0){opacity[oldIndex]=0;geometry.attributes.aOpacity.needsUpdate=true;}
      return;
    }
    // Only the visitor on screen needs position/trail buffers. The rest of the
    // route data is still available on demand through the diagnostic snapshot.
    const center=ghostPosition(index,elapsed),tail=ghostPosition(index,elapsed-1.7).sub(center);
    center.y-=1.32;center.toArray(centers,index*3);tail.toArray(trails,index*3);
    opacity[index]=alpha;
    for(const key of ['aCenter','aTrail','aOpacity'])geometry.attributes[key].needsUpdate=true;
  }
  update(0,0);
  return {root,ghosts,setCount,update,fading:()=>fades.some(f=>f.fading),setLighting:value=>light=THREE.MathUtils.clamp(value,0,1),
    snapshot:()=>({count,capacity:ghostCapacity,spacing:'shared pace with reserved drifting lanes',nearestGap:count>1?+Math.min(...Array.from({length:count},(_,i)=>Array.from({length:i},(_,j)=>ghostPosition(i,time).distanceTo(ghostPosition(j,time)))).flat()).toFixed(3):null,scale:ghostScale,tailSway:+ghostTailSway(-.7,time).toFixed(3),visible:ghosts.visible?Array.from(opacity).filter(v=>v>.01).length:0,light:+light.toFixed(3),time:+time.toFixed(2),positions:Array.from({length:count},(_,i)=>{const p=ghostPosition(i,time);if(i===encounterIndex)p.y-=1.32;return p.toArray().map(v=>+Math.fround(v).toFixed(3));})})};
}
