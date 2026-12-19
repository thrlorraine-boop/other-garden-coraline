import * as THREE from 'three';
import {defaultAtmosphere} from './defaults.js';
import {housePlans} from './layout.js';

// Shared sky coordinates: a quiet cone around the palace ridge, independent
// clusters to either side, and a textured veil outside the cone.
const airGLSL=`
  float clearing(vec3 d,vec3 ridge){return smoothstep(.976,.997,dot(d,ridge));}
  float veil(vec3 d,float t){
    float a=atan(d.z,d.x);
    float bank=.72*smoothstep(.21,.92,cos(a+2.38))+.51*smoothstep(.26,.91,cos(a+.85));
    float strand=.019+.110*sin(a*1.67+2.6)+.018*sin(a*7.-t*.096);
    float main=1.-smoothstep(.005,.093,abs(d.y-strand));
    float high=1.-smoothstep(.001,.030,abs(d.y-strand-.073-.015*sin(a*6.+1.3)));
    float brush=.59+.22*sin(a*8.9+d.y*25.-t*.085)+.13*sin(a*17.3-d.y*42.+t*.060);
    return bank*(.60*main+.22*high)*smoothstep(.12,.85,brush);
  }`;
const hash=x=>{const n=Math.sin(x*127.1+18.31)*43758.5453;return n-Math.floor(n);};

// The sky remains a painted cyclorama: no new objects passing across the
// palace and no light contribution to the scene. Preserve the shared random
// stream footprint so the air upgrade doesn't move later procedural details.
export function createNightSky({scene,random}){
  const root=new THREE.Group();root.name='Painted indigo night';root.userData.skipBatch=true;scene.add(root);
  const palace=housePlans.find(h=>h.main),ridge=new THREE.Vector3(palace.x+.10,9.15,palace.z+1.8);
  const uniforms={uTime:{value:0},uPixels:{value:720},uRidge:{value:new THREE.Vector3(0,0,-1)},
    uStars:{value:defaultAtmosphere.starDensity},uClouds:{value:defaultAtmosphere.cloudStrength}};
  const dome=new THREE.Mesh(new THREE.SphereGeometry(112,48,28),new THREE.ShaderMaterial({
    uniforms,side:THREE.BackSide,depthWrite:false,depthTest:false,
    vertexShader:`varying vec3 vDirection;void main(){vDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime,uClouds;uniform vec3 uRidge;varying vec3 vDirection;
      ${airGLSL}
      void main(){vec3 d=normalize(vDirection);float h=smoothstep(-.53,.56,d.y);
        vec3 c=mix(vec3(.006,.007,.017),vec3(.012,.016,.038),h);
        float w=veil(d,uTime)*(1.-.92*clearing(d,uRidge))*uClouds;
        c+=vec3(.062,.051,.093)*w;
        gl_FragColor=vec4(c,1.);}`
  }));dome.renderOrder=-1000;dome.frustumCulled=false;root.add(dome);
  const positions=[],sizes=[],colors=[],phases=[];
  const starCount=3100,bandCount=650;
  const groups=[[-2.57,.055,.25,.25],[-.70,.047,.27,.20],[-1.49,.36,.47,.35]];
  for(let i=0;i<starCount;i++){
    let a=random()*Math.PI*2,y;
    if(i<bandCount){
      const lift=random(),scatter=random();
      const [az,height,spread,hSpread]=groups[i<330?0:i<465?1:2];
      y=height+(lift+scatter-1)*hSpread;
      a=az+(a/Math.PI-1)*spread+(scatter-.5)*.16;
    }else y=-.45+random()*1.45;
    const radius=94+random()*7,s=Math.sqrt(1-y*y);
    positions.push(Math.cos(a)*s*radius,y*radius,Math.sin(a)*s*radius);
    const bright=(i%137===43||i===103||i===387)&&y>-.16;
    const scale=random(),hue=random(),sat=random(),light=random(),phase=random()*Math.PI*2,tempo=random();
    sizes.push(bright?2.95+scale*1.10:.59+scale*scale*(i<bandCount?1.87:1.54));
    const c=new THREE.Color().setHSL(.60+hue*.10,.12+sat*.15,bright?.79+light*.14:.49+light*.27);
    colors.push(c.r,c.g,c.b);
    phases.push(phase,.13+tempo*.20,bright?1:0,i===103||i===387?.15:hash(i+13));
  }
  const geometry=new THREE.BufferGeometry();
  for(const [key,data,n] of [['position',positions,3],['color',colors,3],['aSize',sizes,1],['aPhase',phases,4]])geometry.setAttribute(key,new THREE.Float32BufferAttribute(data,n));
  const stars=new THREE.Points(geometry,new THREE.ShaderMaterial({uniforms,vertexColors:true,transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,
    vertexShader:`attribute float aSize;attribute vec4 aPhase;uniform float uTime,uPixels,uStars,uClouds;uniform vec3 uRidge;varying vec3 tint;varying float gain,glint;
      ${airGLSL}
      void main(){vec3 d=normalize(position);tint=color;glint=aPhase.z;
        float amount=uStars*(1.-.94*clearing(d,uRidge))*(.20+.80*smoothstep(-.35,.12,d.y));
        gain=smoothstep(0.,.11,amount-aPhase.w);
        gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;if(gain<=0.)return;
        gain*=1.-.58*uClouds*veil(d,uTime);
        gain*=mix(1.,.88+.12*sin(uTime*aPhase.y+aPhase.x),glint);
        vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(aSize*uPixels*.25/max(1.,-v.z),.85,7.);}`,
    fragmentShader:`varying vec3 tint;varying float gain,glint;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);
      float a=exp(-r*r*8.);float crossGlow=exp(-abs(p.x)*32.-abs(p.y)*6.)+exp(-abs(p.y)*32.-abs(p.x)*6.);
      a=(a+crossGlow*glint*.24)*(1.-smoothstep(.66,1.,r));
      gl_FragColor=vec4(tint,a*gain*(glint>.5?.77:.61));}`
  }));stars.name='Clustered indigo stars';stars.renderOrder=-999;stars.frustumCulled=false;root.add(stars);
  let enabled=true;
  const syncStars=()=>{stars.visible=enabled&&uniforms.uStars.value>0;};
  return {root,stars,dome,setStarsEnabled(value){enabled=value;syncStars();},
    setStarDensity(value){uniforms.uStars.value=THREE.MathUtils.clamp(value,0,1);syncStars();},
    setCloudStrength(value){uniforms.uClouds.value=THREE.MathUtils.clamp(value,0,1);},
    update(time,height,eye){uniforms.uTime.value=time;uniforms.uPixels.value=height;if(eye){root.position.copy(eye);uniforms.uRidge.value.subVectors(ridge,eye).normalize();}},
    snapshot:()=>({stars:starCount,bandStars:bandCount,paintedSky:true,castsLight:false,starsEnabled:enabled,starsVisible:stars.visible,
      starDensity:uniforms.uStars.value,cloudStrength:uniforms.uClouds.value,time:+uniforms.uTime.value.toFixed(2)})};
}
