import * as THREE from 'three';

// Depth-tested veils follow the panes rather than facing the camera. Pane
// attributes survive geometry batching, so all windows share one draw call.
export function createWindowHaze(){
  const material=new THREE.ShaderMaterial({
    uniforms:{uLight:{value:1}},transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec4 aPane;varying float vGain;varying vec2 vUv;varying vec3 vPane,vNormal,vWorld;
      void main(){vUv=uv;vPane=aPane.xyz;vGain=aPane.w;vWorld=(modelMatrix*vec4(position,1.)).xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
    fragmentShader:`uniform float uLight;varying float vGain;varying vec2 vUv;varying vec3 vPane,vNormal,vWorld;
      float boxSdf(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
      void main(){float w=vPane.x,h=vPane.y;vec2 p=(vUv-.5)*vec2(w+.8,h+.8);p.y+=h*.5;
        float d=boxSdf(p-vec2(0.,h*.5),vec2(w*.5,h*.5));
        if(vPane.z>1.5){d=length(p-vec2(0.,h*.5))-w*.5;}
        else if(vPane.z>.5){float base=h-w*.5;d=min(boxSdf(p-vec2(0.,base*.5),vec2(w*.5,base*.5)),length(p-vec2(0.,base))-w*.5);}
        float outside=max(d,0.);float glow=(.20*exp(-outside*outside*130.)+.065*exp(-outside*outside*19.))*smoothstep(-.085,.015,d);
        float face=pow(max(dot(normalize(vNormal),normalize(cameraPosition-vWorld)),0.),1.1);
        float a=glow*uLight*face*vGain;if(a<.001)discard;gl_FragColor=vec4(vec3(1.,.58,.25)*1.55,a);}`
  });
  let count=0;
  return {material,add(parent,w,h,arched,gain=1){
    const geometry=new THREE.PlaneGeometry(w+.8,h+.8);
    geometry.setAttribute('aPane',new THREE.Float32BufferAttribute(Array.from({length:4},()=>[w,h,arched==='circle'?2:arched?1:0,gain]).flat(),4));
    const veil=new THREE.Mesh(geometry,material);veil.position.set(0,h*.5,.175);veil.name='Warm glazing haze';veil.castShadow=false;veil.receiveShadow=false;parent.add(veil);count++;
  },setLevel:value=>{material.uniforms.uLight.value=value;},snapshot:()=>({panes:count,level:material.uniforms.uLight.value})};
}
