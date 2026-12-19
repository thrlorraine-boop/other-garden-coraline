import * as THREE from 'three';

// Visible moon, shadow caster and water highlight share one world-space ray.
export const moonPosition=new THREE.Vector3(-18.1,13.0,-10.25);
export const moonDirection=moonPosition.clone().normalize();
export function createMoonLighting(scene){
  const sky=new THREE.HemisphereLight('#b0bed7','#29252f',.92);
  const key=new THREE.DirectionalLight('#c5d0e7',3.6);
  key.position.copy(moonPosition);key.target.position.set(0,0,0);key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:2,far:47});
  key.shadow.normalBias=.025;key.shadow.bias=-.00017;
  scene.add(sky,key,key.target);
  return {sky,key,coldLights:[{light:sky,base:.92},{light:key,base:3.6}]};
}

// A 3D sculpted moon that transitions into Coraline's seeing-stone button
// eclipse as moonlight is dimmed, and fades cleanly into the stars at zero.
export function createVisibleMoon({scene}){
  const group=new THREE.Group();group.name='Moon and seeing-stone eclipse';group.position.copy(moonPosition);group.userData.skipBatch=true;scene.add(group);
  const uniforms={
    uMoonPos:{value:moonPosition.clone()},
    uStrength:{value:.8},
    uMoonOn:{value:1},
    uEclipse:{value:0},
    uVisibility:{value:1},
    uCamFade:{value:1},
    uTime:{value:0}
  };
  const material=new THREE.ShaderMaterial({
    uniforms,
    transparent:true,
    depthWrite:false,
    depthTest:true,
    vertexShader:`varying vec3 vLocalDir;
      void main(){
        vLocalDir=normalize(position);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform vec3 uMoonPos;uniform float uStrength,uMoonOn,uEclipse,uVisibility,uCamFade,uTime;
      varying vec3 vLocalDir;
      float craterBowl(vec3 n,vec3 c,float r,out vec3 grad){
        vec3 diff=n-c;
        float dist=length(diff);
        float d=dist/r;
        float bowl=smoothstep(1.,0.,d);
        float rim=exp(-pow((d-.90)/.15,2.))*.34;
        grad=dist>1e-4?(diff/dist)*(smoothstep(1.,.15,d)*(1.-smoothstep(.88,1.15,d))):vec3(0.);
        return rim-bowl*.58;
      }
      float buttonHole(vec2 p,vec2 c,float r){
        return 1.-smoothstep(r-.016,r+.016,length(p-c));
      }
      float segDist(vec2 p,vec2 a,vec2 b){
        vec2 pa=p-a,ba=b-a;
        float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
        return length(pa-ba*h);
      }
      void main(){
        vec3 n=normalize(vLocalDir);
        vec3 viewFwd=normalize(cameraPosition-uMoonPos);
        vec3 worldUp=abs(viewFwd.y)>.98?vec3(0.,0.,1.):vec3(0.,1.,0.);
        vec3 viewRight=normalize(cross(worldUp,viewFwd));
        vec3 viewUp=cross(viewFwd,viewRight);
        float ndotv=max(dot(n,viewFwd),0.);
        vec2 bp=vec2(dot(n,viewRight),dot(n,viewUp));
        float r=length(bp);

        // 3D lunar maria and thumbprint craters across the full sphere (linear space).
        float mare=smoothstep(-.25,.65,sin(n.x*3.1+n.y*2.3)*cos(n.z*2.7-n.x*1.6)+.42*sin(n.y*5.4-n.z*4.1));
        float craters=0.;
        vec3 gAcc=vec3(0.),g;
        craters+=craterBowl(n,normalize(vec3(-.38,.28,.88)),.25,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(.31,-.18,.93)),.21,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(.08,.48,.87)),.17,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(-.15,-.44,.88)),.19,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(.56,.34,.75)),.15,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(-.58,-.12,.80)),.16,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(.45,.20,-.87)),.23,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(-.34,-.30,-.89)),.20,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(.12,.68,-.72)),.17,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(-.72,.45,-.52)),.19,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(.82,-.25,-.51)),.18,g);gAcc+=g;
        craters+=craterBowl(n,normalize(vec3(.02,-.76,.65)),.16,g);gAcc+=g;

        vec2 g2=vec2(dot(gAcc,viewRight),dot(gAcc,viewUp));
        float relief=dot(g2,normalize(vec2(-.55,.72)))*.24;
        float shade=clamp(.78-.26*mare+craters*.45+relief,.24,1.05);
        float limb=smoothstep(0.,.45,ndotv);
        vec3 fullColor=mix(vec3(.23,.18,.39),vec3(.58,.49,.80),shade)*(.68+.32*limb)*(.66+.42*uStrength);

        // Creeping button-stone eclipse shadow as moonlight dims.
        float e=clamp(uEclipse,0.,1.);
        vec2 shadowCenter=mix(vec2(1.92,.96),vec2(0.,0.),smoothstep(0.,.90,e));
        float shadowRadius=mix(1.10,.915,smoothstep(.60,1.,e));
        float shadowMask=1.-smoothstep(shadowRadius-.045,shadowRadius+.045,length(bp-shadowCenter));
        float eclipseShow=smoothstep(.22,.85,e)*shadowMask;

        // Shadowed obsidian clay disc with pressed button rim, 4 holes and faint thread X.
        vec3 darkClay=vec3(.014,.019,.030)*(.70+.30*shade);
        float buttonGroove=exp(-pow((r-.70)/.032,2.));
        darkClay+=vec3(.055,.12,.12)*buttonGroove*eclipseShow;

        float holes=0.;
        holes+=buttonHole(bp,vec2(-.19,.19),.064);
        holes+=buttonHole(bp,vec2(.19,.19),.064);
        holes+=buttonHole(bp,vec2(-.19,-.19),.064);
        holes+=buttonHole(bp,vec2(.19,-.19),.064);
        holes=clamp(holes,0.,1.);
        float thread=min(segDist(bp,vec2(-.19,-.19),vec2(.19,.19)),segDist(bp,vec2(-.19,.19),vec2(.19,-.19)));
        float threadMask=1.-smoothstep(.016,.034,thread);

        vec3 seeingGlow=vec3(.34,.76,.66)*(1.05+.12*sin(uTime*1.1));
        vec3 darkFace=mix(darkClay,seeingGlow,holes*.88*eclipseShow);
        darkFace=mix(darkFace,vec3(.006,.008,.012),threadMask*.75*eclipseShow);

        // Pale seeing-stone corona along the eclipsed lunar rim.
        float rimBand=exp(-pow((r-.945)/.055,2.))*smoothstep(.3,.98,r);
        float ang=r>.0001?atan(bp.y,bp.x):0.;
        float coronaWave=.86+.14*sin(ang*6.+uTime*.35);
        vec3 coronaColor=mix(vec3(.48,.42,.72),vec3(.38,.78,.68),e);
        vec3 surface=mix(fullColor,darkFace,shadowMask*smoothstep(.02,.25,e));
        surface+=coronaColor*rimBand*coronaWave*(.18+.95*e)*smoothstep(.15,.7,e);

        float edgeFade=smoothstep(0.,.07,ndotv);
        float alpha=edgeFade*uVisibility*uCamFade;
        if(alpha<.002)discard;
        gl_FragColor=vec4(surface*mix(.25,1.,uMoonOn),alpha);
      }`
  });
  material.emissiveIntensity=.8;
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(1.42,48,32),material);
  sphere.castShadow=false;sphere.receiveShadow=false;
  group.add(sphere);

  let haloMap=null;
  if(typeof document!=='undefined'){
    const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=128;
    const hc=haloCanvas.getContext('2d'),hg=hc.createRadialGradient(64,64,2,64,64,64);
    hg.addColorStop(0,'rgba(225,212,255,0.28)');hg.addColorStop(.35,'rgba(175,148,235,0.12)');hg.addColorStop(1,'rgba(129,90,207,0)');
    hc.fillStyle=hg;hc.fillRect(0,0,128,128);
    haloMap=new THREE.CanvasTexture(haloCanvas);
  }
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap,color:'#ffffff',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  halo.scale.set(11,11,1);
  group.add(halo);

  const craters={emissiveIntensity:.3};
  const toCam=new THREE.Vector3(),toMoon=new THREE.Vector3();
  function update(camera,target,time){
    uniforms.uTime.value=time;
    toCam.copy(camera.position).sub(target);
    toMoon.copy(moonPosition).sub(target);
    const moonDist=toMoon.length(),camDist=toCam.length();
    const align=camDist>.001&&moonDist>.001?toCam.normalize().dot(toMoon.normalize()):-1;
    const behindFade=1-THREE.MathUtils.smoothstep(align,.62,.86)*THREE.MathUtils.smoothstep(camDist,moonDist-3,moonDist+3);
    const nearFade=THREE.MathUtils.smoothstep(camera.position.distanceTo(moonPosition),9,16);
    const camFade=behindFade*nearFade;
    uniforms.uCamFade.value=camFade;
    halo.material.opacity*=camFade;
    group.visible=uniforms.uVisibility.value*camFade>.003;
  }
  return {group,material,craters,halo,uniforms,update};
}

