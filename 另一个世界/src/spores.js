import * as THREE from 'three';
import {defaultAtmosphere} from './defaults.js';
import {entrancePlans} from './layout.js';
import {heartBeatDelays,heartLightPeaks} from './featured-flowers.js';
import {sporeMotions,sporeMotionGLSL} from './spore-motion.js';
import {sporeShapesGLSL} from './spore-shapes.js';

export const sporeEnvelope=age=>THREE.MathUtils.smoothstep(age,0,.12)*(1-THREE.MathUtils.smoothstep(age,.52,1));
export const sporeSpecies=[
  {size:.24,period:17.5,life:3.6,strength:.59,tint:'#a6dbdf'},
  {size:.29,period:0,life:1.9,strength:.63,tint:'#c5a7e3'},
  {size:.19,period:14.8,life:2.7,strength:.70,tint:'#e2ad65'},
  {size:.30,period:19.5,life:2.35,strength:.64,tint:'#c4dfd6'},
  {size:.31,period:0,life:1.64,strength:.82,tint:'#e3a2b7'},
  {size:.30,period:23,life:4.8,strength:.62,tint:'#b2dac9'},
  {size:.20,period:13.8,life:2.65,strength:.58,tint:'#d0dd9f'},
  {size:.28,period:22.5,life:3.8,strength:.44,tint:'#d88570'}
].map((s,i)=>({...s,name:sporeMotions[i].name}));

// These times drive both the authored cues and their verification. One or two
// petals detach just after each featured flower's bright pulse, not on a loop.
export const heartPetalStarts=heartBeatDelays.flatMap(delay=>heartLightPeaks.map((peak,i)=>delay+peak+.13+i*.035));
export const mirrorRippleStarts=[.69,.96,1.24];
const mod=(x,n)=>x-Math.floor(x/n)*n;
export function sporeAge(clock,period,phase,life){return THREE.MathUtils.clamp((period>0?mod(clock+phase,period):clock-phase)/life,0,1);}
// Small deterministic groups (no additional calls into the scene's shared RNG).
const groupPhase=k=>{const n=Math.sin(k*127.1+38.21)*43758.5453;return n-Math.floor(n);};

