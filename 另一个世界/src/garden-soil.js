import * as THREE from 'three';
import {islandPlan} from './layout.js';

const clamp=THREE.MathUtils.clamp, mix=THREE.MathUtils.lerp;
const hash=(x,z)=>{let n=Math.imul(x,0x6d2b79f5)^Math.imul(z,0x1b873593);n=Math.imul(n^(n>>>15),0x85ebca6b);return ((n^(n>>>13))>>>0)/4294967295;};
function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
const extent=islandPlan.radius+.12;

// A mottled felt-like moss carpet over damp purple-brown humus. Fine grains
// and shallow dents stay in the material rather than floating as decals.
export function createGardenSoilMaps(size=512){
  const rgb=new Uint8Array(size*size*4),relief=new Uint8Array(rgb.length);
  const humus=[66,53,60],loam=[101,83,77],shale=[77,93,105],moss=[79,117,96],lichen=[108,130,111];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=((i+.5)/size-.5)*2*extent,z=((j+.5)/size-.5)*2*extent;
    const broad=noise(x*.61+67,z*.66-19),patch=noise(20+x*1.45,13+z*1.38),grit=noise(x*6.3+34,z*6.3-28),dust=hash(i+63,j+11);
    const grain=.57*grit+.43*dust,gravel=Math.max(0,noise(81+x*9.7,14+z*10.8)-.73)*3.7;
    const velvet=THREE.MathUtils.smoothstep(broad*.59+patch*.41,.26,.68);
    const damp=THREE.MathUtils.smoothstep(noise(x*.81-12,z*.78+24),.32,.74)*.76;
    const flecks=THREE.MathUtils.smoothstep(grit*.73+patch*.27,.61,.91)*.48,d=(j*size+i)*4;
    for(let k=0;k<3;k++){
      const earth=mix(mix(humus[k],loam[k],patch*.79),shale[k],damp);
      const carpet=mix(moss[k],lichen[k],flecks);
      rgb[d+k]=Math.round(clamp(mix(earth,carpet,velvet)+(grain-.5)*21+gravel*23-5*(1-patch)**2,0,255));
    }
    const bump=Math.round(clamp((.39+.15*broad+.10*patch+.21*(grain-.5)+gravel*.18)*255,0,255));
    relief[d]=relief[d+1]=relief[d+2]=bump;relief[d+3]=rgb[d+3]=255;
  }
  function map(data,color=false){
    const texture=new THREE.DataTexture(data,size,size);texture.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
    texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;texture.anisotropy=4;texture.needsUpdate=true;return texture;
  }
  return {map:map(rgb,true),bumpMap:map(relief)};
}

export function paintGardenSoilUV(geometry){
  const a=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<a.count;i++)uv.setXY(i,.5+a.getX(i)/(extent*2),.5+a.getZ(i)*islandPlan.depthScale/(extent*2));
  uv.needsUpdate=true;return geometry;
}
