import * as THREE from 'three';
import {islandPlan} from './layout.js';

// Two packed RGBA planes (one channel per plant family) add soft diffuse
// bounce to existing surfaces. No floating decals and no light per blossom.
export function createBotanicalBounce(zones){
  const size=256,extent=islandPlan.radius,fields=zones.map(()=>new Float32Array(size*size));
  const pixel=x=>(x/extent*.5+.5)*size-.5;
  function deposit(zone,x,z,radius,energy){
    const field=fields[zone.type],cx=pixel(x),cz=pixel(z),r=radius*size/(2*extent);
    for(let j=Math.max(0,Math.ceil(cz-r));j<=Math.min(size-1,Math.floor(cz+r));j++){
      for(let i=Math.max(0,Math.ceil(cx-r));i<=Math.min(size-1,Math.floor(cx+r));i++){
        const u=((i-cx)**2+(j-cz)**2)/(r*r);
        if(u<1)field[j*size+i]+=energy*(1-u)**2;
      }
    }
  }
  const data=new Uint8Array(size*size*8);
  const texture=new THREE.DataTexture(data,size,size*2);texture.minFilter=texture.magFilter=THREE.LinearFilter;
  const tints=['#75d7df','#c2a2f1','#ffc380','#b6e1df','#e5a1b8','#b1e4cd','#d5e5a7','#f67b64'];
  const colors=tints.map(tint=>new THREE.Color(tint));
  const uniforms={uBotanicalField:{value:texture},uBotanicalTint:{value:colors.map(c=>c.clone())}};
  const vertex='varying vec3 vBounceWorld;\n';
  const fragment=`uniform sampler2D uBotanicalField;
    uniform vec3 uBotanicalTint[8];
    vec4 botanicalField(float bank,vec2 xz){
      vec2 uv=xz/${(extent*2).toFixed(2)}+.5;
      uv=clamp(uv,${.5/size},${1-.5/size});
      return texture2D(uBotanicalField,vec2(uv.x,(uv.y+bank)*.5));
    }
    vec3 botanicalBounce(vec2 xz){
      vec4 a=botanicalField(0.,xz),b=botanicalField(1.,xz);
      return a.x*uBotanicalTint[0]+a.y*uBotanicalTint[1]+a.z*uBotanicalTint[2]+a.w*uBotanicalTint[3]
        +b.x*uBotanicalTint[4]+b.y*uBotanicalTint[5]+b.z*uBotanicalTint[6]+b.w*uBotanicalTint[7];
    }\n`;
  function receive(material){
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=vertex+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nvBounceWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=vertex+fragment+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float bounceNormal=.36+.64*max(0.,dot(normal,viewMatrix[1].xyz));
        vec3 bounce=botanicalBounce(vBounceWorld.xz)*bounceNormal;
        outgoingLight+=diffuseColor.rgb*bounce*(1.-smoothstep(.48,.80,vBounceWorld.y));
        #include <opaque_fragment>`);
    };
    material.customProgramCacheKey=()=> 'botanical-surface-bounce';
    return material;
  }
  return {deposit,receive,uniforms,fragment,
    bake:()=>{
      fields.forEach((field,i)=>{
        const start=(i>>2)*size*size*4+(i%4);
        for(let j=0;j<field.length;j++)data[start+j*4]=Math.round(255*(1-Math.exp(-field[j])));
      });
      texture.needsUpdate=true;
    },
    update:()=>zones.forEach((z,i)=>uniforms.uBotanicalTint.value[i].copy(colors[i]).multiplyScalar(z.level))
  };
}
