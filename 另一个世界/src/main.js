import * as THREE from 'three';
import { bindPanelDrag } from './panel-drag.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { bakeBatch } from './geometry-batch.js';
import { afterPaint,runBuildSteps } from './build-yield.js';
import { useCompactPointLights } from './light-shaders.js';
import { buildGarden } from './garden.js';
import {createSwingNook} from './swing-nook.js';
import { buildDetails } from './details.js';
import {createGardenSoilMaps,paintGardenSoilUV} from './garden-soil.js';
import { createUnderstory } from './understory.js';
import { createPorchCurios } from './porch-curios.js';
import { createPathBotany } from './path-botany.js';
import { createWalkways } from './walkways.js';
import { defaultAtmosphere } from './defaults.js';
import { createNightLighting } from './lighting.js';
import { createFence } from './ironwork.js';
import { createGardenLantern,createGardenGate } from './garden-lanterns.js';
import { createSpores } from './spores.js';
import { createNightSky } from './night-sky.js';
import { airEffectsLayer,createLowMist } from './low-mist.js';
import { createGhosts } from './ghosts.js';
import { createResidences } from './residences.js';
import { createFacadeDecor } from './facade.js';
import { createMoonLighting,createVisibleMoon } from './moon.js';
import { createWindowHaze } from './window-haze.js';
import { setupLanguage, t } from './language.js';
import { softReflectionLayer } from './water.js';
import { createAutoQuality } from './auto-quality.js';
import { scenePixelRatio } from './render-quality.js';
import { doorstepView, frameView, gardenView, reflectionForView, viewDescriptions } from './view-presets.js';
import { pathCurves, isPath, inBed, inRestArea, inHouse, inPorchCurio, lampPlans, furniturePlans, housePlans, islandPlan, auditLayout } from './layout.js';

const $ = (id) => document.getElementById(id);
setupLanguage();
function fail(message) { $('loading').hidden = true; $('error').hidden = false; $('error-message').textContent = message; }
$('retry').onclick = () => location.reload();
afterPaint().then(init).catch(e=>{console.error(e);fail(t('webglError'));});