export function createSpores({scene,garden,random,rand}){
  const capacity=1200,positions=[],drifts=[],tempo=[],sizes=[],colors=[],types=[];
  const wakeSpans=new Float32Array(garden.zones.length),source=new THREE.Vector3();
  const palace=entrancePlans.find(e=>e.main);
  scene.updateMatrixWorld(true);
  const emitter=(type,key)=>garden.zones[type].plants.flatMap(p=>p.emitters).find(h=>h.userData.flowerCue?.w===key);
  const mirror=emitter(3,4),hearts=[emitter(4,2),emitter(4,3)];
  const palette=sporeSpecies.map(s=>new THREE.Color(s.tint));
  for(let i=0;i<capacity;i++){
    const n=Math.floor(i/garden.zones.length),type=i%garden.zones.length,z=garden.zones[type],spec=sporeSpecies[type];
    const p=z.plants[(n*37)%z.plants.length];
    const h=p.emitters?.[(n*11)%p.emitters.length];
    const angle=random()*Math.PI*2,rate=rand(.82,1.18),seed=random(),sizeJitter=rand(.7,1.3);
    const delay=p.delay||0;
    const period=spec.period/rate,life=spec.life*(.83+sizeJitter*.17);
    const group=Math.floor(n/3),phase=(type===0||type===6)?period*groupPhase(group+100*type)+n%3*.23:period*seed;
    let mode=0,start=phase,size=spec.size*sizeJitter; // 0 ambient, 1 velvet, 2 authored, -1 dormant
    if(h)h.getWorldPosition(source);else source.copy(p.base);
    source.y+=type===5?.65:type===0?.22:type===1?.08:.07;
    if(type===1){mode=seed<.17?1:-1;start=delay+seed*2;}
    if(type===3){
      source.y=.415;
      if(n<mirrorRippleStarts.length&&mirror){
        mode=2;start=mirrorRippleStarts[n];
        // Start just outside the near petals, where the water can catch the light.
        mirror.getWorldPosition(source);source.x-=.24+n*.037;source.z+=.32+n*.046;source.y=.400;
        size=(.38-n*.035)*sizeJitter;
      }
    }
    if(type===4){
      const bloom=hearts[Math.floor(n/2)];mode=-1;
      if(n<heartPetalStarts.length&&bloom){
        mode=2;start=heartPetalStarts[n];bloom.localToWorld(source.set(n%2?.035:-.025,-.39,.11));
        size=(n%2?.30:.37)*sizeJitter;
      }
    }
    if(mode===0)wakeSpans[type]=Math.max(wakeSpans[type],life+delay+.65);
    positions.push(source.x,source.y,source.z);
    drifts.push(angle,seed,spec.strength);
    tempo.push(period,start,life,mode);
    sizes.push(size,delay);types.push(type);
    const c=palette[type];colors.push(c.r,c.g,c.b);
  }
  const geometry=new THREE.BufferGeometry();
  for(const [name,array,size] of [['position',positions,3],['aDrift',drifts,3],['aShape',sizes,2],['aTempo',tempo,4],['color',colors,3],['aType',types,1]])geometry.setAttribute(name,new THREE.Float32BufferAttribute(array,size));
  const uniforms={uTime:{value:0},uLight:{value:1},uStrength:{value:defaultAtmosphere.sporeStrength},uPixels:{value:720},uMaxPoint:{value:29},
    uVelvet:{value:-1},uCue:{value:-1},uLevels:{value:Array(8).fill(1)},uAges:{value:Array(8).fill(10)},
    uEntry:{value:new THREE.Vector4(palace.x,palace.z,Math.sin(palace.rotation),Math.cos(palace.rotation))}};
  const material=new THREE.ShaderMaterial({uniforms,vertexColors:true,transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec3 aDrift;attribute vec2 aShape;attribute vec4 aTempo;attribute float aType;
      uniform float uTime,uPixels,uMaxPoint,uVelvet,uCue,uLevels[8],uAges[8];uniform vec4 uEntry;
      varying vec3 tint;varying float pulse,vType,vAngle,vAge,vPixel;
      void main(){
        int species=int(aType+.5);float mode=aTempo.w,phase=aDrift.x,t=uTime,life=aTempo.z;
        float seconds=mode<.5?mod(t+aTempo.y,max(.001,aTempo.x)):(mode<1.5?uVelvet:uCue)-aTempo.y;
        pulse=0.;tint=color;vType=aType;vAge=0.;vAngle=0.;vPixel=1.;
        gl_PointSize=1.;gl_Position=vec4(2.,2.,2.,1.);
        float level=uLevels[species];
        // Do not rasterize gaps between releases, even when the slider is high.
        if(mode<0.||seconds<=0.||seconds>=life||level<.002)return;
        float age=seconds/life, born=mode<.5?smoothstep(0.,.65,uAges[species]-seconds-aShape.y):1.;
        float shimmer=species==2?.74+.26*sin(age*18.+phase):.90+.10*sin(t*1.14+phase);
        pulse=smoothstep(0.,.12,age)*(1.-smoothstep(.52,1.,age))*born*level*shimmer*aDrift.z;
        if(pulse<.009)return;
        vec3 offset=vec3(0.);float size=aShape.x;
        ${sporeMotionGLSL}
        if(species==1)size*=.72+age*.84;
        if(species==3){size*=.66+age*1.55;if(mode>1.5){offset.xz*=.21;offset.y*=.34;size*=1.14;}}
        if(species==4)size*=.8+.30*abs(sin(phase+age*8.));
        if(species==7)size*=.64+.43*abs(sin(phase+age*11.));
        vec3 p=position+offset;
        if(species==3)p.y=max(.375,p.y);
        if(species==4||species==7)pulse*=smoothstep(.39,.59,p.y);
        // Leave a quiet pocket in the physical corridor in front of the main door.
        vec2 d=p.xz-uEntry.xy;
        float x=dot(d,vec2(uEntry.w,-uEntry.z)),z=dot(d,uEntry.zw);
        float entry=(1.-smoothstep(.68,1.76,abs(x)))*smoothstep(1.95,2.67,z)*(1.-smoothstep(5.18,6.67,z));
        pulse*=1.-.88*entry;
        vAge=age;
        vAngle=species==0?phase*.45+age*.68:species==1?phase+age*.54:species==2?sin(phase)*.28+age*.24:
          species==3?sin(phase)*.13:species==4?sin(phase)*.76+age*3.8:species==5?.44+sin(phase+age*7.)*.27:
          species==6?phase+age*2.7:phase+age*5.2;
        vec4 v=modelViewMatrix*vec4(p,1.);
        // Subpixel detail collapses to its soft highlight instead of flickering.
        vPixel=clamp(size*uPixels/max(1.,-v.z),1.,uMaxPoint);
        gl_PointSize=vPixel;gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`uniform float uLight,uStrength;varying vec3 tint;varying float pulse,vType,vAngle,vAge,vPixel;
      ${sporeShapesGLSL}
      void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);
        if(r>=1.)discard;
        float c=cos(vAngle),s=sin(vAngle),detail=smoothstep(3.,9.,vPixel);
        vec2 q=mat2(c,-s,s,c)*p;float aa=clamp(1.1/vPixel,.028,.14);
        float a=grain(p,vec2(0.),.42)*.63;
        if(detail>0.)a=mix(a,moteShape(int(vType+.5),q,vAge,aa),detail);
        a*=pulse*uLight*uStrength*(1.-smoothstep(.83,1.,r));
        if(a<.003)discard;
        gl_FragColor=vec4(tint*1.48,a);
      }`});
  const points=new THREE.Points(geometry,material);points.frustumCulled=false;points.name='Eight botanical spore signatures';scene.add(points);
  let density=defaultAtmosphere.sporeDensity;
  function hasPendingWake(_time,animate){
    if(!points.visible)return false;
    return garden.zones.some(z=>z.on&&z.age<(z.type===1?(animate?4.3:0):Math.max(3.8,wakeSpans[z.type])));
  }
  const setDensity=value=>{density=THREE.MathUtils.clamp(value,0,1);geometry.setDrawRange(0,Math.round(capacity*density));};setDensity(density);
  function update(time,height,animate=true,pixelRatio=1){
    uniforms.uTime.value=time;uniforms.uPixels.value=height;uniforms.uMaxPoint.value=29*pixelRatio;
    for(const z of garden.zones){uniforms.uLevels.value[z.type]=z.level;uniforms.uAges.value[z.type]=z.age;}
    const velvet=garden.zones[1];
    uniforms.uVelvet.value=animate&&(velvet.on||velvet.sleep)?velvet.age-1.36:-1;
    uniforms.uCue.value=animate?(garden.flowerCueAge??-1):-1;
    points.visible=uniforms.uLight.value>.002&&density>0&&uniforms.uStrength.value>0&&uniforms.uLevels.value.some(v=>v>.002);
  }
  return {points,setDensity,setStrength:value=>uniforms.uStrength.value=THREE.MathUtils.clamp(value,0,1),setLighting:value=>{uniforms.uLight.value=THREE.MathUtils.clamp(value,0,1);},update,hasPendingWake,
    snapshot:()=>({count:geometry.drawRange.count,strength:uniforms.uStrength.value,light:uniforms.uLight.value,species:sporeSpecies.map((s,i)=>({name:s.name,count:Math.floor((geometry.drawRange.count+garden.zones.length-1-i)/garden.zones.length),level:+uniforms.uLevels.value[i].toFixed(3)}))})};
}
