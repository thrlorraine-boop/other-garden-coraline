import * as THREE from 'three';
import { moonDirection } from './moon.js';
import { createPondPlanting } from './pond-planting.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

// Keep the main layer intact: cheaper profiles use a whitelisted reflection layer.
export const softReflectionLayer=1;
const reflectionProfiles={
  overview:{layer:softReflectionLayer,width:384,height:288,moving:100,still:440},
  detail:{layer:softReflectionLayer,width:640,height:480,moving:55,still:190},
  full:{layer:0,width:896,height:672,moving:33,still:125},
  fine:{layer:0,width:1120,height:840,moving:33,still:125}
};

// A planar reflection captures the actual houses and lights. Band-limited
// wave slopes keep the sharper render target from shimmering at wide angles.
export function createPondWater({scene,fountainPositions,rand,random,bounce}){
  const {width,height}=reflectionProfiles.full;
  const water=new Reflector(new THREE.CircleGeometry(1,96),{textureWidth:width,textureHeight:height,multisample:0,clipBias:.002,shader:{
    name:'Midnight pond reflection',
    uniforms:{tDiffuse:{value:null},textureMatrix:{value:new THREE.Matrix4()},color:{value:new THREE.Color()},uReflectionTexel:{value:new THREE.Vector2(1/width,1/height)},uTime:{value:0},uFountains:{value:new THREE.Vector2()},uSources:{value:new THREE.Vector4(...fountainPositions[0].slice(0,2),...fountainPositions[1].slice(0,2))},uIllumination:{value:1},uMoon:{value:.78},uMoonDirection:{value:moonDirection.clone()}},
    vertexShader:`uniform mat4 textureMatrix;varying vec4 reflectedUv;varying vec3 worldPosition;void main(){reflectedUv=textureMatrix*vec4(position,1.);worldPosition=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime,uIllumination,uMoon;uniform vec3 uMoonDirection;uniform vec2 uFountains,uReflectionTexel;uniform vec4 uSources;varying vec4 reflectedUv;varying vec3 worldPosition;
    ${bounce?.fragment??''}
    float band(float phase){return cos(phase)*(1.-smoothstep(.48,2.3,fwidth(phase)));}
    vec2 slope(vec2 q){
      float a=dot(q,vec2(1.45,.87))+uTime*.72,b=dot(q,vec2(-2.1,2.3))-uTime*.86;
      float c=dot(q,vec2(5.8,-2.9))+uTime*1.2+.45*sin(a),e=dot(q,vec2(-7.7,-9.4))-uTime*1.52+.65*sin(b);
      return vec2(.019,.012)*band(a)+vec2(-.011,.013)*band(b)+vec2(.005,-.003)*band(c)+vec2(-.003,-.004)*band(e);
    }
    vec2 fountainSlope(vec2 rel,float pressure,float offset){
      float r=length(rel),t=uTime+offset;
      float a=r*19.-t*5.8+.28*sin(t*1.1),b=r*30.-t*8.5;
      float spread=smoothstep(.25,.67,r)*exp(-r*.78)/(1.+r*.43);
      return rel/max(r,.001)*(.050*band(a)+.014*band(b))*spread*pressure;
    }
    void main(){
      vec2 q=worldPosition.xz-vec2(0.,2.5),waterRadii=vec2(4.7,3.45);
      float bankR=length(q/waterRadii),depth=clamp(1.-bankR,0.,1.);
      vec2 d=slope(q)+fountainSlope(worldPosition.xz-uSources.xy,uFountains.x,0.)+fountainSlope(worldPosition.xz-uSources.zw,uFountains.y,.47);
      vec3 N=normalize(vec3(-d.x,1.,-d.y)),V=normalize(cameraPosition-worldPosition);
      float NoV=clamp(dot(N,V),0.,1.),grazing=pow(1.-NoV,4.);
      vec2 uv=clamp(reflectedUv.xy/reflectedUv.w+d*(.046+.019*grazing),uReflectionTexel,1.-uReflectionTexel);
      vec2 footprint=vec2(uReflectionTexel.x,.52*uReflectionTexel.y);
      vec3 reflection=texture2D(tDiffuse,uv).rgb*.72+(texture2D(tDiffuse,uv+footprint).rgb+texture2D(tDiffuse,uv-footprint).rgb)*.14;
      vec3 bed=mix(vec3(.031,.078,.072),vec3(.007,.028,.042),smoothstep(.02,.78,depth));
      // Faint overlapping caustic threads are concentrated over the shallow rim.
      vec2 w=q+d*3.6;
      float folds=sin(w.x*4.1+w.y*2.0+uTime*.41)+.73*sin(w.y*4.65-w.x*1.25-uTime*.34)+.42*sin(w.x*2.8-w.y*3.35+uTime*.21);
      float ridge=abs(folds-.48),width=.17+fwidth(folds)*.55;
      float caustic=(1.-smoothstep(.055,width,ridge))*(1.-smoothstep(.09,.60,depth));
      bed+=vec3(.027,.052,.044)*caustic;
      vec3 c=bed*uIllumination+reflection*mix(vec3(.245,.29,.34),vec3(.72,.77,.81),grazing);
      ${bounce?'c+=botanicalBounce(worldPosition.xz)*vec3(.079,.118,.133);':''}
      vec3 H=normalize(normalize(uMoonDirection)+V);
      float glint=max(dot(N,H),0.);
      c+=(vec3(.24,.38,.57)*pow(glint,86.)+vec3(.40,.49,.62)*pow(glint,300.))*uMoon*.55;
      float margin=smoothstep(.85,1.,bankR);
      c*=1.-.27*margin;
      c+=vec3(.033,.064,.073)*(1.-smoothstep(.004,.023,abs(bankR+.008*band(q.x*4.+q.y*3.2-uTime*.9)-.969)))*(.4+grazing*.6)*uIllumination;
      gl_FragColor=vec4(c,1.);
    }`
  }});
  water.name='Reflective wishing pool';water.position.set(0,.327,2.5);water.rotation.x=-Math.PI/2;water.scale.set(4.7,3.45,1);water.castShadow=false;water.receiveShadow=false;water.userData.skipBatch=true;scene.add(water);
  const uniforms=water.material.uniforms,reflect=water.onBeforeRender;
  if(bounce)Object.assign(uniforms,bounce.uniforms);
  let lastReflection=-Infinity,reflectionPasses=0,mode='full',previousAspect,enabled=true;
  const previousCamera=new THREE.Matrix4(),previousProjection=new THREE.Matrix4();
  const invalidateReflection=()=>{lastReflection=-Infinity;};
  function setQuality(next){
    if(next===mode)return;
    const {layer,width,height}=reflectionProfiles[next];
    mode=next;
    water.camera.layers.set(layer);
    water.getRenderTarget().setSize(width,height);
    uniforms.uReflectionTexel.value.set(1/width,1/height);
    invalidateReflection();
  }
  water.onBeforeRender=function(renderer,world,camera){
    if(!enabled)return;
    const now=performance.now(),moved=!previousCamera.equals(camera.matrixWorld);
    const projectionChanged=!previousProjection.equals(camera.projectionMatrix);
    const cameraChanged=moved||projectionChanged,aspectChanged=camera.aspect!==previousAspect;
    const budget=reflectionProfiles[mode],interval=cameraChanged?budget.moving:budget.still;
    if(!aspectChanged&&now-lastReflection<interval)return;
    lastReflection=now;previousAspect=camera.aspect;previousCamera.copy(camera.matrixWorld);previousProjection.copy(camera.projectionMatrix);
    reflect.call(this,renderer,world,camera);
    reflectionPasses++;
  };
  const planting=createPondPlanting({scene,fountainPositions});
  function decorate(legacyExclusions,mirrorSpots){
    // Retain the shared scene RNG footprint for the fountains and later props.
    for(let i=0,n=0;i<300&&n<14;i++){
      const a=random()*Math.PI*2,r=Math.sqrt(random())*.88,x=Math.cos(a)*4.7*r,z=2.5+Math.sin(a)*3.45*r;
      if(Math.abs(z-2.5)<1||fountainPositions.some(([fx,fz])=>Math.hypot(x-fx,z-fz)<1.2)||legacyExclusions.some(([lx,lz])=>Math.hypot(x-lx,z-lz)<.5))continue;
      random();rand(.55,.95);n++;
    }
    for(let i=0;i<70;i++)random();
    planting.decorate(mirrorSpots);
  }
  function update(time){uniforms.uTime.value=time;planting.update(time);}
  function setLight({moon,magic,lamps,windows,pumpkins}){uniforms.uIllumination.value=Math.min(1.6,moon*.65+magic*.3+lamps*.1+windows*.08+pumpkins*.22);uniforms.uMoon.value=moon;}
  return {water,floating:planting.root,plantings:planting.placements,uniforms,decorate,update,setLight,setQuality,setEnabled:value=>{enabled=value;},invalidateReflection,snapshot:()=>({reflection:true,...planting.snapshot(),mode,reflectionWidth:water.getRenderTarget().width,reflectionHeight:water.getRenderTarget().height,reflectionPasses})};
}
