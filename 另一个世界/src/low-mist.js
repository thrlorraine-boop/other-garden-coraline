import * as THREE from 'three';
import {defaultAtmosphere} from './defaults.js';

// These world-space patches hug the water and the island's rear edge. None
// crosses the central porch/steps corridor. One mesh, one material, no noise map.
export const lowMistPatches=Object.freeze([
  // x, y, z, half-length, half-depth, yaw, gain
  [-2.61,.46,.91,1.70,.70,.27,.92],
  [ 2.91,.45,.87,1.52,.65,-.27,.94],
  [-2.87,.45,2.56,1.50,.60,-.20,.81],
  [ 2.98,.46,2.68,1.33,.57,.19,.71],
  [-8.39,.60,-6.72,2.23,.79,.62,.64],
  [-4.56,.57,-9.15,2.66,.83,.15,.74],
  [ .03,.61,-10.48,2.96,.90,.04,.78],
  [ 5.16,.58,-9.04,2.76,.89,-.25,.75],
  [ 9.01,.59,-6.00,2.01,.70,-.64,.60]
]);

export const airEffectsLayer=2;
export function createLowMist(scene){
  const positions=[],coords=[],indices=[],segments=6;
  for(const [i,[x,y,z,rx,rz,yaw,gain]] of lowMistPatches.entries()){
    const c=Math.cos(yaw),s=Math.sin(yaw),base=positions.length/3;
    for(let j=0;j<=2;j++)for(let k=0;k<=segments;k++){
      const u=2*k/segments-1,v=j-1,along=u*rx,side=v*rz;
      positions.push(x+along*c-side*s,y+.082*Math.cos(u*2.3+i*.86)*(1-.38*Math.abs(v))+.086*v,z+along*s+side*c);
      coords.push(u,v,i*.73,gain);
      if(j<2&&k<segments){const a=base+j*(segments+1)+k,b=a+segments+1;indices.push(a,b,a+1,a+1,b,b+1);}
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('aMist',new THREE.Float32BufferAttribute(coords,4));geo.setIndex(indices);
  const uniforms={uTime:{value:0},uDensity:{value:defaultAtmosphere.lowMistDensity},uMoon:{value:defaultAtmosphere.moonStrength}};
  const material=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:true,
    vertexShader:`attribute vec4 aMist;varying vec4 vMist;varying vec3 vWorld;
      void main(){vMist=aMist;vWorld=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime,uDensity,uMoon;varying vec4 vMist;varying vec3 vWorld;
      void main(){vec2 p=vMist.xy;float phase=vMist.z,t=uTime;
        float gap=.16*sin(p.x*4.3+phase-t*.15)+.094*sin(p.x*7.8+phase*1.9+t*.081);
        float outer=1.-smoothstep(.14,.99,abs(p.x));
        float taper=.22+.42*outer;
        float a=(1.-smoothstep(.02,taper,abs(p.y-gap)))*outer;
        float folds=.63+.20*sin(p.x*7.6+p.y*5.8+phase-t*.25)+.17*sin(p.x*12.1-p.y*7.3+.8*phase-t*.14);
        float nearFade=smoothstep(.85,3.0,length(cameraPosition-vWorld));
        a*=folds*nearFade*vMist.w*uDensity*(.16+.34*uMoon);
        if(a<.003)discard;
        vec3 c=mix(vec3(.040,.062,.086),vec3(.195,.290,.327),uMoon);
        gl_FragColor=vec4(c,a);
      }`});
  const mesh=new THREE.Mesh(geo,material);mesh.name='Low pond and perimeter mist';mesh.layers.set(airEffectsLayer);
  mesh.renderOrder=-2;mesh.userData.skipBatch=true;scene.add(mesh);
  let enabled=true;
  const sync=()=>{mesh.visible=enabled&&uniforms.uDensity.value>0;};
  return {mesh,setEnabled(value){enabled=value;sync();},setDensity(value){uniforms.uDensity.value=THREE.MathUtils.clamp(value,0,1);sync();},
    update(time,moon){uniforms.uTime.value=time;uniforms.uMoon.value=moon;},
    snapshot:()=>({enabled,visible:mesh.visible,density:uniforms.uDensity.value,patches:lowMistPatches.length,time:uniforms.uTime.value})};
}