async function init() {
  let seed = 70216;
  const random = () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; };
  const rand = (a,b) => a+(b-a)*random();
  const TAU = Math.PI*2, V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050610');
  scene.fog = new THREE.FogExp2('#070813', .0083);
  const canvas = $('scene');
  canvas.dataset.revision='garden-sewn-folio-38';
  const debugFromUrl=new URLSearchParams(location.search).get('debug')==='1';
  const debugTelemetry=()=>debugFromUrl||window.__SCENE_DEBUG__===true||canvas.dataset.debug==='true';
  let frameRequest=null,last=null,renderReady=false;
  function requestFrame(){
    if(renderReady&&frameRequest===null&&!document.hidden)frameRequest=requestAnimationFrame(animate);
  }
  canvas.dataset.palette='restrained botanical hues, indigo and teal, warm amber';
  const renderer = new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
  const initialQuality=Number($('quality').value)||1;
  let viewWidth=innerWidth,viewHeight=innerHeight,pixelRatio=scenePixelRatio(viewWidth,viewHeight,devicePixelRatio,initialQuality);
  let bufferWidth=Math.floor(viewWidth*pixelRatio),bufferHeight=Math.floor(viewHeight*pixelRatio);
  renderer.setDrawingBufferSize(viewWidth,viewHeight,pixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // One aggregate includes the pond reflection and post-processing passes.
  renderer.info.autoReset = false;
  const camera = new THREE.PerspectiveCamera(39,innerWidth/innerHeight,.1,160);
  camera.layers.enable(airEffectsLayer);
  const controls = new OrbitControls(camera,canvas);
  controls.enableDamping = true;
  controls.dampingFactor = .065;
  controls.minDistance = 3.6;
  controls.maxDistance = 85;
  controls.maxPolarAngle = Math.PI*.485;
  controls.minPolarAngle = .25;
  controls.enablePan = true;
  controls.autoRotateSpeed = .36;
  controls.target.set(-2.9,3.5,0);
  camera.position.set(22.2,17.2,30.8);
  controls.update();

  const mainTarget=new THREE.WebGLRenderTarget(bufferWidth,bufferHeight,{type:THREE.HalfFloatType});
  const composer = new EffectComposer(renderer,mainTarget);
  composer.setPixelRatio(1);
  composer.addPass(new RenderPass(scene,camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(bufferWidth,bufferHeight),.25,.3,1.6);
  composer.addPass(bloom);
  const finish = new ShaderPass({
    name:'Grain and display transform',
    uniforms:{tDiffuse:{value:null},time:{value:0}},
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform float time;varying vec2 vUv;
    void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;vec2 p=vUv-.5;float edge=dot(p,p);c*=1.-edge*.32;float n=fract(sin(dot(vUv*1200.+floor(time*12.),vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.006;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`
  });
  finish.needsSwap=false;
  composer.addPass(finish);
  // Grain, tone mapping and sRGB now run in one full-screen pass.

  // Bloom is image-only; no need to allocate depth on its eleven targets.
  for(const target of [bloom.renderTargetBright,...bloom.renderTargetsHorizontal,...bloom.renderTargetsVertical])target.depthBuffer=false;

  const {key:moonlight,coldLights}=createMoonLighting(scene);
  const windowHaze=createWindowHaze();
  function light(color,intensity,x,y,z,distance=9) { const l=new THREE.PointLight(color,intensity,distance,2);l.position.set(x,y,z);scene.add(l);return l; }
  const warmLights=[];

  // A small, locally generated clay grain. No textures or models are fetched.
  const tc=document.createElement('canvas');tc.width=tc.height=128;
  const cx=tc.getContext('2d'),pix=cx.createImageData(128,128);
  for(let i=0;i<pix.data.length;i+=4){const g=128+Math.floor(rand(-35,35));pix.data[i]=pix.data[i+1]=pix.data[i+2]=g;pix.data[i+3]=255;}
  cx.putImageData(pix,0,0);
  for(let i=0;i<140;i++){cx.strokeStyle=`rgba(255,255,255,${rand(.04,.14)})`;cx.beginPath();const x=rand(0,128),y=rand(0,128);cx.moveTo(x,y);cx.lineTo(x+rand(2,20),y+rand(-1,1));cx.stroke();}
  const clayTexture=new THREE.CanvasTexture(tc);clayTexture.wrapS=clayTexture.wrapT=THREE.RepeatWrapping;clayTexture.repeat.set(3,3);
  let windowTexture=null;
  if(typeof document!=='undefined'){
    const wc=document.createElement('canvas');wc.width=wc.height=256;const wctx=wc.getContext('2d');
    const vGrad=wctx.createLinearGradient(0,0,0,256);
    vGrad.addColorStop(0,'#d57a2c');
    vGrad.addColorStop(.18,'#ea9642');
    vGrad.addColorStop(.55,'#ffe092');
    vGrad.addColorStop(.82,'#f5ab50');
    vGrad.addColorStop(1,'#bd6220');
    wctx.fillStyle=vGrad;wctx.fillRect(0,0,256,256);
    const rGrad=wctx.createRadialGradient(128,145,10,128,145,115);
    rGrad.addColorStop(0,'rgba(255,248,220,0.85)');
    rGrad.addColorStop(.4,'rgba(255,210,110,0.45)');
    rGrad.addColorStop(1,'rgba(165,70,15,0)');
    wctx.fillStyle=rGrad;wctx.fillRect(0,0,256,256);
    wctx.fillStyle='rgba(65,30,42,0.32)';
    wctx.beginPath();wctx.moveTo(0,0);wctx.bezierCurveTo(55,40,65,110,42,165);wctx.bezierCurveTo(30,195,50,230,60,256);wctx.lineTo(0,256);wctx.closePath();wctx.fill();
    wctx.beginPath();wctx.moveTo(256,0);wctx.bezierCurveTo(201,40,191,110,214,165);wctx.bezierCurveTo(226,195,206,230,196,256);wctx.lineTo(256,256);wctx.closePath();wctx.fill();
    wctx.fillStyle='rgba(60,25,38,0.28)';
    wctx.beginPath();wctx.moveTo(0,0);wctx.lineTo(256,0);wctx.lineTo(256,22);
    for(let k=7;k>=0;k--){const cx=(k+.5)*32,cy=22+Math.sin((k+.5)/8*Math.PI)*12;wctx.quadraticCurveTo(cx,cy,k*32,18);}
    wctx.closePath();wctx.fill();
    windowTexture=new THREE.CanvasTexture(wc);windowTexture.colorSpace=THREE.SRGBColorSpace;
  }
  function mat(color,extra={}) {return new THREE.MeshStandardMaterial({color,roughness:.94,metalness:0,bumpMap:clayTexture,bumpScale:.035,...extra});}
  const M={
    soil:mat('#302936'),dirt:mat('#4c3e43'),edge:mat('#393743'),moss:mat('#364640'),moss2:mat('#495d4a'),
    pink:mat('#ac6c91'),pinkDark:mat('#704665'),lilac:mat('#81728f'),teal:mat('#426e7a'),
    trim:mat('#c7b0c0'),cream:mat('#d0c2bb'),roof:mat('#282c50'),roof2:mat('#393858'),roof3:mat('#444060'),
    wood:mat('#463a50'),bark:mat('#51435e'),leaf:mat('#29475a'),leaf2:mat('#3f5962'),iron:mat('#343448'),
    stone:mat('#6f7286'),stone2:mat('#62647c'),stone3:mat('#858394'),gold:mat('#ad7a4d'),
    window:mat('#ef9c42',{emissive:'#ff9a36',emissiveMap:windowTexture,map:windowTexture,emissiveIntensity:1.9,roughness:.7,bumpScale:.01}),
    cyan:mat('#5cdfe7',{emissive:'#46dce9',emissiveIntensity:1.65,side:THREE.DoubleSide}),
    blue:mat('#708aee',{emissive:'#667fff',emissiveIntensity:1.4,side:THREE.DoubleSide}),
    magenta:mat('#dd7bc8',{emissive:'#e15dd3',emissiveIntensity:1.45,side:THREE.DoubleSide}),
    mushroom:mat('#a496e5',{emissive:'#ab79ea',emissiveIntensity:.75,side:THREE.DoubleSide}),
    gills:mat('#d6c0fa',{emissive:'#ba83f0',emissiveIntensity:1.6}),
    heart:mat('#a8ebea',{emissive:'#a2fff1',emissiveIntensity:2.5}),
  };
  M.palaceWindow=mat('#f4c183',{emissive:'#ffb357',emissiveMap:windowTexture,map:windowTexture,roughness:.58,bumpScale:.007});
  const palaceRoof={
    slates:['#32334e','#3e405b','#4d4b67'].map(color=>mat(color,{roughness:.85,bumpScale:.019})),
    fascia:mat('#b5a7ba',{roughness:.76,emissive:'#8575a0',emissiveIntensity:0}),bead:mat('#70657e',{roughness:.72}),
    flashing:mat('#9989a8',{roughness:.68,metalness:.14,emissive:'#746590',emissiveIntensity:0}),ridge:mat('#534d69',{roughness:.78,metalness:.12})
  };
  // Tiny coherent deformations preserve seams while avoiding perfectly machined surfaces.
  function wobble(geo,amount=.025) {
    const a=geo.attributes.position;
    for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);a.setXYZ(i,x+Math.sin(y*5.7+z*7.1)*amount,y+Math.sin(z*7.6+x*4.2)*amount,z+Math.sin(x*6.1+y*3.8)*amount);}
    geo.computeVertexNormals();return geo;
  }
  function mesh(geo,material,parent=scene,x=0,y=0,z=0) {const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.IcosahedronGeometry(1,1),lowPolyBall=new THREE.IcosahedronGeometry(1,0);
  function box(parent,material,x,y,z,sx,sy,sz,rz=0){const m=mesh(cube,material,parent,x,y,z);m.scale.set(sx,sy,sz);m.rotation.z=rz;return m;}
  function ball(parent,material,x,y,z,sx,sy=sx,sz=sx){const m=mesh(sphere,material,parent,x,y,z);m.scale.set(sx,sy,sz);return m;}
  function line(parent,material,points,r=.04,segments=20){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),segments,r,5,false),material,parent);}
  function rod(parent,material,a,b,r=.04,r2=r,sides=6){const av=V(...a),bv=V(...b),delta=bv.clone().sub(av);const m=mesh(new THREE.CylinderGeometry(r2,r,delta.length(),sides),material,parent);m.position.copy(av.add(bv).multiplyScalar(.5));m.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return m;}
  const island=new THREE.Group();scene.add(island);
  const land=mesh(wobble(new THREE.CylinderGeometry(islandPlan.radius,islandPlan.radius-1.4,1.6,90,4),.16),M.edge,island,0,-.8,0);land.scale.z=islandPlan.depthScale;
  const coneMid=mesh(wobble(new THREE.CylinderGeometry(islandPlan.radius-1.3,islandPlan.radius-4.8,2.2,80,4),.2),M.soil,island,0,-2.6,0);coneMid.scale.z=islandPlan.depthScale;
  const coneKeel=mesh(wobble(new THREE.CylinderGeometry(islandPlan.radius-4.6,2.2,2.8,60,4),.22),M.dirt,island,0,-4.8,0);coneKeel.scale.z=islandPlan.depthScale;
  ball(island,M.bark,0,-6.1,0,2.6,1.4,2.2);
  rod(island,M.iron,[0,-5.8,0],[0,-7.2,0],.075);
  ball(island,M.gold,0,-7.25,0,.35,.48,.35);
  const soil=mat('#ffffff',{...createGardenSoilMaps(),bumpScale:.17,roughness:.97});
  const earth=mesh(paintGardenSoilUV(wobble(new THREE.CylinderGeometry(islandPlan.radius,islandPlan.radius,.25,90,1),.045)),soil,island,0,-.02,0);earth.scale.z=islandPlan.depthScale;
  // Wooden stage bracket trusses underneath the rim
  for(let i=0;i<16;i++){const a=i/16*TAU,r1=islandPlan.radius-1.8,r2=islandPlan.radius-4.2;rod(island,M.wood,[Math.cos(a)*r1,-1.6,Math.sin(a)*r1*.88],[Math.cos(a)*r2,-3.6,Math.sin(a)*r2*.88],.065,.045,6);}
  // Layered exposed earth, stones and sculpted wandering roots along the inverted cone keel
  for(let i=0;i<220;i++){const a=rand(0,TAU),v=rand(0,1),h=THREE.MathUtils.lerp(-.2,-5.6,v),r=THREE.MathUtils.lerp(islandPlan.radius-.4,2.2,v)*rand(.88,1.06);ball(island,i%4===0?M.dirt:i%4===1?M.stone2:M.edge,Math.cos(a)*r,h,Math.sin(a)*r*.88,rand(.18,.55),rand(.12,.28),rand(.18,.45));}
  for(let i=0;i<32;i++){const a=i/32*TAU,r=islandPlan.radius;line(island,M.bark,[V(Math.cos(a)*(r-1.5),-.05,Math.sin(a)*(r-1.5)*.88),V(Math.cos(a+.08)*(r-2.8),-1.8,Math.sin(a+.08)*(r-2.8)*.88),V(Math.cos(a+.18)*(r-6.2),-3.8,Math.sin(a+.18)*(r-6.2)*.88),V(Math.cos(a+.28)*1.8,-5.6,Math.sin(a+.28)*1.6)],.052,14);}
  const walkways=createWalkways({scene,M,mat,mesh,box,ball,line,rod,wobble,rand,V});
  canvas.dataset.walkways=JSON.stringify(walkways.snapshot());
  canvas.dataset.pathStones=String(walkways.placed.length);
  const houseRoot=new THREE.Group();scene.add(houseRoot);
  const shingles=[M.roof,M.roof2,M.roof3];
  function archShape(w,h){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,Math.PI,false);s.lineTo(-w/2,0);return s;}
  function buildWindow(parent,x,y,z,w=.64,h=1.12,round=true,hero=false){
    const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
    box(g,M.wood,0,h/2,-.025,w+.2,h+.17,.13);
    const shapeGeo=new THREE.ShapeGeometry(round?archShape(w,h):new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(w/2,h),new THREE.Vector2(-w/2,h)]));
    const uv=shapeGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+w/2)/w,uv.getY(i)/h);uv.needsUpdate=true;
    const pane=mesh(shapeGeo,hero?M.palaceWindow:M.window,g,0,0,.05);
    const muntin=hero?M.wood:M.trim;
    if(round){const pts=[V(-w/2-.055,-.035,.08),V(-w/2-.055,h-w/2,.08)];for(let i=0;i<=12;i++){const a=Math.PI-i/12*Math.PI;pts.push(V(Math.cos(a)*(w/2+.055),h-w/2+Math.sin(a)*(w/2+.055),.08));}pts.push(V(w/2+.055,-.035,.08));line(g,M.trim,pts,.045,24);}
    else{box(g,M.trim,0,h+.04,.1,w+.13,.075,.1);box(g,M.trim,-w/2-.045,h/2,.1,.08,h,.1);box(g,M.trim,w/2+.045,h/2,.1,.08,h,.1);}
    box(g,M.trim,0,-.055,.13,w+.27,.12,.28);
    box(g,muntin,0,h*.46,.11,w,hero?.056:.045,.07);
    box(g,muntin,0,h*.49,.11,hero?.056:.045,h*.98,.07);
    // Painted shutters and a small curtain, visible as silhouettes over the warm glass.
    for(const s of [-1,1]){box(g,M.pinkDark,s*(w/2+.18),h*.45,.02,.2,h*.9,.09,s*.025);for(let i=0;i<7;i++)box(g,M.trim,s*(w/2+.18),h*.1+i*h*.11,.075,.15,.025,.025);}
    windowHaze.add(g,w,h,round,hero?1.13:1);
    return pane;
  }
  function gable(parent,w,d,base,peak,material,offset=.22,hero=false){
    const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(offset,peak-base);shape.closePath();
    const front=mesh(new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}),material,parent,0,base,-d/2);
    const h=peak-base,tiles=hero?palaceRoof.slates:shingles;
    // Roof tiles follow each sloped plane; every row is very slightly misaligned.
    for(const side of [-1,1]){
      const edge=side*(w/2+.25),ridge=offset,dx=edge-ridge,len=Math.hypot(dx,h);
      const angle=-Math.atan2(h,dx);
      const panel=box(parent,tiles[0],(edge+ridge)/2,base+h/2,0,len+.2,.15,d+.6);panel.rotation.z=angle;
      const rows=Math.max(5,Math.floor(len/.25)),cols=Math.floor((d+.5)/.32);
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        const f=(row+.4)/rows;
        const tile=box(parent,tiles[Math.floor(rand(0,3))],ridge+dx*f,peak-h*f+.11,-d/2-.12+(col+.5)*(d+.4)/cols,.31,.065,(d+.45)/cols+.035);
        tile.scale.x=len/rows+.055;tile.rotation.z=angle+rand(-.017,.017);tile.rotation.y=rand(-.025,.025);
      }
      rod(parent,hero?palaceRoof.fascia:M.trim,[edge,base+.03,d/2+.36],[ridge,peak+.07,d/2+.36],hero?.092:.075);
      rod(parent,hero?palaceRoof.fascia:M.trim,[edge,base+.03,-d/2-.36],[ridge,peak+.07,-d/2-.36],.065);
      if(hero){
        // The fascia has a raised bead and projecting slate gutter; the ridge
        // and front edge read as separate layers, even at the overview scale.
        rod(parent,palaceRoof.bead,[edge,base-.095,d/2+.396],[ridge,peak-.05,d/2+.396],.038).name='Palace gable beading';
        rod(parent,palaceRoof.flashing,[edge,base+.014,-d/2-.30],[edge,base+.014,d/2+.47],.048).name='Palace slate gutter';
        for(let i=0;i<7;i++){
          const f=(i+.54)/7,x=ridge+dx*f,y=peak-h*f;
          const end=box(parent,palaceRoof.bead,x,y-.125,d/2+.316,.097,.17,.134);end.rotation.z=angle+Math.PI/2;
        }
      }
    }
    rod(parent,hero?palaceRoof.ridge:M.iron,[offset,peak+.1,-d/2-.4],[offset+.1,peak+.15,d/2+.4],hero?.106:.07);
    if(hero)for(let k=0;k<12;k++){
      const cap=box(parent,palaceRoof.flashing,offset+.01,peak+.152,(k-5.5)*(d+.51)/12,.19,.088,.075);
      cap.rotation.y=-.06;cap.name='Pressed palace ridge cap';
    }
    return front;
  }
  function tower(parent,x,z,y,height,r,material){
    const g=new THREE.Group();parent.add(g);g.position.set(x,y,z);g.rotation.z=-.045;
    mesh(wobble(new THREE.CylinderGeometry(r*.9,r,height,8,3),.025),material,g,0,height/2,0);
    for(let level=0;level<3;level++){
      const ring=mesh(new THREE.CylinderGeometry(r+.08,r+.08,.08,8),M.trim,g,0,height*(level+1)/3-.08,0);
      if(level<2)for(let k=0;k<5;k++){const a=k/8*TAU;const wg=new THREE.Group();wg.position.set(Math.sin(a)*(r+.015),height*(level+.3)/3,Math.cos(a)*(r+.015));wg.rotation.y=a;g.add(wg);buildWindow(wg,0,0,0,r*.65,height*.22,true);}
    }
    const roofH=r*3.15;
    const roof=mesh(wobble(new THREE.ConeGeometry(r*1.28,roofH,8,5),.055),palaceRoof.slates[0],g,.07,height+roofH/2,0);roof.rotation.z=-.08;
    for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;rod(g,palaceRoof.ridge,[Math.sin(a)*r*1.28,height+.03,Math.cos(a)*r*1.28],[.17,height+roofH,0],.036);}
    for(let i=0;i<7;i++){const f=i/8;const ring=mesh(new THREE.TorusGeometry(r*1.28*(1-f),.025,4,8),i===0?palaceRoof.flashing:palaceRoof.slates[2],g,.07+f*.08,height+f*roofH,0);ring.rotation.x=Math.PI/2;}
    rod(g,M.iron,[.18,height+roofH-.05,0],[.26,height+roofH+.6,0],.03);
    ball(g,M.gold,.26,height+roofH+.6,0,.075);
  }
  function chimney(parent,x,y,z){
    const g=new THREE.Group();parent.add(g);g.position.set(x,y,z);g.rotation.z=.13;
    box(g,M.pinkDark,0,.7,0,.53,1.5,.55);
    for(let j=0;j<8;j++){box(g,M.trim,0,j*.18,0,.55,.018,.57);for(let k=-1;k<2;k++)box(g,M.trim,k*.18+(j%2)*.08,j*.18+.08,.284,.017,.15,.015);}
    box(g,M.cream,0,1.45,0,.73,.18,.72);box(g,M.iron,0,1.55,0,.44,.07,.44);
  }
  const residences=createResidences({houseRoot,housePlans,M,mat,mesh,box,ball,line,rod,leaf,wobble,rand,V,window:buildWindow,gable,tower,chimney,light,warmLights,windowHaze});
  const facade=createFacadeDecor({roots:residences.roots,M,mat,mesh,box,ball,line,rod,leaf,V});
  canvas.dataset.residences=JSON.stringify(residences.bounds.map(({name,box:b})=>({name,min:b.min.toArray(),max:b.max.toArray()})));

  // Black iron garden fence and a crooked arched gateway at the entrance.
  const fence=createFence({scene,M,mat,mesh,ball,line,rod,V,islandPlan});
  const gate=createGardenGate({scene,M,mesh,box,ball,line,rod,V,islandPlan});
  canvas.dataset.gateStyle=gate.name;
  // A sign painted onto wood, made with a local canvas texture.
  const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=128;
  const sc=signCanvas.getContext('2d');sc.fillStyle='#343044';sc.fillRect(0,0,512,128);sc.strokeStyle='#94829d';sc.lineWidth=4;sc.strokeRect(8,8,496,112);sc.fillStyle='#d6bfd9';sc.font='24px Georgia';sc.textAlign='center';sc.fillText('THE OTHER GARDEN',256,75);
  const signTex=new THREE.CanvasTexture(signCanvas);signTex.colorSpace=THREE.SRGBColorSpace;
  mesh(new THREE.BoxGeometry(1.48,.27,.07),mat('#ffffff',{map:signTex,bumpMap:null}),gate,0,3.19,.03);

  // Long curled leaves, sculpted from a tapered strip with a raised central vein.
  function leaf(parent,start,end,width=.2,material=M.leaf){
    const dir=end.clone().sub(start),side=V(-dir.z,0,dir.x).normalize();if(side.length()<.1)side.set(1,0,0);
    const positions=[],indices=[],uv=[];
    for(let i=0;i<=8;i++){const t=i/8,p=start.clone().lerp(end,t);p.y+=Math.sin(t*Math.PI)*.18;const w=Math.sin(t*Math.PI)*width;
      for(let s=-1;s<=1;s++){const q=p.clone().addScaledVector(side,w*s);q.y+=s===0?.045:0;positions.push(q.x,q.y,q.z);uv.push(t,(s+1)/2);}
      if(i<8){const b=i*3;indices.push(b,b+3,b+1,b+1,b+3,b+4,b+1,b+4,b+2,b+2,b+4,b+5);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    const m=mesh(g,material,parent);m.userData.leafStrip=true;m.material.side=THREE.DoubleSide;return m;
  }
  const garden=await runBuildSteps(buildGarden({scene,M,mat,mesh,box,ball,line,rod,leaf,wobble,rand,random,V}));
  garden.bounce.receive(soil);
  canvas.dataset.water=JSON.stringify(garden.waterSnapshot());
  // Check original meshes before batching, only when opening the diagnostic view.
  if(debugTelemetry()){
    scene.updateMatrixWorld(true);
    const residenceParts=[],plantIntersections=[],bounds=new THREE.Box3(),overlap=new THREE.Box3(),size=V();
    for(const root of residences.roots)root.traverse(o=>{if(o.isMesh)residenceParts.push({name:root.name,box:new THREE.Box3().setFromObject(o)});});
    for(const zone of garden.zones)for(const [index,p] of zone.plants.entries()){
      bounds.setFromObject(p.g);
      const hit=residenceParts.find(part=>{
        overlap.copy(bounds).intersect(part.box);
        overlap.getSize(size);
        return Math.min(size.x,size.y,size.z)>.025;
      });
      if(hit)plantIntersections.push({plant:zone.id,index,house:hit.name,position:p.base.toArray()});
    }
    canvas.dataset.architectureAudit=JSON.stringify({plantIntersections});
  }

  await afterPaint();
  const pathBotany=createPathBotany({scene,M,mat,mesh,ball,line,rod,rand,random,V,garden});
  const understory=createUnderstory({scene,M,mat,mesh,box,ball,line,rod,leaf,V,garden,pathFlowers:pathBotany.clumps});canvas.dataset.understory=JSON.stringify(understory.snapshot());
  const nearbyGround=[...pathBotany.clumps,...understory.verge,...understory.flowerDrifts,...understory.doorstep,...understory.sewnDetails,...understory.props];
  const swingNook=createSwingNook({scene,mat,mesh,box,ball,line,leaf,V,bounce:garden.bounce,containsPond:garden.containsPond,neighbors:nearbyGround});
  const gardenOrnaments=[...nearbyGround,...swingNook.footprint];
  // Ferns, grasses and low foliage fill the gaps without hiding the winding path.
  const groundCover=new THREE.Group();scene.add(groundCover);
  for(let i=0;i<650;i++){
    const a=rand(0,TAU),r=Math.sqrt(random())*(islandPlan.radius-1),x=Math.cos(a)*r,z=Math.sin(a)*r*.88;
    if(isPath(x,z,.45)||garden.containsPond(x,z,.65)||inBed(x,z,.1)||inRestArea(x,z,.45)||inHouse(x,z,.4)||inPorchCurio(x,z,.35)||garden.groundPlants.some(p=>p.free&&Math.hypot(x-p.x,z-p.z)<p.r+.22))continue;
    const h=rand(.16,.5),start=groundCover.children.length;
    for(let k=0;k<3;k++){const aa=rand(0,TAU);leaf(groundCover,V(x,.16,z),V(x+Math.sin(aa)*h,.18+h,z+Math.cos(aa)*h),h*.15,i%3?M.leaf:M.leaf2);}
    if(i%5===0)ball(groundCover,M.moss2,x,.15,z,.25,.11,.2);
    if(gardenOrnaments.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+Math.max(.31,h+.07)))groundCover.remove(...groundCover.children.slice(start));
  }
  // Tall route lamps, a directed swing lamp and a low garden cage have
  // separate silhouettes. Their posts stand outside the path footprint.
  const lanterns=[],lampMaterial=M.window.clone();
  const lampPathSamples=pathCurves.flatMap(curve=>curve.getSpacedPoints(60));
  const swingPlan=furniturePlans.find(plan=>plan.id==='swing');
  function nearestLampPathPoint(x,z){
    let nearest=null,distance=Infinity;
    for(const point of lampPathSamples){
      const d=Math.hypot(point.x-x,point.z-z);
      if(d<distance){nearest=point;distance=d;}
    }
    return nearest;
  }
  function lantern({x,z,scale=1,angle=0,style='path',id}){
    const g=new THREE.Group();g.name=`Lamp ${id}`;g.position.set(x,.14,z);g.scale.setScalar(scale);g.rotation.y=angle;scene.add(g);
    const aim=style==='path'?nearestLampPathPoint(x,z):style==='petal'?{x:swingPlan.x-.33,z:swingPlan.z+.03}:null;
    if(aim)g.rotation.y=Math.atan2(-(aim.z-z),aim.x-x);
    const l=createGardenLantern({g,style,M,glass:lampMaterial,mat,mesh,box,ball,line,rod,V});
    g.updateMatrixWorld(true);const lp=l.getWorldPosition(V()),base=style==='path'?12:5.8;
    let bulb;
    if(style==='path'||style==='petal'){
      bulb=new THREE.SpotLight(style==='petal'?'#edd7b8':'#ffbd79',base,5.5,.72,.85,2);bulb.position.copy(lp);
      bulb.target.position.set(aim.x,style==='petal'?1.02:.15,aim.z);scene.add(bulb,bulb.target);
    }else bulb=light('#ffbd79',base,lp.x,lp.y,lp.z,3);
    lanterns.push({g:l,bulb,base,phase:rand(0,TAU),fixed:style!=='path'});
  }
  lampPlans.forEach(lantern);

  await afterPaint();
  const details=await runBuildSteps(buildDetails({scene,M,mat,mesh,box,ball,line,rod,leaf,wobble,rand,random,V,isPath,garden,gardenOrnaments}));
  const porchCurios=createPorchCurios({scene,mat,mesh,box,ball,line,rod,leaf,V,facade});canvas.dataset.porchCurios=JSON.stringify(porchCurios.snapshot());
  const mushroomData=garden.zones.find(z=>z.id==='mushrooms').root.userData.mushrooms;
  canvas.dataset.mushroomSculpture=JSON.stringify({count:mushroomData.length,stages:[0,1,2].map(stage=>mushroomData.filter(p=>p.stage===stage).length)});
  canvas.dataset.bridgeDecor=JSON.stringify(scene.getObjectByName('Moon vine footbridge').userData.decorations);
  pathBotany.scatterPetals();
  canvas.dataset.pathBotany=JSON.stringify(pathBotany.snapshot());
  if(debugTelemetry())canvas.dataset.layoutAudit=JSON.stringify(auditLayout());
  canvas.dataset.plantCounts=JSON.stringify(garden.counts);

  // The moon transitions into an eclipsed button-stone silhouette as moonlight dims.
  const moon=createVisibleMoon({scene});
  const moonGroup=moon.group;
  canvas.dataset.moonLighting=JSON.stringify({visible:moonGroup.position.toArray(),source:moonlight.position.toArray(),frontFill:false});

  const sky=createNightSky({scene,random});
  const lowMist=createLowMist(scene);
  const ghosts=createGhosts({scene});
  const spores=createSpores({scene,garden,random,rand});
  const night=createNightLighting({scene,renderer,facade,windowMaterial:M.window,palaceMoonTrim:[palaceRoof.fascia,palaceRoof.flashing],palaceGlazing:[M.palaceWindow,residences.roots[0].getObjectByName('Palace door fanlight').material],windowHaze,windows:warmLights,lanternMaterial:lampMaterial,lanterns,moon:moon.material,moonCraters:moon.craters,halo:moon.halo,spores,ghosts,coldLights,garden});
  night.update(0);
  moon.update(camera,controls.target,0);
  // Concentrate occlusion on the hero building. The other houses retain
  // their patterned spill and fixtures, without additional shadow samplers.
  const palace=residences.roots[0];
  for(const l of warmLights)l.castShadow=l.parent===palace&&l.userData.canCastShadow===true;
  for(const {lamp} of facade.lights)lamp.castShadow=lamp.parent===palace&&lamp.userData.canCastShadow===true;
  useCompactPointLights(scene);
  let shadowSamplers=0,projectedSamplers=0;
  scene.traverse(o=>{if(o.isLight&&o.castShadow)shadowSamplers++;if(o.isSpotLight&&o.map)projectedSamplers++;});
  canvas.dataset.lightTextures=JSON.stringify({shadows:shadowSamplers,projections:projectedSamplers,max:renderer.capabilities.maxTextures});
  // Keep the normal scene on layer 0; cheaper profiles reflect only structures that
  // are legible in a rippled pool. Tag before batching so these never merge
  // with material-sharing ground cover or plants outside the reflection.
  const reflectionRoots=[houseRoot,sky.root,moonGroup,scene.getObjectByName('Moon vine footbridge'),...garden.fountains.flatMap(f=>[f.root,f.lid])];
  for(const root of reflectionRoots)root?.traverse(o=>o.layers.enable(softReflectionLayer));
  scene.traverse(o=>{if(o.isLight)o.layers.enable(softReflectionLayer);});

  // Draw alternate scenery batches only in Soft. The lower-poly ground
  // retains positions and colors, while leaf strips use three spans, not eight.
  await afterPaint();
  const qualityMeshes=[];
  const batchStats={indexedBatches:0,vertexSlots:0,expandedSlots:0};
  const groundRoots=new Set([groundCover,details.cover,details.terrain]);
  const dynamicRoots=new Set([...lanterns.map(x=>x.g),moonGroup,sky.root,lowMist.mesh,ghosts.root,swingNook.pivot,...garden.dynamicRoots]);
  const softLeafIndices=[];
  for(const [row,next] of [[0,3],[3,5],[5,8]]){
    const a=row*3,b=next*3;softLeafIndices.push(a,b,a+1,a+1,b,b+1,a+1,b+1,a+2,a+2,b+1,b+2);
  }
  function appendBatch(buckets,key,o,transform,quality,simple=false){
    if(!buckets.has(key))buckets.set(key,{material:o.material,entries:[],shadow:o.castShadow,receive:o.receiveShadow,layers:o.layers.mask,quality});
    const isRoundGround=o.geometry===sphere||o.parent===details.terrain&&o.geometry.type==='IcosahedronGeometry'&&o.geometry.parameters.detail===1;
    buckets.get(key).entries.push({geometry:simple&&isRoundGround?lowPolyBall:o.geometry,transform,
      indices:simple&&o.userData.leafStrip?softLeafIndices:undefined,constants:garden.vertexConstants.get(o)});
  }
  const batchDebug=debugTelemetry();
  async function publishBatches(buckets,parent=scene,animated=false){
    let deadline=performance.now()+24;
    for(const {material,entries,shadow,receive,layers,quality} of buckets.values()){
      const merged=bakeBatch(entries,material);
      if(batchDebug){
        batchStats.indexedBatches+=Number(!!merged.index);
        batchStats.vertexSlots+=merged.attributes.position.count;
        batchStats.expandedSlots+=merged.index?.count??merged.attributes.position.count;
      }
      const m=mesh(merged,material,parent);
      m.castShadow=!animated&&shadow;m.receiveShadow=receive;m.layers.mask=layers;
      if(quality)qualityMeshes.push({mesh:m,quality});
      // Drop the procedural input as soon as this batch is ready.
      entries.length=0;
      if(performance.now()>=deadline){await afterPaint();deadline=performance.now()+24;}
    }
    buckets.clear();
  }
  scene.updateMatrixWorld(true);
  const buckets=new Map(),originals=[],wp=new THREE.Vector3();
  scene.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material))return;
    let ground=false;
    for(let p=o;p;p=p.parent){if(dynamicRoots.has(p))return;if(groundRoots.has(p))ground=true;}
    wp.setFromMatrixPosition(o.matrixWorld);
    const chunk=wp.z<-2.2?'n':(wp.z>5.2?'s':'c');
    const key=`${o.material.id}:${o.castShadow}:${o.receiveShadow}:${chunk}:${o.layers.mask}`;
    const simplify=ground&&(o.userData.leafStrip||o.geometry===sphere||o.parent===details.terrain&&o.geometry.type==='IcosahedronGeometry'&&o.geometry.parameters.detail===1);
    const quality=o.userData.quality||(simplify?'full':undefined);
    appendBatch(buckets,`${key}:${quality}`,o,o.matrixWorld,quality);
    if(simplify)appendBatch(buckets,`${key}:soft`,o,o.matrixWorld,'soft',true);
    originals.push(o);
  });
  await publishBatches(buckets);
  for(const o of originals)o.removeFromParent();
  originals.length=0;
  // Plant pivots, delays and emissive materials still share the original
  // shader; the Soft batches only omit small secondary vein lines.
  const identity=new THREE.Matrix4();
  for(const root of dynamicRoots){
    if(root.userData.skipBatch)continue;
    const localBuckets=new Map(),remove=[];
    const worldAligned=root.matrixWorld.equals(identity),inverse=root.matrixWorld.clone().invert();
    root.traverse(o=>{
      if(!o.isMesh||Array.isArray(o.material))return;
      const transform=worldAligned?o.matrixWorld:new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld),quality=o.userData.quality;
      appendBatch(localBuckets,`${o.material.id}:${o.receiveShadow}:${o.layers.mask}:${quality}`,o,transform,quality);
      remove.push(o);
    });
    await publishBatches(localBuckets,root,true);
    for(const o of remove)o.removeFromParent();
  }

  if(debugTelemetry())canvas.dataset.geometryBatches=JSON.stringify(batchStats);

  let paused=false,elapsed=0,currentView=0,transition=null,uiHidden=false,framedByPreset=true;
  canvas.dataset.paused='false';
  let doorstepFocus=0;
  const autoQuality=createAutoQuality();
  let qualityMode=$('quality').value,qualityLevel,qualityWarmUntil=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let motionReduced=reduced.matches;
  reduced.addEventListener('change',e=>{motionReduced=e.matches;if(motionReduced){garden.stopFlowerExchange();controls.autoRotate=false;$('autorotate').checked=false;}requestFrame();});
  function updateReflectionQuality(){garden.setReflectionQuality(reflectionForView(currentView,qualityLevel??initialQuality,!!transition));}
  function applyViewFrame({pos,target,fov}){
    camera.position.copy(pos);controls.target.copy(target);camera.fov=fov;
    camera.updateProjectionMatrix();controls.update();
  }
  function selectView(index,instant=false){
    requestFrame();
    autoQuality.clear();qualityWarmUntil=performance.now()+1200;
    if(index!==gardenView||!instant)garden.stopFlowerExchange();
    currentView=index;framedByPreset=true;const frame=frameView(index,innerWidth,innerHeight);
    canvas.dataset.view=String(index+1);
    if(!instant){controls.autoRotate=false;$('autorotate').checked=false;}
    document.querySelectorAll('.view-button[data-view]').forEach(b=>{const active=Number(b.dataset.view)===index;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});
    $('view-description').textContent=t(viewDescriptions[index]);document.querySelector('.caption-index').textContent=`0${index+1} / 0${viewDescriptions.length}`;
    document.querySelector('.intro').classList.toggle('departed',index!==0);
    if(instant||motionReduced||(index===gardenView&&paused)){transition=null;applyViewFrame(frame);}
    else transition={start:performance.now(),flowerCue:index===gardenView&&!paused,from:camera.position.clone(),targetFrom:controls.target.clone(),to:frame.pos,targetTo:frame.target,fovFrom:camera.fov,fovTo:frame.fov};
    updateReflectionQuality();
  }
  selectView(0,true);
  controls.addEventListener('change',requestFrame);
  controls.addEventListener('start',()=>{transition=null;garden.stopFlowerExchange();framedByPreset=false;});
  // The canvas exposes its current view for inspection. Only real preset
  // buttons may receive a click handler; never bind its data-view marker.
  document.querySelectorAll('.view-button[data-view]').forEach(b=>b.onclick=()=>selectView(Number(b.dataset.view)));
  $('reset').onclick=()=>{controls.autoRotate=false;$('autorotate').checked=false;selectView(0);};
  const settings=$('settings'),settingsTrigger=$('settings-toggle');
  const panelDrag=bindPanelDrag(settings,$('settings-drag'));
  function setSettings(open,focusTarget=null){
    if(open&&uiHidden)setUI(false);
    if(!open)panelDrag.release();
    settings.hidden=!open;
    settingsTrigger.setAttribute('aria-expanded',String(open));
    if(open)panelDrag.fit();
    focusTarget?.focus({preventScroll:true});
  }
  settingsTrigger.onclick=()=>setSettings(settings.hidden,settings.hidden?$('settings-title'):settingsTrigger);
  $('settings-close').onclick=()=>setSettings(false,settingsTrigger);
  const settingsPages=['atmosphere','garden','water','camera'];
  function settingsTab(name,focus=false){
    for(const n of settingsPages){const active=n===name;$(n+'-panel').hidden=!active;$(n+'-tab').setAttribute('aria-selected',String(active));$(n+'-tab').tabIndex=active?0:-1;}
    settings.querySelector('.panel-scroll').scrollTop=0;if(focus)$(name+'-tab').focus();
  }
  for(const [index,n] of settingsPages.entries()){$(n+'-tab').onclick=()=>settingsTab(n);$(n+'-tab').onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?3:(index+(e.key==='ArrowLeft'?3:1))%4;settingsTab(settingsPages[next],true);}};}
  function syncGardenState(){
    requestFrame();
    canvas.dataset.gardenLights=garden.zones.map(z=>z.on?'1':'0').join('');canvas.dataset.fountainState=garden.fountains.map(f=>f.on?'1':'0').join('');
    canvas.dataset.awakenings=String(Number(canvas.dataset.awakenings||0)+1);
    canvas.dataset.windEnabled=String($('plant-sway').checked);canvas.dataset.windStrength=$('sway').value;canvas.dataset.lamps=String($('path-lamps').checked);canvas.dataset.bridgeClearance=garden.clearance.toFixed(2);
  }
  for(const zone of garden.zones)$('glow-'+zone.id).onchange=()=>{garden.setZone(zone.id,$('glow-'+zone.id).checked,!motionReduced);syncGardenState();};
  for(const fountain of garden.fountains)$('fountain-'+fountain.id).onchange=()=>{garden.setFountain(fountain.id,$('fountain-'+fountain.id).checked);syncGardenState();};
  $('wake-garden').onclick=()=>{garden.wakeAll(!motionReduced);for(const z of garden.zones)$('glow-'+z.id).checked=true;syncGardenState();};
  $('sleep-garden').onclick=()=>{for(const z of garden.zones){garden.setZone(z.id,false,!motionReduced);$('glow-'+z.id).checked=false;}syncGardenState();};
  $('plant-sway').onchange=()=>{garden.setWind($('plant-sway').checked,Number($('sway').value)/100);syncGardenState();};
  $('path-lamps').onchange=()=>{night.set('lanterns',$('path-lamps').checked);syncGardenState();};
  for(const [id,group] of [['moonlight','moon'],['window-lights','windows'],['facade-lights','facade'],['pumpkin-lights','pumpkins'],['spore-lights','spores'],['ghost-lights','ghosts']])$(id).onchange=()=>night.set(group,$(id).checked);
  syncGardenState();
  function pause(){
    paused=!paused;canvas.dataset.paused=String(paused);requestFrame();
    if(paused){garden.stopFlowerExchange();if(transition)transition.flowerCue=false;}
  }
  function slider(id,fn){$(id).addEventListener('input',()=>{const n=Number($(id).value);$(id+'-value').textContent=n+'%';fn(n);});}
  const atmosphereSliders=[['moon-strength','moonStrength'],['mist','haze'],['facade-strength','facadeStrength'],['spore-strength','sporeStrength'],['spore-count','sporeDensity'],['sway','sway'],['flow','fountainHeight'],
    ['low-mist-density','lowMistDensity'],['star-density','starDensity'],['cloud-veil','cloudStrength']];
  slider('moon-strength',v=>night.setMoonStrength(v/100));
  slider('facade-strength',v=>facade.setStrength(v/100));
  slider('mist',v=>night.setHaze(v/100));
  const airToggles=[['low-mist',lowMist.setEnabled],['stars',sky.setStarsEnabled]];
  for(const [id,set] of airToggles)$(id).onchange=()=>{set($(id).checked);garden.invalidateReflection();requestFrame();};
  slider('low-mist-density',v=>lowMist.setDensity(v/100));
  slider('star-density',v=>{sky.setStarDensity(v/100);garden.invalidateReflection();});
  slider('cloud-veil',v=>{sky.setCloudStrength(v/100);garden.invalidateReflection();});
  slider('spore-strength',v=>spores.setStrength(v/100));
  slider('spore-count',v=>spores.setDensity(v/100));
  $('ghost-count').addEventListener('input',()=>{const n=Number($('ghost-count').value);$('ghost-count-value').textContent=String(n);ghosts.setCount(n);});
  slider('flow',v=>{garden.setFlow(v/100);canvas.dataset.fountainHeight=String(v);});
  slider('sway',v=>{garden.setWind($('plant-sway').checked,v/100);syncGardenState();});
  function restoreAtmosphere(){
    for(const [id,set] of airToggles){$(id).checked=true;set(true);}
    for(const [id,key] of atmosphereSliders){
      $(id).value=String(Math.round(defaultAtmosphere[key]*100));$(id).dispatchEvent(new Event('input'));
    }
  }
  $('restore-atmosphere').onclick=restoreAtmosphere;
  restoreAtmosphere();
  $('autorotate').onchange=()=>{controls.autoRotate=$('autorotate').checked;transition=null;garden.stopFlowerExchange();if(controls.autoRotate)framedByPreset=false;if(controls.autoRotate&&motionReduced){toast(t('wanderNotice'));}};
  // Keep light/shadow counts stable across profiles. Changing counts changes
  // every lit shader (including its water-reflected variant), not just one light.
  function applyQuality(q){
    if(q===qualityLevel)return;
    const soft=q===1;
    if(qualityLevel===undefined||soft!==(qualityLevel===1)){
      for(const entry of qualityMeshes)entry.mesh.visible=entry.quality===(soft?'soft':'full');
      if(qualityMeshes.some(entry=>entry.mesh.castShadow))renderer.shadowMap.needsUpdate=true;
    }
    qualityLevel=q;
    updateReflectionQuality();
    canvas.dataset.quality=soft?'soft':q>=2?'fine':'balanced';
    qualityWarmUntil=performance.now()+1200;
    syncRenderSize();
    requestFrame();
  }
  // A paused scene still responds to switches and sliders, including synthetic input from Reset.
  $('settings').addEventListener('input',requestFrame,true);
  $('settings').addEventListener('change',requestFrame,true);
  function selectQuality(){
    qualityMode=$('quality').value;canvas.dataset.qualityMode=qualityMode==='auto'?'auto':'manual';
    autoQuality.reset();
    applyQuality(qualityMode==='auto'?autoQuality.level:Number(qualityMode));
  }
  $('quality').onchange=selectQuality;
  selectQuality();
  let toastTimer;
  function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2800);}
  $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('experience').requestFullscreen();}catch{toast(t('fullscreenError'));}};
  function updateDynamicLanguage(){document.title=t('pageTitle');$('view-description').textContent=t(viewDescriptions[currentView]);$('fullscreen').setAttribute('aria-label',t(document.fullscreenElement?'exitFullAria':'fullAria'));$('fullscreen').dataset.tip=t(document.fullscreenElement?'exitFull':'full');canvas.dataset.language=document.documentElement.lang;}
  document.addEventListener('fullscreenchange',updateDynamicLanguage);document.addEventListener('languagechange',updateDynamicLanguage);updateDynamicLanguage();
  let lastTap=null;
  function setUI(hidden){
    uiHidden=hidden;lastTap=null;
    if(hidden)setSettings(false);
    $('experience').classList.toggle('ui-hidden',hidden);
    $('toast').hidden=true;
    document.querySelectorAll('.interface').forEach(el=>el.inert=hidden||el.classList.contains('departed'));
  }
  $('hide-ui').onclick=()=>{setUI(true);canvas.focus();};
  canvas.addEventListener('dblclick',()=>{if(uiHidden)setUI(false);});
  canvas.addEventListener('pointerdown',e=>{
    if(!uiHidden||e.pointerType==='mouse'||!e.isPrimary)return;
    lastTap={...lastTap,downX:e.clientX,downY:e.clientY,downAt:performance.now(),moved:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!lastTap||e.pointerType==='mouse'||!e.isPrimary)return;
    if(Math.hypot(e.clientX-lastTap.downX,e.clientY-lastTap.downY)>16)lastTap.moved=true;
  });
  canvas.addEventListener('pointerup',e=>{
    if(!uiHidden||e.pointerType==='mouse'||!e.isPrimary||!lastTap)return;
    const now=performance.now(),shortTap=!lastTap.moved&&now-lastTap.downAt<280;
    if(!shortTap){lastTap=null;return;}
    if(lastTap.prevAt&&now-lastTap.prevAt<340&&Math.hypot(e.clientX-lastTap.prevX,e.clientY-lastTap.prevY)<36){
      setUI(false);
    }else{
      lastTap={prevAt:now,prevX:e.clientX,prevY:e.clientY};
    }
  });
  const controlShortcuts=new Map([['w',$('wake-garden')],['s',$('sleep-garden')],['m',$('moonlight')],['r',$('autorotate')]]);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){setUI(false);setSettings(false,canvas);return;}
    if(e.isComposing||e.target.closest('input,select,textarea,[contenteditable]:not([contenteditable="false"])')||e.ctrlKey||e.altKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    const shortcut=controlShortcuts.get(key);
    if(shortcut){e.preventDefault();if(!e.repeat)shortcut.click();return;}
    if(key==='h'){e.preventDefault();if(!e.repeat){setUI(!uiHidden);canvas.focus();}return;}
    if(key==='j'){e.preventDefault();if(!e.repeat)setSettings(settings.hidden,settings.hidden?$('settings-title'):canvas);return;}
    if(/^[1-4]$/.test(e.key)){e.preventDefault();if(!e.repeat)selectView(Number(e.key)-1);return;}
    if(e.target.closest('button,a,#settings'))return;
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)pause();}
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();transition=null;framedByPreset=false;const offset=camera.position.clone().sub(controls.target),s=new THREE.Spherical().setFromVector3(offset);
      if(e.key==='ArrowLeft')s.theta-=.1;if(e.key==='ArrowRight')s.theta+=.1;if(e.key==='ArrowUp')s.phi-=.08;if(e.key==='ArrowDown')s.phi+=.08;
      s.phi=THREE.MathUtils.clamp(s.phi,.25,Math.PI*.485);camera.position.copy(controls.target).add(V().setFromSpherical(s));controls.update();
    }
  });
  function syncRenderSize(){
    const width=innerWidth,height=innerHeight,ratio=scenePixelRatio(width,height,devicePixelRatio,qualityLevel??initialQuality);
    if(width!==viewWidth||height!==viewHeight){camera.aspect=width/height;camera.updateProjectionMatrix();}
    if(width!==viewWidth||height!==viewHeight||ratio!==pixelRatio){
      viewWidth=width;viewHeight=height;pixelRatio=ratio;
      renderer.setDrawingBufferSize(width,height,ratio);
    }
    const w=Math.floor(width*ratio),h=Math.floor(height*ratio);
    if(w!==bufferWidth||h!==bufferHeight){bufferWidth=w;bufferHeight=h;composer.setSize(w,h);}
  }
  addEventListener('resize',()=>{
    syncRenderSize();requestFrame();autoQuality.clear();qualityWarmUntil=performance.now()+1200;
    if(!framedByPreset)return;
    const frame=frameView(currentView,innerWidth,innerHeight);
    // Retarget an in-flight move; don't jump to its end or replay its flower cue.
    if(transition)Object.assign(transition,{to:frame.pos,targetTo:frame.target,fovTo:frame.fov});
    else applyViewFrame(frame);
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(t('contextError'));});
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  document.addEventListener('visibilitychange',()=>{
    last=null;
    autoQuality.clear();qualityWarmUntil=performance.now()+1200;
    if(document.hidden&&frameRequest!==null){cancelAnimationFrame(frameRequest);frameRequest=null;}
    else if(!document.hidden)requestFrame();
  });
  let lastLightState={};
  window.__sceneDebug={snapshot:()=>({
    renderBuffer:{width:bufferWidth,height:bufferHeight,pixelRatio},
    lightLevels:lastLightState,ghosts:ghosts.snapshot(),spores:spores.snapshot(),facade:facade.snapshot(),
    windowHaze:windowHaze.snapshot(),water:garden.waterSnapshot(),fountainPhysics:garden.fountains.map(f=>f.motion.snapshot()),
    nightSky:sky.snapshot(),lowMist:lowMist.snapshot(),gardenAnimation:garden.snapshot(),swing:swingNook.snapshot(),simulationTime:+elapsed.toFixed(2)
  })};
  let frames=0,sampleFrames=0,frameTime=0,drawSum=0,triangleSum=0,sampledQuality;
  function animate(now){
    frameRequest=null;
    if(document.hidden){last=null;return;}
    // The first queued animation timestamp can predate a long synchronous
    // scene build. Never integrate the garden or gravity backwards.
    const realDelta=last===null?0:Math.max(0,(now-last)/1000),delta=Math.min(realDelta,.06);last=now;
    const uiDelta=Math.min(realDelta,.2),motionDelta=paused?0:uiDelta;
    if(!motionReduced)elapsed+=motionDelta;
    swingNook.update(elapsed,motionReduced);
    garden.update(uiDelta,elapsed,!motionReduced,motionDelta);
    const focusTarget=currentView===doorstepView&&framedByPreset?1:0;
    doorstepFocus=motionReduced?focusTarget:THREE.MathUtils.damp(doorstepFocus,focusTarget,5,uiDelta);
    if(Math.abs(doorstepFocus-focusTarget)<.003)doorstepFocus=focusTarget;
    const lightState=night.update(uiDelta,doorstepFocus);
    lastLightState=lightState;
    const t=elapsed;
    for(const l of lanterns)if(!l.fixed){
      const angle=Math.sin(t*.65+l.phase)*.016;
      const py=l.g.userData.pivotY||.38,orig=l.g.userData.origPos||l.g.position;
      l.g.position.x=orig.x+py*Math.sin(angle);
      l.g.position.y=orig.y+py*(1-Math.cos(angle));
      l.g.rotation.z=angle;
    }
    spores.update(elapsed,bufferHeight,!motionReduced,pixelRatio);
    ghosts.update(uiDelta,elapsed,currentView===gardenView);
    finish.uniforms.time.value=elapsed;
    if(transition){const t=THREE.MathUtils.clamp((now-transition.start)/2100,0,1),e=1-Math.pow(1-t,4);camera.position.lerpVectors(transition.from,transition.to,e);controls.target.lerpVectors(transition.targetFrom,transition.targetTo,e);const fov=THREE.MathUtils.lerp(transition.fovFrom,transition.fovTo,e);if(fov!==camera.fov){camera.fov=fov;camera.updateProjectionMatrix();}if(t===1){if(transition.flowerCue&&!paused&&!motionReduced)garden.startFlowerExchange();transition=null;}}
    const rotate=controls.autoRotate;controls.autoRotate=rotate&&!paused;const cameraMoved=controls.update(delta);controls.autoRotate=rotate;
    updateReflectionQuality();
    moon.update(camera,controls.target,elapsed);
    sky.update(elapsed,bufferHeight,camera.position);
    lowMist.update(elapsed,lightState.moon);
    const idle=paused&&frames>=2&&!transition&&!cameraMoved&&doorstepFocus===focusTarget&&!garden.hasPendingWake(!motionReduced)&&
      !spores.hasPendingWake(elapsed,!motionReduced)&&!night.fading()&&!ghosts.fading();
    // Capture the final reflected light state before parking the render loop.
    if(idle)garden.invalidateReflection();
    const debug=debugTelemetry();
    renderer.info.reset();
    const renderStart=debug?performance.now():0;
    if(frames<2)garden.setReflectionEnabled(frames===1);
    composer.render();
    frames++;
    if(debug){
      canvas.dataset.renderFrames=String(frames);canvas.dataset.renderIdle=String(idle);
      canvas.dataset.camera=JSON.stringify({position:camera.position.toArray(),target:controls.target.toArray(),fov:camera.fov,preset:framedByPreset});
      canvas.dataset.swing=JSON.stringify(swingNook.snapshot());
      canvas.dataset.lightLevels=JSON.stringify(lightState);
      canvas.dataset.ghosts=JSON.stringify(ghosts.snapshot());
      canvas.dataset.spores=JSON.stringify(spores.snapshot());
      canvas.dataset.facade=JSON.stringify(facade.snapshot());
      canvas.dataset.windowHaze=JSON.stringify(windowHaze.snapshot());
      canvas.dataset.fountainPhysics=JSON.stringify(garden.fountains.map(f=>f.motion.snapshot()));
      canvas.dataset.nightSky=JSON.stringify(sky.snapshot());
      canvas.dataset.lowMist=JSON.stringify(lowMist.snapshot());
      canvas.dataset.water=JSON.stringify(garden.waterSnapshot());
      canvas.dataset.drawCalls=String(renderer.info.render.calls);
      canvas.dataset.triangles=String(renderer.info.render.triangles);
      const sampleKey=`${canvas.dataset.quality}:${currentView}`;
      if(sampledQuality!==sampleKey){
        sampledQuality=sampleKey;sampleFrames=frameTime=drawSum=triangleSum=0;
        delete canvas.dataset.meanDrawCalls;delete canvas.dataset.meanTriangles;delete canvas.dataset.fps;
      }
      if(!transition&&realDelta>0){sampleFrames++;frameTime+=realDelta;drawSum+=renderer.info.render.calls;triangleSum+=renderer.info.render.triangles;}
      if(sampleFrames===60){
        sampleFrames=0;
        canvas.dataset.renderMs=(performance.now()-renderStart).toFixed(1);
        canvas.dataset.fps=(60/frameTime).toFixed(1);frameTime=0;
        canvas.dataset.meanDrawCalls=(drawSum/60).toFixed(0);
        canvas.dataset.meanTriangles=(triangleSum/60).toFixed(0);drawSum=triangleSum=0;
      }
      canvas.dataset.gardenAnimation=JSON.stringify(garden.snapshot());
      canvas.dataset.simulationTime=elapsed.toFixed(2);
    }else{sampledQuality=undefined;}
    if(qualityMode==='auto'){
      if(paused||transition||now<qualityWarmUntil||frames<3)autoQuality.clear();
      else{
        const next=autoQuality.sample(realDelta);
        if(next!==qualityLevel)applyQuality(next);
      }
    }
    if(frames===2){$('loading').classList.add('done');setTimeout(()=>$('loading').hidden=true,550);canvas.dataset.ready='true';canvas.dataset.houses='3';canvas.dataset.regions=String(garden.zones.length);canvas.dataset.fountains='2';}
    if(idle&&frameRequest===null){last=null;sampledQuality=undefined;}
    else requestFrame();
  }
  // On drivers with parallel compilation, warm the HDR scene shader while
  // the loading screen remains responsive. Don't compile the sRGB variant.
  if(renderer.extensions.has('KHR_parallel_shader_compile')){
    await afterPaint();
    // compile() also walks offscreen objects and unused material slots.
    // Match the renderer's actual drawables and valid multi-material groups.
    const warmScene=new THREE.Scene(),seen=new Map();
    scene.traverseVisible(o=>{
      if(!o.material||!o.layers.test(camera.layers))return;
      const materials=Array.isArray(o.material)?o.geometry.groups.map(g=>o.material[g.materialIndex]):[o.material];
      for(const material of materials){
        if(!material?.isMaterial||!material.visible)continue;
        const key=`${o.type}:${o.geometry.attributes.color?.itemSize??0}:${!!o.instanceColor}`;
        if(!seen.has(material))seen.set(material,new Set());
        if(seen.get(material).has(key))continue;
        seen.get(material).add(key);
        const drawable=Object.create(o);drawable.material=material;
        // A lightweight representative needs only the render traits/geometry.
        drawable.children=[];warmScene.children.push(drawable);
      }
    });
    let warming;
    renderer.setRenderTarget(composer.readBuffer);
    try{warming=renderer.compileAsync(warmScene,camera,scene);}finally{renderer.setRenderTarget(null);}
    await warming;
  }
  renderReady=true;
  requestFrame();
}
