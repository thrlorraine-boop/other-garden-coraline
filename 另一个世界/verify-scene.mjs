import * as THREE from 'three';
import assert from 'node:assert/strict';
import {createGardenSoilMaps,paintGardenSoilUV} from './src/garden-soil.js';
import {createGarden} from './src/garden.js';
import {bakeBatch} from './src/geometry-batch.js';
import {mushroomCapRadius} from './src/mushrooms.js';
import {mirrorClusters,flowerExchange,flowerExchangeDuration} from './src/featured-flowers.js';
import {createNightLighting,lightFade} from './src/lighting.js';
import {createAutoQuality} from './src/auto-quality.js';
import {frameView,reflectionForView,palaceView,poolView,doorstepView,gardenView} from './src/view-presets.js';
import {createSpores,sporeAge,sporeEnvelope,sporeSpecies,heartPetalStarts,mirrorRippleStarts} from './src/spores.js';
import {scenePixelRatio,finePixelBudget} from './src/render-quality.js';
import {createMoonLighting,createVisibleMoon,moonPosition,moonDirection} from './src/moon.js';
import {createWindowHaze} from './src/window-haze.js';
import {createFacadeDecor} from './src/facade.js';
import {createPorchCurios} from './src/porch-curios.js';
import {createUnderstory} from './src/understory.js';
import {createPathBotany} from './src/path-botany.js';
import {createNightSky} from './src/night-sky.js';
import {airEffectsLayer,createLowMist,lowMistPatches} from './src/low-mist.js';
import {createGhosts,ghostCapacity,ghostPosition,ghostScale,ghostTailSway} from './src/ghosts.js';
import {createMarginFlowers,planVioletMargin} from './src/margin-flowers.js';
import {createGardenLantern,createGardenGate} from './src/garden-lanterns.js';
import {createEntrance,createPorch} from './src/entrances.js';
import {createWalkways} from './src/walkways.js';
import {defaultAtmosphere} from './src/defaults.js';
import {sporeMotions,sporeOffset} from './src/spore-motion.js';
import {GRAVITY,jetVelocity,ballistic} from './src/fountain.js';
import {clampPanelPosition} from './src/panel-drag.js';
import {createSwingNook} from './src/swing-nook.js';
import {auditLayout,bedPlans,bedHeight,bedRadiusAt,pathDistance,pathHeight,pathCurves,entrancePlans,bridgePlan,furniturePlans,swingApproach,lampPlans,topiaryPlans,scarletTreePlan,inHouse,isPath,inBed,islandPlan,fitsGardenPocket} from './src/layout.js';

assert.deepEqual(clampPanelPosition(-99,999,360,500,1280,720),{x:12,y:208});
assert.deepEqual(clampPanelPosition(800,-9,296,336,320,360),{x:12,y:12});
assert.deepEqual(clampPanelPosition(23,41,200,180,390,844),{x:23,y:41});
const autoQuality=createAutoQuality();
const sample=(hz,seconds)=>{for(let i=0;i<hz*seconds;i++)autoQuality.sample(1/hz);};
assert.equal(autoQuality.level,1,'Auto must open in Soft');
sample(60,4);autoQuality.clear();sample(60,4);assert.equal(autoQuality.level,1,'Short or interrupted runs must not promote');
sample(60,3);assert.equal(autoQuality.level,1.5,'A sustained smooth run should reach Balanced');
sample(25,4);assert.equal(autoQuality.level,1,'Auto must fall back after sustained load');
sample(60,8);assert.equal(autoQuality.level,1,'A failed promotion must not repeatedly retry');
autoQuality.reset();sample(60,7);assert.equal(autoQuality.level,1.5,'Reselecting Auto should reopen the promotion path');
for(const view of [palaceView,poolView,doorstepView,gardenView]){
  const wide=frameView(view,1280,720),narrow=frameView(view,390,844);
  assert(!wide.pos.equals(narrow.pos)&&!wide.target.equals(narrow.target),'Each preset needs independent portrait framing');
  for(const [width,height] of [[320,900],[390,844],[720,920],[1280,720]]){
    const {pos,target,fov}=frameView(view,width,height),length=pos.distanceTo(target);
    assert(length>=3.6&&length<=85&&fov>=39&&fov<75,'Preset outside camera control or field-of-view limits');
  }
  const waterside=view===poolView||view===gardenView;
  assert.equal(reflectionForView(view,1,false),waterside?'detail':'overview');
  assert.equal(reflectionForView(view,1.5,false),waterside?'full':'overview');
  assert.equal(reflectionForView(view,2,false),waterside?'fine':'overview');
  assert.equal(reflectionForView(view,2,true),'overview');
}
function presetCamera(view,width,height){
  const {pos,target,fov}=frameView(view,width,height),camera=new THREE.PerspectiveCamera(fov,width/height,.1,160);
  camera.position.copy(pos);camera.lookAt(target);camera.updateMatrixWorld(true);
  return camera;
}
for(const [view,width,height] of [[palaceView,390,844],[gardenView,390,844],[gardenView,2559,1438]]){
  const camera=presetCamera(view,width,height);
  const rimX=Array.from({length:36},(_,i)=>{
    const angle=i*Math.PI/18;
    return new THREE.Vector3(Math.cos(angle)*islandPlan.radius,0,Math.sin(angle)*islandPlan.radius*islandPlan.depthScale).project(camera).x;
  });
  assert(rimX.every(x=>Math.abs(x)<.96),'Overview cuts off the island rim');
  if(view===gardenView&&width>height){
    const screenWidth=(Math.max(...rimX)-Math.min(...rimX))/2;
    assert(screenWidth>.73&&screenWidth<.80,'Garden island should fill about three quarters of the desktop frame');
  }
}
const frontDoor=()=>entrancePlans[0].world(0,entrancePlans[0].front,1.6);
const doorstepCamera=presetCamera(doorstepView,2448,1345),gardenCamera=presetCamera(gardenView,2559,1438);
const doorInDoorstep=frontDoor().project(doorstepCamera),doorInGarden=frontDoor().project(gardenCamera);
const bridgeEntry=new THREE.Vector3(-bridgePlan.landing,.3,bridgePlan.z).project(doorstepCamera);
assert(Math.abs(doorInDoorstep.x)<.1&&doorInDoorstep.y>.15&&doorInDoorstep.y<.35,'Doorstep keeps the front door near center');
assert(bridgeEntry.x>.05&&bridgeEntry.x<.35&&bridgeEntry.y<-.6&&bridgeEntry.y>-.9,'Doorstep keeps the bridge in the right foreground');
assert(doorInGarden.x>.22&&doorInGarden.x<.4,'Garden looks across the island with the palace to the right');
const scarletBase=new THREE.Vector3(scarletTreePlan.x,.12,scarletTreePlan.z).project(gardenCamera);
assert(Math.abs(scarletBase.x)<.06&&scarletBase.y<-.22&&scarletBase.y>-.33,'Garden keeps the scarlet tree near the center foreground');

const scene=new THREE.Scene(),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,...extra});
const M=Object.fromEntries(['moss2','cream','bark','wood','stone','stone2','leaf','leaf2','gold','dirt','iron','edge'].map(n=>[n,mat('#888888')]));
const mesh=(g,m,p=scene,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;};
const ball=(p,m,x,y,z,sx,sy=sx,sz=sx)=>{const o=mesh(new THREE.IcosahedronGeometry(1,1),m,p,x,y,z);o.scale.set(sx,sy,sz);return o;};
const box=(p,m,x,y,z,sx,sy,sz)=>{const o=mesh(new THREE.BoxGeometry(1,1,1),m,p,x,y,z);o.scale.set(sx,sy,sz);return o;};
const line=(p,m,points,r=.04,segments=20)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),segments,r,5,false),m,p);
const rod=(p,m,a,b,r=.04)=>{const start=V(...a),end=V(...b),d=end.clone().sub(start),o=mesh(new THREE.CylinderGeometry(r,r,d.length(),6),m,p);o.position.copy(start.add(end).multiplyScalar(.5));o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;};
const leaf=(p,a,b,w,m)=>line(p,m,[a,a.clone().lerp(b,.5).add(V(0,.1,0)),b],.01,4);
let seed=7;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},rand=(a,b)=>a+(b-a)*random();
const g=createGarden({scene,M,mat,mesh,box,ball,line,rod,leaf,wobble:x=>x,rand,random,V});
g.update(.1,0);assert.deepEqual(g.snapshot().sway,Array(8).fill(defaultAtmosphere.sway),'Default sway differs from controls');
// Local blossom lights are bounded; broader diffuse bounce is packed into
// a single procedural texture and fades independently for all eight families.
const spills=g.zones.flatMap(z=>z.lights.map(entry=>({z,...entry})));
assert(spills.length>=19&&spills.length<=28,'Keep realtime botanical lights sparse');
for(const {z,l,source} of spills){
  assert(source&&l.isPointLight&&!l.castShadow&&l.decay===2&&l.distance<=1.65&&l.intensity<=.57,'Spill is no longer weak and local');
  assert(l.position.distanceTo(source.getWorldPosition(V()))<.82,'Botanical light has drifted away from its flower');
  if(z.type<=2)assert(l.position.y>source.parent.position.y+.20,'Botanical bounce has sunk to the roots');
}
const trumpetsZone=g.zones.find(z=>z.id==='trumpets');
assert(trumpetsZone.lights.length>=2&&trumpetsZone.lights.length<=4);
const grains=trumpetsZone.plants.flatMap(p=>p.emitters.flatMap(h=>h.children.filter(o=>o.name==='Trumpet constellation grain')));
assert(grains.length>=500,'Moon trumpets lack attached star pollen');
assert(trumpetsZone.root.getObjectByName('Trumpet four-point star'));
const [{l:trumpetLight,base:trumpetBase}]=trumpetsZone.lights;
const {uBotanicalField:{value:field},uBotanicalTint:{value:tints}}=g.bounce.uniforms;
const {data,width,height}=field.image;assert.equal(height,width*2);
const coverage=Array(8).fill(0);
for(let j=0;j<data.length;j++)if(data[j]>8)coverage[(j>=data.length/2?4:0)+j%4]++;
assert(coverage.every(n=>n>70),'A plant family has no local surface illumination');
assert(coverage.every(n=>n<width*width*.12),'A family floods too much of the island');
const fungiSpills=spills.filter(v=>v.z.id==='mushrooms');assert(fungiSpills.length>=2);
const frozenSpillTime=0;
g.setZone('trumpets',false);for(let j=0;j<18;j++)g.update(.2,frozenSpillTime,true,0);
assert.equal(trumpetLight.intensity,0,'Paused zone off leaves a teal hotspot');
assert.equal(tints[0].b,0,'Sleeping trumpets still light the earth');
assert(tints[1].b>0&&fungiSpills.every(({l})=>l.intensity>0),'Changing the trumpets also dims the fungi');
g.setZone('trumpets',true);for(let j=0;j<26;j++)g.update(.2,frozenSpillTime,true,0);
assert(trumpetLight.intensity>trumpetBase*.99&&tints[0].b>.5,'Trumpet lighting does not wake while paused');
g.setZone('trumpets',true,false);g.zones[0].uniforms.uWoken.value=0;
const facadeRoots=Array.from({length:3},()=>new THREE.Group()),facade=createFacadeDecor({roots:facadeRoots,M,mat,mesh,box,ball,line,rod,leaf,V});
facadeRoots.forEach(root=>scene.add(root));
assert.equal(facade.fixtures.length,7);assert.equal(facade.lights.filter(x=>x.lamp.castShadow).length,3);
const palaceStep=facadeRoots[0].getObjectByName('Palace stair light');
assert(palaceStep?.isSpotLight&&palaceStep.target.position.y<palaceStep.position.y&&!palaceStep.castShadow,'Palace light should guide down the steps without adding a shadow map');
assert(facade.placements[0].power>Math.max(...facade.placements.slice(1).map(p=>p.power)),'The palace must lead the facade lighting');
assert.equal(facade.snapshot().strength,.8);assert(scene.getObjectByName('Palace doorway pendant'));
assert.equal(facade.ornaments.groups.length,3);assert(facade.snapshot().ornaments.every(o=>o.pieces>=70),'A residence is missing its facade relief');
const fixtureRoot=new THREE.Group();
for(const style of ['path','petal','cage']){const root=new THREE.Group();fixtureRoot.add(root);const pendant=createGardenLantern({g:root,style,M,glass:mat('#fff'),mat,mesh,box,ball,line,rod,V});assert(pendant.position.y>1);assert(root.children.length>4,'Lamp has no forged supporting structure');}
const gate=createGardenGate({scene,M,mesh,box,ball,line,rod,V,islandPlan});assert.equal(gate.position.x,islandPlan.gateX);assert(gate.name.includes('cat'));gate.updateMatrixWorld(true);assert(new THREE.Box3().setFromObject(gate).max.y>4,'Gate crown is missing');
for(const root of [...facade.ornaments.groups,fixtureRoot,gate])root.traverse(o=>{if(o.geometry)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n),'Nonfinite architectural ornament');});
for(const {lamp} of facade.lights){assert.equal(lamp.decay,2);if(lamp.isSpotLight&&lamp!==palaceStep)assert(lamp.position.z>lamp.target.position.z,'Wall lantern points away from its wall');}
facade.setStrength(0);assert.equal(facade.snapshot().light,0);facade.setStrength(1);assert(facade.snapshot().light>0);facade.setStrength(.7);
const pathBotany=createPathBotany({scene,M,mat,mesh,ball,line,rod,rand,random,V,garden:g});
const understory=createUnderstory({scene,M,mat,mesh,box,ball,line,rod,leaf,V,garden:g,pathFlowers:pathBotany.clumps});
pathBotany.scatterPetals();
const walkways=createWalkways({scene,M,mat,mesh,box,ball,line,rod,wobble:x=>x,rand,V});
assert.equal(walkways.landings.length,3);assert(walkways.placed.length>200);
for(const plan of entrancePlans){
  const root=new THREE.Group(),porch=createPorch({parent:root,plan,width:plan.kind==='palace'?4.7:plan.kind==='theatre'?3.8:3.25,M,mat,mesh,box,ball,line,rod,V});
  const door=createEntrance({parent:root,plan,M,mat,mesh,box,ball,line,rod,V});
  assert.equal(door.userData.threshold,.735);assert(plan.foot>plan.porchEdge+.9,'Steps disappear under porch');
  assert(pathDistance(plan.pathEnd.x,plan.pathEnd.z)<.01,'Path misses the stair landing');
  const c=pathCurves[plan.kind==='palace'?1:plan.kind==='theatre'?2:3],forward=plan.world(0,plan.landing-1,.15).sub(plan.pathEnd).normalize();
  assert(c.getTangentAt(1).dot(forward)>.999,'Path enters a doorstep sideways');
  assert(Math.abs(pathHeight(plan.pathEnd)+.043-.223)<.001,'Doorstep approach is not flush with stone path');
  root.traverse(o=>{if(o.geometry)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n),'Nonfinite entrance geometry');});
}
for(const [curveIndex,t,sign] of [[0,1,-1],[1,0,1]]){
  const c=pathCurves[curveIndex],p=c.getPointAt(t),tangent=c.getTangentAt(t);
  assert(Math.abs(p.x-sign*bridgePlan.landing)<1e-6&&Math.abs(p.z-bridgePlan.z)<1e-6,'Bridge approach endpoint misses deck');
  assert(Math.abs(tangent.x)>.99,'Bridge path meets deck sideways');
}
assert(pathBotany.petals.length>=100);assert(pathBotany.clumps.length+understory.verge.length>=20);assert.equal(pathBotany.snapshot().issues,0);
pathBotany.root.traverse(o=>{if(o.geometry)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n),'Nonfinite roadside geometry');});
assert(understory.patches.length>=20,'Bare ground is missing understory drifts');
assert(understory.props.length>=1,'Handmade garden curios are missing');
assert.equal(understory.snapshot().issues,0,'Understory reaches a path, house, pond or bed');
assert(understory.sewnDetails.length>=2,'Handmade patches are missing');
assert(pathBotany.clumps.length>=18&&new Set(pathBotany.clumps.map(p=>p.type)).size===2,'Original flowering path drifts are missing');
for(const h of entrancePlans){
  const border=understory.doorstep.filter(p=>p.theme===h.kind);
  assert(border.length>=7&&border.filter(p=>p.planter).length===2,`${h.kind} has an empty or unbalanced doorstep garden`);
  assert(new Set(border.map(p=>p.form)).size>=2,`${h.kind} has no flower variety`);
  for(const p of border)assert(!inHouse(p.x,p.z,p.r),'A doorstep flower intrudes into the porch or steps');
}
assert(understory.flowerDrifts.length>=42&&new Set(understory.flowerDrifts.map(p=>p.form)).size===3,'Storybook flower drifts are too sparse or lack variety');
const ornamentSpots=[...understory.verge,...understory.props,...understory.sewnDetails,...understory.flowerDrifts,...understory.doorstep,...pathBotany.clumps];
for(const [i,p] of ornamentSpots.entries()){
  assert(pathDistance(p.x,p.z)>=(understory.doorstep.includes(p)?.77:.81)+p.r,'A ground ornament touches the paving');
  for(const q of ornamentSpots.slice(i+1))assert(Math.hypot(p.x-q.x,p.z-q.z)>p.r+q.r,'Ground ornaments overlap');
  for(const q of [...g.groundPlants,...g.bedEdging])assert(Math.hypot(p.x-q.x,p.z-q.z)>p.r+q.r,'Ground ornament intersects a plant or stone');
}
understory.root.traverse(o=>{if(o.material?.emissive)assert.equal(o.material.emissive.getHex(),0,'Roadside flowers and ornaments should not glow');});
const porchCurios=createPorchCurios({scene,mat,mesh,box,ball,line,rod,leaf,V,facade});
assert.equal(facade.snapshot().accents,3);assert.equal(porchCurios.placements.length,4);assert.deepEqual(porchCurios.snapshot().issues,[],'Porch keepsakes obstruct paths or steps');
porchCurios.root.traverse(o=>{if(o.geometry)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n),'Nonfinite porch keepsake');});
const cat=porchCurios.root.getObjectByName('Sculpted black cat');
assert(cat&&cat.getObjectByName('Inset amber cat eye')&&cat.getObjectByName('Carved muzzle seam')&&
  cat.getObjectByName('Tapered curled cat tail')&&cat.parent.getObjectByName('Bronze fillet on cat plinth'),'The porch cat has lost its sculpted details');
const entryVine=topiaryPlans.find(p=>p.id==='spiral-palace-steps'),palaceEntry=entrancePlans.find(e=>e.kind==='palace');
const entryVineRoot=g.spiralSkeletons.find(o=>o.name===entryVine?.id);
assert(entryVineRoot&&entryVineRoot.position.distanceTo(palaceEntry.world(1.88,3.70,.15))<.001,'Missing the spiral on the right of the palace steps');
assert(topiaryPlans.some(p=>p.id==='spiral-palace-east'),'The existing east spiral was replaced');
const spiralZone=g.zones.find(z=>z.id==='spirals'),vineOffset=topiaryPlans.slice(0,topiaryPlans.indexOf(entryVine)).reduce((n,p)=>n+(p.shoots??64),0);
const entryVineBounds=new THREE.Box3().setFromObject(entryVineRoot,true);
for(const p of spiralZone.plants.slice(vineOffset,vineOffset+entryVine.shoots))entryVineBounds.expandByObject(p.g,true);
for(const x of [entryVineBounds.min.x,entryVineBounds.max.x])for(const z of [entryVineBounds.min.z,entryVineBounds.max.z]){
  assert(!inHouse(x,z,0,{atDeckEdge:true})&&pathDistance(x,z)>.76,'The new vine reaches the deck or walkway');
}
const mushroomZone=g.zones.find(z=>z.id==='mushrooms'),mushroomHeads=mushroomZone.plants.flatMap(p=>p.emitters),mushroomPlacements=mushroomZone.root.userData.mushrooms;
assert.equal(new Set(mushroomHeads.map(h=>h.userData.mushroom.stage)).size,3,'Mushrooms lack distinct growth stages');
for(const h of mushroomHeads){assert(h.userData.mushroom.gills>=20);const cap=h.children.find(o=>o.name==='Hand sculpted mushroom cap'),under=h.children.find(o=>o.name==='Recessed mushroom underside');assert(cap&&under);assert(under.material.emissiveMap&&h.children.some(o=>o.name==='Velvet gill fold'&&o.material.emissiveIntensity>under.material.emissiveIntensity),'Velvet glow is not layered under the cap');assert(h.children.find(o=>o.name==='Matte rolled cap seam').material.emissiveIntensity<under.material.emissiveIntensity/3);assert(cap.material.bumpMap&&cap.material.emissiveMap);const glow=cap.material.emissiveMap.image;assert(glow.data[0]<glow.data[(glow.height-2)*glow.width*4],'Thin cap edges should transmit more lilac than the dark crown');assert(cap.material.emissiveIntensity>.15&&cap.material.emissiveIntensity<under.material.emissiveIntensity/3,'Cap glow must be soft, but visible across the dome');if(h.userData.mushroom.stage===0)assert(h.getObjectByName('Velvet stitched button'));}
assert(mushroomPlacements.some(p=>p.hero&&p.scale>=1.25),'Missing the enlarged hero mushroom');
assert(new Set(mushroomPlacements.map(p=>p.form)).size===3);
const mainMushrooms=mushroomPlacements.filter(p=>p.id==='fungi');
for(const p of mushroomPlacements){
  assert(fitsGardenPocket(p.capX,p.capZ,p.r),'Mushroom collision envelope crosses garden architecture');
  const bed=bedPlans.find(b=>b.id===p.id);assert(bed,'A mushroom has no flowerbed');
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2;assert(bedRadiusAt(bed,p.capX+Math.cos(a)*p.r,p.capZ+Math.sin(a)*p.r)<1,'Mushroom overhangs its flowerbed');}
}
assert(mainMushrooms.find(p=>p.hero)?.spread>=1.30,'The hero cap is not visibly wider');
for(const [i,p] of mushroomPlacements.entries()){
  const h=mushroomHeads[i];
  assert(h.scale.x===p.spread&&h.scale.z===p.spread&&h.scale.y===1&&p.spread>=1.08,'Cap spread diverges from its placement envelope');
}
assert(mainMushrooms.every(p=>p.stem>=.10&&p.bend/p.h>.075&&Math.abs(p.tilt)>.04),'Main mushrooms are spindly or rigid');
const mainCompanions=mainMushrooms.filter(p=>p.stage===1);
assert.equal(mainMushrooms.filter(p=>p.stage===0).length,3,'The main mushroom anchors were lost');
assert(mainCompanions.length>=7&&mainCompanions.length<=9&&mainMushrooms.every(p=>p.stage<2),`The main bed should have fewer, substantial companions (found ${mainCompanions.length})`);
assert(mainCompanions.every(p=>2*mushroomCapRadius[p.stage]*p.scale*p.spread>=.62&&p.baseRadius>=.10),'Main mushroom companions reverted to tiny caps or thin stems');
assert(mushroomPlacements.filter(p=>p.stage===2).length<=2,'Too many small mushrooms');
let layeredPairs=0,closePairs=0;
for(let i=0;i<mushroomPlacements.length;i++)for(let j=i+1;j<mushroomPlacements.length;j++){
  const a=mushroomPlacements[i],b=mushroomPlacements[j],d=Math.hypot(a.capX-b.capX,a.capZ-b.capZ);
  assert(Math.hypot(a.x-b.x,a.z-b.z)>a.baseRadius+b.baseRadius,'Mushroom stalks meet at ground level');
  if(d<a.r+b.r+.065&&a.id==='fungi'&&b.id==='fungi')closePairs++;
  if(d>a.r+b.r+.014)continue;
  const [lower,upper]=a.top<b.top?[a,b]:[b,a];
  assert(Math.hypot(lower.capX-upper.stalkX,lower.capZ-upper.stalkZ)>=lower.r+upper.stalk+.019,'A cap clips a neighboring stalk');
  assert(lower.top+.029<upper.bottom,'Staggered mushroom caps intersect');
  assert(lower.top*.88+lower.y*.12+.025<upper.bottom*.88+upper.y*.12,'A sleeping mushroom cap clips the lower tier');
  if(a.id==='fungi'&&b.id==='fungi')layeredPairs++;
}
assert(layeredPairs>=5&&closePairs>=9,`Main mushrooms lack close, layered silhouettes (${layeredPairs}/${closePairs})`);
const soilMaps=createGardenSoilMaps(128),soilColor=soilMaps.map.image.data,soilBump=soilMaps.bumpMap.image.data;
assert.equal(soilMaps.map.colorSpace,THREE.SRGBColorSpace);
assert.equal(soilMaps.bumpMap.colorSpace,THREE.NoColorSpace);
const red=new Set(),relief=new Set();let greener=0,humus=0;
for(let i=0;i<soilColor.length;i+=4){red.add(soilColor[i]);relief.add(soilBump[i]);if(soilColor[i+1]>soilColor[i]+8)greener++;if(soilColor[i]>soilColor[i+1])humus++;}
assert(red.size>32&&relief.size>45&&greener>soilColor.length/4*.60&&humus>soilColor.length/4*.04,'Ground is missing moss dominance, visible humus or micro relief');
const painted=paintGardenSoilUV(new THREE.CylinderGeometry(14.2,14.2,.25,18));
for(const u of painted.attributes.uv.array)assert(u>=0&&u<=1,'Soil projection extends beyond its texture');
const bridgeDecor=scene.getObjectByName('Ivy and button bridge ornaments');
assert(bridgeDecor,'Bridge greenery is missing');
assert.equal(bridgeDecor.userData.planters.length,4);
assert(bridgeDecor.userData.clearWalkway,'Bridge ornaments obstruct its deck');
assert.equal(bridgeDecor.userData.fixtures.length,4);
const bridgeLights=bridgeDecor.parent.children.filter(o=>o.name==='Low amber bridge wash');
assert.equal(bridgeLights.length,4);
const bridgeLightBaseline=bridgeLights.map(l=>l.intensity);
assert(bridgeLights.every(l=>l.isPointLight&&!l.castShadow&&l.intensity>0&&l.distance<3.3));
for(const root of [understory.root,bridgeDecor])root.traverse(o=>{if(o.geometry)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n),'Nonfinite garden ornament');});
assert.equal(g.counts.scarlet,56);const scarletMatrix=g.scarletSkeleton.matrix.clone();g.update(.1,0);assert(g.scarletSkeleton.matrix.equals(scarletMatrix),'Scarlet trunk bends with its leaves');
assert(g.groundPlants.filter(p=>p.bed==='gate-fiddleheads').length>=4,'The gate-side fern patch was not filled');
assert(g.groundPlants.filter(p=>p.bed==='reading-fiddleheads').length>=2,'The reading nook has no living border');
for(const id of ['rear-theatre-trumpets','rear-palace-embers','rear-circus-trumpets'])assert(g.groundPlants.filter(p=>p.bed===id).length>=3,`${id} is empty`);
const scarletZone=g.zones[7],pod=scarletZone.root.getObjectByName('Glowing scarlet seed lantern');
assert(pod?.material.emissiveIntensity>1,'Scarlet seed lantern is not luminous');
assert(scarletZone.root.getObjectByName('Folded copper-red lantern leaf').material.emissiveIntensity>.4);
const nook=createSwingNook({scene,mat,mesh,box,ball,line,leaf,V,bounce:g.bounce,containsPond:g.containsPond,neighbors:[...pathBotany.clumps,...understory.verge,...understory.flowerDrifts,...understory.doorstep,...understory.sewnDetails,...understory.props]});
assert(nook.seat.getObjectByName('Sewn black button crest')&&nook.frame.getObjectByName('Weathered violet overhead beam'));
assert(nook.seat.getObjectByName('Faded velvet cushion')&&nook.pots.getObjectByName('Button-spool plant marker'));
assert(nook.curios.getObjectByName('Thimble wind chime')&&nook.curios.getObjectByName('Unlit amber-glass keepsake lantern'));
assert.equal(nook.seat.children.filter(o=>o.name==='Seat slat').length,7);
assert.equal(nook.frame.children.filter(o=>o.name==='Angled timber support').length,4);
assert.equal(nook.pivot.children.filter(o=>o.name==='Load-bearing hemp rope').length,4);
assert(nook.climber.children.filter(o=>o.name==='Five-petal climbing rose').length>=20);
const swingPlan=furniturePlans.find(p=>p.id==='swing');
nook.root.updateMatrixWorld(true);
const frameBefore=new THREE.Box3().setFromObject(nook.frame,true);
assert(frameBefore.min.y>=.15&&frameBefore.max.y<2.63,`Swing frame bounds: ${frameBefore.min.y} to ${frameBefore.max.y}`);
for(let i=0;i<24;i++){
  nook.update(i*.37);
  const b=new THREE.Box3().setFromObject(nook.seat,true);
  assert(b.min.y>=.54&&b.max.y<1.49,'Seat is too close to the ground or rises out of its frame');
  const relative=nook.seat.localToWorld(V()).sub(nook.pivot.getWorldPosition(V()));
  assert(Math.abs(relative.length()-1.55)<1e-8,'Seat must hang from the beam at a fixed rope length');
  assert(Math.abs(nook.snapshot().angle)<.082,'Swing motion must stay subtle');
  assert(frameBefore.equals(new THREE.Box3().setFromObject(nook.frame,true)),'Climbing plants or frame move with the suspended seat');
}
nook.swing.traverse(o=>{
  if(!o.isMesh)return;
  const pos=o.geometry.attributes.position, m=o.matrixWorld;
  for(let i=0;i<pos.count;i++){
    const p=V().fromBufferAttribute(pos,i).applyMatrix4(m);
    assert(Math.hypot(p.x-swingPlan.x,p.z-swingPlan.z)<swingPlan.r+.055,'Swing exceeds reserved footprint');
    assert(!isPath(p.x,p.z,.07)&&!g.containsPond(p.x,p.z,.04),'Swing obstructs the path or pond');
  }
});
nook.update(1);assert.notEqual(nook.snapshot().angle,0);nook.update(1,true);assert.equal(nook.snapshot().angle,0);
assert.equal(nook.stepping.children.length,5);assert(nook.placements.length>=4);
assert(nook.flowerPlacements.length>=70&&new Set(nook.flowerPlacements.map(p=>p.kind)).size===3,'Swing border should be dense and varied');
const swingAngle=swingPlan.angle;
for(const p of nook.flowerPlacements){
  const dx=p.x-swingPlan.x,dz=p.z-swingPlan.z;
  const x=Math.cos(swingAngle)*dx-Math.sin(swingAngle)*dz,z=Math.sin(swingAngle)*dx+Math.cos(swingAngle)*dz;
  assert(Math.hypot(Math.max(0,Math.abs(x)-1.075),Math.max(0,Math.abs(z)-.69))>p.r,'Flowers block the swing envelope');
  assert(p.h<=.40&&nook.footprint.includes(p),'Swing flowers should stay low and reserve their ground');
  assert(!swingApproach.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<p.r+q.r),'Flowers block a flagstone');
}
for(const p of nook.footprint){
  assert(!isPath(p.x,p.z,p.r)&&!g.containsPond(p.x,p.z,p.r)&&!inBed(p.x,p.z,p.r),'Swing landscaping intrudes on the path, pond or flower beds');
  assert((p.x/(islandPlan.fenceX-p.r))**2+(p.z/(islandPlan.fenceZ-p.r))**2<1,'Swing landscaping crosses the fence');
  assert(![...topiaryPlans,...furniturePlans.filter(q=>q.id!=='swing'),...lampPlans.map(q=>({...q,r:.29}))].some(q=>Math.hypot(q.x-p.x,q.z-p.z)<p.r+q.r),'Swing landscaping touches an existing prop');
}
for(const root of nook.pots.children){
  root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(root);
  const plan=furniturePlans.find(p=>p.x===root.position.x&&p.z===root.position.z);
  assert(plan&&fitsGardenPocket(root.position.x,root.position.z,.02)===false,'Swing nook pots must use their reserved footprints');
  assert(Math.max(Math.abs(bounds.max.x-plan.x),Math.abs(bounds.min.x-plan.x),Math.abs(bounds.max.z-plan.z),Math.abs(bounds.min.z-plan.z))<=plan.r+.02,'Swing nook pots crowd the walkway');
}
for(let i=1;i<3;i++){assert(facade.placements[i].y>3.5,'Small cottage wall lamps are hidden below porch roofs');const lamps=facade.lights.filter(x=>x.lamp.parent===facadeRoots[i]);assert.equal(lamps.length,2);assert(lamps.every(x=>x.lamp.target.position.y<x.lamp.position.y),'Cottage lamps should wash the wall downwards');}
const marginTestRoot=new THREE.Group();
const marginTest=createMarginFlowers({root:marginTestRoot,placements:planVioletMargin(),mat,mesh});
assert(marginTest.flowers.length>=550);assert.equal(marginTest.snapshot().issues,0,'Violet flowers touch fence or island lip');
const ringAngles=marginTest.flowers.map(p=>Math.atan2(p.z/islandPlan.fenceZ,p.x/islandPlan.fenceX)).sort((a,b)=>a-b);
for(const [i,a] of ringAngles.entries()){
  const next=ringAngles[i+1]??ringAngles[0]+2*Math.PI;
  if(Math.abs(a-Math.PI/2)>.25)assert(next-a<.052,'Unexpected gap in outer violet band');
}
const marginFull=marginTestRoot.children.find(o=>o.name==='Violet spoon petals'),marginSoft=marginTestRoot.children.find(o=>o.name==='Violet spoon petals (Soft)');
assert.equal(marginFull.userData.quality,'full');assert.equal(marginSoft.userData.quality,'soft');
assert(marginSoft.geometry.index.count<marginFull.geometry.index.count*.25,'Soft margin still submits too much petal geometry');
marginTestRoot.traverse(o=>{if(o.geometry)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n),'Nonfinite margin flower geometry');if(o.material)assert.equal(o.material.emissive.getHex(),0,'Margin flowers should not introduce unrequested illumination');});
for(const [w,h,dpr] of [[1920,1080,1],[1280,720,1.5],[390,844,3]]){
  const balanced=scenePixelRatio(w,h,dpr,1.5),fine=scenePixelRatio(w,h,dpr,2);
  assert.equal(balanced,Math.min(dpr,1.5));
  assert(fine>balanced&&fine<=2&&w*h*fine*fine<=finePixelBudget+1e-6);
}
assert.equal(scenePixelRatio(3840,2160,1,2),1,'Fine must not supersample a large 4K buffer');
assert.equal(scenePixelRatio(1920,1080,2,1),1,'Soft resolution budget changed');
for(const {period,life} of sporeSpecies){
  assert(life>0);
  if(period){
    assert(life<period*.27,'An ambient spore spends too much time lit up');
    assert.equal(sporeAge(life,period,0,life),1);assert.equal(sporeAge(period,period,0,life),0);
  }
}
assert.equal(sporeMotions.length,8);
for(let type=0;type<8;type++)for(let step=0;step<=100;step++){const v=sporeOffset(type,step/100,1.7);assert(v.every(Number.isFinite));}
const offset=(type,t,phase=0)=>sporeOffset(type,t,phase);
assert(offset(2,.8)[1]>offset(2,.2)[1]+1,'Embers no longer ascend');
assert(offset(4,.8)[1]<offset(4,.2)[1]-.75,'Folded petals should drift down');
assert(offset(7,.8)[1]<offset(7,.2)[1]-.7,'Scarlet leaf dust should tumble down');
assert(Math.hypot(offset(0,.8,1)[0],offset(0,.8,1)[2])>.7,'Trumpet pollen does not scatter sideways');
assert(Math.hypot(offset(1,.8)[0],offset(1,.8)[2])>.52,'Mushroom dust does not expand');
assert(offset(5,.8)[0]>1.32,'Fern seeds do not catch the lateral breeze');
for(let step=0;step<=100;step++){const p=offset(3,step/100),q=offset(6,step/100);assert(p[1]>=-.028&&p[1]<.04,'Lily rings leave the water surface');assert(Math.abs(q[1])<=.39,'Lantern sparks should orbit at flower height');}
assert.equal(g.zones.length,8);assert(g.counts.trumpets>=55);assert(g.counts.mushrooms-mainMushrooms.length>=14,'Secondary mushroom beds lost their planting');assert(g.counts.embers>=55);assert.equal(g.counts.lilies,13);assert(g.counts.canopy>=90&&g.counts.canopy<=120);assert(g.counts.ferns>=15);assert.equal(g.counts.spirals,topiaryPlans.reduce((n,p)=>n+(p.shoots??64),0));assert(g.clearance>.5);
assert.deepEqual(auditLayout().issues,[]);
assert.equal(g.soilSurfaces.length,bedPlans.length);
const fenceBells=g.groundPlants.filter(p=>p.bed==='bells-fence');
assert(fenceBells.length>=13,'The circled bed beside the fence is underplanted');
const fenceBellZone=g.zones.find(z=>z.id==='embers');
for(const {x,z} of fenceBells){
  const spray=fenceBellZone.plants.find(p=>p.base.x===x&&p.base.z===z);
  assert(spray?.emitters.length===3,'Missing the hanging bells on a fenced-side stem');
  const {min,max}=new THREE.Box3().setFromObject(spray.g,true);
  for(const bx of [min.x,max.x])for(const bz of [min.z,max.z])
    assert((bx/(islandPlan.fenceX-.2))**2+(bz/(islandPlan.fenceZ-.2))**2<1,'A fenced-side bell reaches the outer border');
}
assert(g.companions.length>=75,'Flowerbed hems are sparse');
for(const p of [...fenceBells,...g.companions]){
  const bed=bedPlans.find(b=>b.id===p.bed);
  assert(bedRadiusAt(bed,p.x,p.z)<.975,'A planted root overhangs a stone bed');
  assert(pathDistance(p.x,p.z)>.76+p.r,'A companion flower crosses the path');
}
for(const [i,surface] of g.soilSurfaces.entries()){
  const a=surface.geometry.attributes.position,b=bedPlans[i];let min=Infinity,max=-Infinity;
  for(let k=0;k<a.count;k++){assert(Number.isFinite(a.getY(k)));assert(Math.abs(a.getY(k)-bedHeight(b,a.getX(k),a.getZ(k)))<.0001,'Soil vertex differs from its planting surface');min=Math.min(min,a.getY(k));max=Math.max(max,a.getY(k));}
  assert(max-min>.2,`${b.id} soil has no relief`);assert(surface.geometry.attributes.color,'Soil is missing earth tint');assert(surface.material.bumpMap,'Soil is missing grain');
}
for(const zone of g.zones.filter(z=>[0,1,2,5].includes(z.type)))for(const p of zone.plants){
  const id=({0:'trumpet',1:'mushroom',2:'bell',5:'fern'})[zone.type];
  const plan=g.groundPlants.find(q=>q.id===id&&q.x===p.base.x&&q.z===p.base.z);
  assert(plan,'Missing plant footprint');
  if(plan.free)assert(p.base.y>=.10&&p.base.y<=.11&&fitsGardenPocket(plan.x,plan.z,plan.r),'A pocket plant is floating or clips a fixture');
  else assert(Math.abs(p.base.y-(bedHeight(bedPlans.find(b=>b.id===plan.bed),p.base.x,p.base.z)-(zone.type===0?.025:.02)))<.000001,'A plant root is detached from the soil');
}
for(const p of g.groundPlants){assert(pathDistance(p.x,p.z)>.7+p.r,`${p.id} reaches path`);assert(!inHouse(p.x,p.z,p.r),`${p.id} reaches house`);}
for(const b of bedPlans)for(const p of [...furniturePlans,...lampPlans,...topiaryPlans]){assert(bedRadiusAt(b,p.x,p.z,p.r||.25)>1,`${p.id} in ${b.id}`);}
let botanicalMeshes=0;for(const z of g.zones)for(const p of z.plants)p.g.traverse(o=>{
  if(!o.isMesh)return;botanicalMeshes++;
  const constants=g.vertexConstants.get(o);
  for(const name of ['aPlant','aHead','aAxis',...([0,2,5,6,7].includes(z.type)?['aAccent']:[])]){
    assert.equal(constants[name].length,4);assert(constants[name].every(Number.isFinite));
  }
  for(const value of o.geometry.attributes.position.array)assert(Number.isFinite(value));
});
// Mixed indexed/non-indexed inputs keep their vertex count and triangle
// winding; normal transforms and botanical constants survive the bake.
{
  const quad=new THREE.PlaneGeometry(2,2),tri=new THREE.BufferGeometry();
  tri.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
  tri.computeVertexNormals();
  const transform=new THREE.Matrix4().compose(new THREE.Vector3(2,3,5),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),.4),new THREE.Vector3(2,3,4));
  const merged=bakeBatch([{geometry:quad,transform,constants:{aCue:[1,2,3,4]}},{geometry:tri,transform:new THREE.Matrix4()}],{vertexColors:true});
  assert.deepEqual([...merged.index.array],[...quad.index.array,4,5,6]);
  const expected=quad.clone().applyMatrix4(transform);
  for(const name of ['position','normal','uv'])assert.deepEqual([...merged.attributes[name].array.slice(0,expected.attributes[name].array.length)],[...expected.attributes[name].array]);
  assert.deepEqual([...merged.attributes.aCue.array.slice(12,20)],[1,2,3,4,0,0,0,0]);
  assert(merged.attributes.color.array.every(v=>v===1));
  assert(merged.boundingSphere.radius>0);
  const big=new THREE.BufferGeometry();big.setAttribute('position',new THREE.BufferAttribute(new Float32Array(65536*3),3));
  const large=bakeBatch([{geometry:big,transform:new THREE.Matrix4()},{geometry:quad,transform}],{});
  assert(large.index.array instanceof Uint32Array);
  assert.equal(large.index.array[65536],65536+quad.index.array[0]);
}
const mirrorZone=g.zones.find(z=>z.id==='lilies'),heartZone=g.zones.find(z=>z.id==='canopy');
assert.equal(mirrorClusters.length,3);
assert(heartZone.root.getObjectByName('Heartbeat satin veins')&&heartZone.root.getObjectByName('Heartbeat pearl anther'));
assert(g.treeSkeletons.every(tree=>tree.children.filter(o=>o.name==='Heartbeat crown leaf').length>=24),'A heartbeat tree has a bare crown');
for(const p of mirrorZone.plants){
  assert(g.containsPond(p.base.x,p.base.z,-.29),'Mirror flower on the rim');
  assert(Math.abs(p.base.x)>1.5,'Mirror flower breaks the reflection corridor');
  for(const f of g.fountains)assert(Math.hypot(p.base.x-f.x,p.base.z-f.z)>1.1,'Mirror flower obstructs a fountain');
}
function cueIds(zone){
  return zone.plants.map(p=>{
    const ids=new Set();p.g.traverse(o=>{if(!o.isMesh)return;const a=g.vertexConstants.get(o).aCue;assert.equal(a.length,4);if(a[3])ids.add(a[3]);});return [...ids];
  }).filter(ids=>ids.length);
}
assert.deepEqual(cueIds(mirrorZone),[[1,4]],'Only the leading mirror flower should move');
assert.deepEqual(cueIds(heartZone).sort(),[[2],[3]],'Only two flowers should answer');
const peaks=(i)=>{
  const samples=Array.from({length:341},(_,n)=>flowerExchange(n/100).hearts[i].light);
  return samples.flatMap((v,n)=>v>0&&v>samples[n-1]&&v>samples[n+1]?[n]:[]);
};
assert.equal(peaks(0).length,2);assert.equal(peaks(1).length,2);assert(peaks(0)[0]<peaks(1)[0]);
assert(flowerExchange(.8).glance>.95&&flowerExchange(.8).hearts.every(h=>h.light===0));
assert(flowerExchange(1.72).hearts[0].pinch>.8&&flowerExchange(1.72).hearts[0].light===0);
assert.equal(flowerExchange(flowerExchangeDuration).glance,0);
// Local accents are authored on small subsets, not clocked off the camera or whole beds.
const accentHeads=zone=>zone.plants.flatMap(p=>p.emitters.flatMap(h=>h.userData.accent?[h.userData.accent]:[]));
const trumpets=accentHeads(g.zones[0]),bells=accentHeads(g.zones[2]).filter(a=>a[0]),coils=accentHeads(g.zones[5]);
assert(trumpets.length>0&&trumpets.length<g.counts.trumpets/4);
assert(bells.length>0&&bells.length<g.counts.embers&&new Set(bells.map(a=>a[2])).size>5);
assert(coils.length>0&&coils.length<g.counts.ferns);
const vineRun=accentHeads(g.zones[6]).filter(a=>a[0]);assert(vineRun.length>2&&vineRun.length<24);
assert(vineRun.every((a,i)=>!i||a[1]>vineRun[i-1][1]&&a[2]>vineRun[i-1][2]),'Vine accents do not rise in sequence');
const scarletAccents=g.zones[7].plants.filter(p=>p.g.userData.accent[3]>.5);
assert(scarletAccents.length>0&&scarletAccents.length<g.counts.scarlet/4);
const trees=g.treeSkeletons.map(t=>t.matrix.clone());
for(const t of g.treeSkeletons){const top=new THREE.Box3().setFromObject(t).max.y;assert(top>6.7&&top<8.4,'Heartbeat tree must read as a tree without competing with the palace roof');}
const spiralMatrices=g.spiralSkeletons.map(t=>t.matrix.clone());
g.setWind(true,1);g.update(.1,.1);g.treeSkeletons.forEach((t,i)=>assert(t.matrix.equals(trees[i]),'Tree skeleton moved'));g.spiralSkeletons.forEach((t,i)=>assert(t.matrix.equals(spiralMatrices[i]),'Woody spiral moved'));
for(const z of g.zones)g.setZone(z.id,false);
for(let i=0;i<15;i++)g.update(1/30,i/30);
assert(g.snapshot().levels.every(x=>x>.9),'Lights extinguish too abruptly');
for(let i=0;i<105;i++)g.update(1/30,.5+i/30);
assert(tints.every(c=>c.r===0&&c.g===0&&c.b===0),'Sleeping garden retains diffuse plant light');
assert.deepEqual(g.snapshot().levels,Array(8).fill(0));assert.deepEqual(g.snapshot().sway,Array(8).fill(0));
g.wakeAll();for(let i=0;i<210;i++)g.update(1/30,4+i/30);assert.deepEqual(g.snapshot().levels,Array(8).fill(1));
g.wakeAll();for(let i=0;i<48;i++)g.update(1/30,11+i/30);
assert(g.snapshot().levels.every(x=>x<.02),'Replay closing snapped instead of dimming smoothly');
for(let i=0;i<240;i++)g.update(1/30,12.6+i/30);assert.deepEqual(g.snapshot().levels,Array(8).fill(1),'Garden did not re-bloom after replay');
g.setWind(false);g.update(.1,12);assert.deepEqual(g.snapshot().sway,Array(8).fill(0));
const eastPumpkin=g.fountains.find(f=>f.id==='east');
const towardSwing=new THREE.Vector3(swingPlan.x-eastPumpkin.x,0,swingPlan.z-eastPumpkin.z).normalize();
const eastFace=eastPumpkin.root.getWorldDirection(new THREE.Vector3());
assert(eastFace.distanceTo(towardSwing)<1e-9,'East pumpkin face does not point toward the swing');
assert.equal(eastPumpkin.lid.rotation.y,eastPumpkin.root.rotation.y,'East pumpkin lid lost its heading');
assert.equal(g.fountains.find(f=>f.id==='west').root.rotation.y,.27,'West pumpkin heading changed');
for(const f of g.fountains){
  const {lidY,pressure}=f.motion.snapshot(),expected=f.hydraulics.rest+jetVelocity(.5)**2/(2*GRAVITY)*pressure*.87;
  assert(Math.abs(lidY-expected)<.012,'Fountain does not settle at the 50% startup setting');
}
g.setFlow(1);g.update(.1,12.1);for(const f of g.fountains){assert(Math.abs(f.lid.position.z-2.5)>1.8);assert(Number.isFinite(f.lid.position.y));}
const fade=lightFade(2.2);assert(!fade.fading);fade.set(false);assert(fade.fading);assert.equal(fade.value,1);assert(fade.update(.3)>.95);const half=fade.update(.8);assert(half>.45&&half<.55);fade.set(true);assert.equal(fade.update(0),half,'Reversing a fade jumps');assert.equal(fade.update(3),1);assert(!fade.fading);
const spores=createSpores({scene,garden:g,random,rand});
assert.equal(spores.snapshot().strength,defaultAtmosphere.sporeStrength);assert.equal(spores.snapshot().count,840);
const nightSky=createNightSky({scene,random}),ghosts=createGhosts({scene});
assert.equal(ghostScale,.68);assert(Math.abs(ghostTailSway(.43,0)-ghostTailSway(.43,1))<.00001,'Ghost head bends with its tail');assert(Math.abs(ghostTailSway(-.7,0)-ghostTailSway(-.7,1))>.08,'Ghost tail does not wave');
assert.equal(nightSky.snapshot().stars,3100);assert.equal(nightSky.snapshot().castsLight,false);
assert.equal(nightSky.stars.geometry.attributes.position.count,3100);
for(const attribute of Object.values(nightSky.stars.geometry.attributes))for(const n of attribute.array)assert(Number.isFinite(n),'Nonfinite star attribute');
for(let i=0;i<3100;i++){const p=V().fromBufferAttribute(nightSky.stars.geometry.attributes.position,i);assert(p.length()>=93.99&&p.length()<=101.01,'Star outside sky dome');}
nightSky.update(3,720,V(23,20,32));assert(nightSky.root.position.equals(V(23,20,32)),'Sky must follow the viewing camera');
assert(nightSky.root.userData.skipBatch&&ghosts.root.userData.skipBatch,'Dynamic sky/ghost meshes must bypass geometry consolidation');
assert.equal(nightSky.snapshot().starDensity,defaultAtmosphere.starDensity);
assert.equal(nightSky.snapshot().cloudStrength,defaultAtmosphere.cloudStrength);
assert(Math.abs(nightSky.stars.material.uniforms.uRidge.value.length()-1)<1e-6);
const starPhase=nightSky.stars.geometry.attributes.aPhase;
assert(Array.from({length:starPhase.count},(_,i)=>starPhase.getZ(i)).filter(n=>n===1).length<starPhase.count*.018,'Ordinary stars should stay still');
nightSky.setStarsEnabled(false);assert(!nightSky.stars.visible&&nightSky.dome.visible);
nightSky.setStarDensity(.4);assert(!nightSky.stars.visible);
nightSky.setStarsEnabled(true);assert(nightSky.stars.visible);
nightSky.setStarDensity(0);assert(!nightSky.stars.visible);
nightSky.setStarDensity(defaultAtmosphere.starDensity);nightSky.setCloudStrength(.4);
assert.equal(nightSky.dome.material.uniforms.uClouds.value,.4);
nightSky.setCloudStrength(defaultAtmosphere.cloudStrength);
const lowMist=createLowMist(scene);
assert.equal(lowMist.snapshot().density,defaultAtmosphere.lowMistDensity);
assert.equal(lowMist.snapshot().patches,lowMistPatches.length);
assert.equal(lowMist.mesh.layers.mask,1<<airEffectsLayer);
assert(!(lowMist.mesh.layers.mask&3),'Mist must not multiply into reflection passes');
assert(!lowMist.mesh.castShadow&&lowMist.mesh.material.depthTest&&!lowMist.mesh.material.depthWrite);
assert(lowMist.mesh.geometry.index.count/3<240,'Low mist geometry exceeds its layer budget');
for(const [x,y,z,rx,rz,a] of lowMistPatches){
  assert(y<.7&&y>.32,'Mist is not confined to the ground layer');
  if(z>-7)assert(Math.abs(x-.7)>Math.abs(rx*Math.cos(a))+Math.abs(rz*Math.sin(a))+.22,'Mist intrudes on the main entry lane');
}
lowMist.setEnabled(false);lowMist.setDensity(.72);assert(!lowMist.mesh.visible);
lowMist.setEnabled(true);assert(lowMist.mesh.visible);
lowMist.setDensity(0);assert(!lowMist.mesh.visible);
lowMist.setDensity(defaultAtmosphere.lowMistDensity);assert(lowMist.mesh.visible);
lowMist.update(3,.8);assert.equal(lowMist.snapshot().time,3);
assert(!ghosts.ghosts.material.depthWrite&&ghosts.ghosts.material.depthTest,'Ghosts need scene occlusion without hiding other transparent surfaces');
assert(!ghosts.ghosts.castShadow,'Ghost sprites must not cast rectangular shadows');
for(let i=0;i<ghostCapacity;i++)for(let time=0;time<=600;time+=.5){
  const p=ghostPosition(i,time);assert(p.toArray().every(Number.isFinite));assert((p.x/13.2)**2+(p.z/11.4)**2<1,'Ghost leaves the island');
  assert(!inHouse(p.x,p.z,.8),'Ghost passes through a house');assert(p.y>3.8,'Ghost clips bridge or ground planting');
  assert(Math.hypot(p.x-7.3,p.z-2.05)>1.5,'Ghost clips scarlet bridge tree');
  assert(p.distanceTo(ghostPosition(i,time+.1))<.04,'Ghost trajectory jumps');
}
for(let time=0;time<=900;time+=.5){
  const p=Array.from({length:ghostCapacity},(_,i)=>ghostPosition(i,time));
  for(let i=0;i<ghostCapacity;i++)for(let j=0;j<i;j++){
    assert(p[i].distanceTo(p[j])>1.45,'Ghosts converge or overtake');
    if(i<6&&j<6)assert(p[i].distanceTo(p[j])>3.2,'Default six ghosts form a crowd');
    for(let k=0;k<j;k++)assert(Math.max(p[i].distanceTo(p[j]),p[i].distanceTo(p[k]),p[j].distanceTo(p[k]))>2.8,'Three ghosts cluster inside a small patch');
  }
}
assert.equal(ghosts.snapshot().count,6);ghosts.update(.1,14);
const heldGhosts=ghosts.snapshot().positions;ghosts.update(.2,14);assert.deepEqual(ghosts.snapshot().positions,heldGhosts,'Paused ghosts drift');
ghosts.setCount(0);ghosts.update(.5,14);assert(ghosts.ghosts.visible,'Ghost density fades out abruptly');ghosts.update(3,14);assert(!ghosts.ghosts.visible);
ghosts.setCount(18);ghosts.update(3,24);assert.equal(ghosts.snapshot().count,18);assert.equal(ghosts.snapshot().visible,0);
let encounters=0,quiet=0;
for(let i=0;i<900;i++){
  ghosts.update(.2,i);
  const visible=ghosts.snapshot().visible;assert(visible<=1,'An encounter cannot contain multiple ghosts');
  if(visible)encounters++;else quiet++;
}
assert(encounters>0&&quiet>encounters*2,'Ghosts are not occasional');
ghosts.update(.2,14,true);assert.equal(ghosts.snapshot().visible,0,'Ghost obscures the Garden vignette');
ghosts.update(.2,14,false);assert.equal(ghosts.snapshot().visible,1);assert.equal(ghosts.ghosts.geometry.instanceCount,18);
ghosts.setLighting(0);ghosts.update(0,3);assert(!ghosts.ghosts.visible);ghosts.setLighting(1);ghosts.setCount(6);ghosts.update(3,3);
const skyTest=new THREE.Scene(),moonRig=createMoonLighting(skyTest);
const ray=moonRig.key.position.clone().sub(moonRig.key.target.position).normalize();
assert(ray.angleTo(moonPosition.clone().normalize())<1e-7,'Visible moon and shadow direction differ');
assert(ray.dot(V(0,0,1))<0,'Moon incorrectly lights the front facade');
assert(ray.dot(V(0,0,-1))>0,'Back facade should face the moon');
assert.equal(skyTest.children.filter(o=>o.isDirectionalLight).length,1,'An unrelated directional fill reintroduces false highlights');
assert(scene.getObjectByName('Reflective wishing pool').material.uniforms.uMoonDirection.value.equals(moonDirection),'Water highlight uses a different moon');
const haze=createWindowHaze(),paneParent=new THREE.Group();haze.add(paneParent,.7,1.2,true);haze.add(paneParent,.6,.6,'circle');haze.setLevel(.5);
assert.equal(haze.snapshot().panes,2);assert.equal(haze.snapshot().level,.5);assert.equal(haze.material.depthWrite,false);assert.equal(haze.material.depthTest,true);
for(const pane of paneParent.children){assert(!pane.castShadow);assert.equal(pane.geometry.attributes.aPane.count,pane.geometry.attributes.position.count);}
for(const attribute of Object.values(spores.points.geometry.attributes))for(const n of attribute.array)assert(Number.isFinite(n),'Spore geometry is not finite');
const sporeTypes=spores.points.geometry.attributes.aType,sporePositions=spores.points.geometry.attributes.position;
const speciesCounts=Array(g.zones.length).fill(0);for(let i=0;i<840;i++)speciesCounts[sporeTypes.getX(i)]++;
assert(Math.max(...speciesCounts)-Math.min(...speciesCounts)<=1,'Density starves a botanical species');
for(let i=0;i<sporePositions.count;i++)if(sporeTypes.getX(i)===0){
  const n=Math.floor(i/g.zones.length),plant=trumpetsZone.plants[(n*37)%trumpetsZone.plants.length];
  const bloom=plant.emitters[(n*11)%plant.emitters.length].getWorldPosition(V());
  assert(Math.abs(sporePositions.getY(i)-bloom.y-.22)<1e-5,'Trumpet pollen does not start above its own flower head');
}
const tempo=spores.points.geometry.attributes.aTempo, authored=Array.from({length:8},()=>[]);
for(let i=0;i<tempo.count;i++){
  const type=sporeTypes.getX(i),start=tempo.getY(i),life=tempo.getZ(i),mode=tempo.getW(i);
  if(type===1||type===4)assert.notEqual(mode,0,'A one-shot emitter is looping');
  if(mode===2){
    authored[type].push(start);
    assert(i<840,'An authored cue is not visible at default density');
    assert(start+life<=flowerExchangeDuration,'The flower cue ends before its particle has faded');
    assert.equal(sporeAge(start-.05,0,start,life),0);
    assert(Math.abs(sporeAge(start+life/2,0,start,life)-.5)<1e-7);
    assert.equal(sporeAge(start+life+.05,0,start,life),1);
  }
}
for(const [type,starts] of [[3,mirrorRippleStarts],[4,heartPetalStarts]]){
  assert.deepEqual(authored[type],starts.map(Math.fround));
}
assert(heartPetalStarts.every((time,i)=>flowerExchange(time).hearts[Math.floor(i/2)].light>0),'Heart petals are disconnected from the heartbeat');
g.setZone('mushrooms',false);for(let i=0;i<15;i++)g.update(1/30,13+i/30);spores.update(14,720);
assert(spores.snapshot().species[1].level>.9,'Mushroom spores vanish before the plant fades');
for(let i=0;i<100;i++)g.update(1/30,14+i/30);spores.update(18,720);
assert.equal(spores.snapshot().species[1].level,0);assert.equal(spores.snapshot().species[0].level,1,'Sleeping mushrooms affect trumpet pollen');
g.setZone('mushrooms',true);g.update(.2,18.2);spores.update(18.2,720);
assert(spores.points.material.uniforms.uAges.value[1]<1,'Awakening retains an old airborne plume');
const release=spores.points.material.uniforms.uVelvet;
assert(release.value<0,'Spores released before the cap opens');
for(let i=0;i<8;i++)g.update(.2,18.2+i*.2);spores.update(20,720);
assert(release.value>0&&release.value<1.2,'Velvet cap did not release a short plume');
for(let i=0;i<18;i++)g.update(.2,20+i*.2);spores.update(24,720);
assert(release.value>3,'Velvet spore clock wrapped instead of ending');
spores.update(24,720,false);assert.equal(release.value,-1,'Reduced motion leaves a plume active');
g.setZone('mushrooms',true,false);spores.setLighting(0);spores.update(19,720);assert(!spores.points.visible);spores.setLighting(1);spores.update(20,720);assert(spores.points.visible);
assert.equal(sporeEnvelope(0),0);assert.equal(sporeEnvelope(1),0);assert(sporeEnvelope(.65)>sporeEnvelope(.85));assert(sporeEnvelope(.85)>sporeEnvelope(.98));assert.equal(g.waterSnapshot().reflection,true);assert(g.waterSnapshot().floatingLeaves>=22);assert.equal(g.waterSnapshot().duckweed,70);
assert(g.waterSnapshot().lilyPads>=17&&g.waterSnapshot().lilyBlossoms>=4,'Pond is missing lily colonies');
const {pads,leaves,weedSpots,bridgeFlotsam}=g.waterPlantings;
assert(pads.filter(p=>p.underBridge).length>=11&&bridgeFlotsam.length>=14,'No layered decoration below the bridge');
assert(pads.some(p=>p.underBridge&&Math.abs(p.z-bridgePlan.z)<bridgePlan.width/2),'Bridge ornament never reaches under the deck');
const floating=[...pads,...leaves,...weedSpots,...bridgeFlotsam];
for(const [i,p] of floating.entries()){
  if(!p.underBridge&&!bridgeFlotsam.includes(p))assert(Math.abs(p.z-bridgePlan.z)>bridgePlan.width/2+p.r,'Bank planting crosses bridge');
  else assert(Math.abs(p.x)>.5&&Math.abs(p.z-bridgePlan.z)>.46,'Bridge decoration blocks the reflecting center');
  assert(Math.hypot(p.x/4.7,(p.z-2.5)/3.45)+p.r/3.45<1,'Floating plant protrudes past the bank');
  for(const f of g.fountains)assert(Math.hypot(p.x-f.x,p.z-f.z)>f.footprint+p.r+.22,'Floating plant is too close to a fountain');
  for(const [x,z,s] of mirrorClusters.flat())assert(Math.hypot(p.x-x,p.z-z)>p.r+s*.48,'New floating foliage clips a mirror flower');
  for(const q of floating.slice(i+1))assert(Math.hypot(p.x-q.x,p.z-q.z)>p.r+q.r,'Floating decorations overlap');
}
const pond=scene.getObjectByName('Reflective wishing pool');
for(const [mode,width,height,layer] of [['overview',384,288,1],['detail',640,480,1],['full',896,672,0],['fine',1120,840,0]]){
  g.setReflectionQuality(mode);
  const state=g.waterSnapshot();assert.equal(state.mode,mode);assert.equal(state.reflectionWidth,width);assert.equal(state.reflectionHeight,height);
  assert.equal(pond.camera.layers.mask,1<<layer);assert.deepEqual(pond.material.uniforms.uReflectionTexel.value.toArray(),[1/width,1/height]);
}
assert.equal(defaultAtmosphere.fountainHeight,.5);
// Changing a garden setting can settle during pause, but water physics cannot.
const frozenTime=19, frozenFountains=g.fountains.map(f=>f.motion.snapshot());
g.wakeAll(false);g.setZone('mushrooms',false);g.setFountain('west',false);
for(let i=0;i<100;i++)g.update(1/30,frozenTime,true,0);
assert.equal(g.snapshot().levels[1],0,'Plant light does not respond during pause');
assert.deepEqual(g.fountains.map(f=>f.motion.snapshot()),frozenFountains,'Pause advances the fountain');
g.setZone('mushrooms',true);assert(g.hasPendingWake(true));for(let i=0;i<150;i++)g.update(1/30,frozenTime,true,0);
assert.equal(g.snapshot().levels[1],1,'Plant light does not recover during pause');
for(let i=0;i<200;i++)g.update(.1,frozenTime,true,0);
spores.update(frozenTime,720);assert(!spores.hasPendingWake(frozenTime,true),'A settled spore envelope keeps pause active');
assert(!g.hasPendingWake(true),'A settled plant keeps pause active');
g.update(1/30,frozenTime+1/30,true,1/30);
assert(g.fountains[0].motion.snapshot().pressure<frozenFountains[0].pressure,'Pending fountain change ignored after resume');
g.setFountain('west',true);
// Entering a preset starts one exchange; paused simulation cannot advance it,
// reduced motion cancels it, and sleeping flowers cannot emit a cue.
g.wakeAll(false);g.startFlowerExchange();
for(let i=0;i<48;i++)g.update(1/60,frozenTime,true,1/60);
spores.update(frozenTime,720);assert(Math.abs(spores.points.material.uniforms.uCue.value-.8)<1e-7);
const heldCue=g.snapshot().flowerExchange;assert(heldCue.glance>.95);assert(g.snapshot().spills.lilies[0]>.04,'Silver glance does not light its neighboring petal');
g.update(.2,frozenTime,true,0);assert.deepEqual(g.snapshot().flowerExchange,heldCue);
g.setZone('lilies',false,false);g.update(.2,frozenTime,true,0);assert.equal(g.snapshot().flowerExchange.glance,0);
g.update(.2,frozenTime,false,0);assert.equal(g.snapshot().flowerExchange.time,null);
spores.update(frozenTime,720,false);assert.equal(spores.points.material.uniforms.uCue.value,-1);
g.wakeAll(false);g.startFlowerExchange();
for(let i=0;i<300;i++)g.update(1/60,frozenTime,true,1/60);
assert.deepEqual(g.snapshot().flowerExchange,{time:null,glance:0,pinch:[0,0],hearts:[0,0]});

assert.equal(spores.points.geometry.drawRange.count,840);spores.setDensity(0);assert.equal(spores.points.geometry.drawRange.count,0);spores.setDensity(1);assert.equal(spores.points.geometry.drawRange.count,1200);spores.setDensity(.4);spores.setStrength(.8);assert.equal(spores.snapshot().strength,.8);
const speed=jetVelocity(.8),apex=speed/GRAVITY,peak=ballistic(apex,speed,.3,0,1.35);
assert(Math.abs(peak.y-(1.35+speed*speed/(2*GRAVITY)))<1e-9);assert(peak.x>0);assert(ballistic(apex+.2,speed,.3,0,1.35).y<peak.y);assert(jetVelocity(1)>jetVelocity(.2));
for(const f of g.fountains){
  assert(f.root.getObjectByName('Clean carved face openings')&&f.lid.getObjectByName('Sculpted ribbed pumpkin lid'));
  assert.equal(f.root.children.filter(o=>o.name==='Beveled pumpkin flesh').length,4);
  assert.equal(f.motion.snapshot().origin,f.hydraulics.origin);assert(f.hydraulics.origin<f.hydraulics.rest);
  const beforeNegative=f.motion.snapshot();f.motion.update(-10,20,true,.8);assert.equal(f.motion.snapshot().pressure,beforeNegative.pressure,'Negative frame time changes pressure');assert.equal(f.motion.snapshot().lidY,beforeNegative.lidY,'Negative frame time changes lid height');
  for(let i=0;i<360;i++)f.motion.update(1/60,20+i/60,false,.8);
  const atRest=f.motion.snapshot();assert(atRest.pressure<1e-8);assert(Math.abs(atRest.lidY-f.hydraulics.rest)<.001,'Lid does not seat after switching off');
  const turning=[];let previousVelocity=0,overshoot=0;
  for(let i=0;i<360;i++){f.motion.update(1/60,26+i/60,true,1);const state=f.motion.snapshot();assert(Number.isFinite(state.lidY)&&Number.isFinite(state.tilt));if(i>20&&state.lidSpeed*previousVelocity<0)turning.push(i);previousVelocity=state.lidSpeed;overshoot=Math.max(overshoot,state.lidY);}
  const raised=f.motion.snapshot();assert(raised.lidY>atRest.lidY+1.8);const held=f.motion.update(0,32,true,1);assert.equal(held.lidY,raised.lidY,'Paused lid moved');
  const jet=f.motion.group.children.find(o=>o.geometry?.attributes.position.count===25*9).geometry.attributes.position;
  assert(Math.abs(jet.getY(0)-f.hydraulics.origin)<1e-5,'Water does not start at the fitted nozzle');
  assert(Math.abs(jet.getY(jet.count-1)-(f.lid.position.y-.008))<1e-5,'Jet misses underside of lid');
  assert(turning.length>=2,'Lid has no damped settling oscillation');assert(overshoot>raised.lidY+.02,'Lid does not overshoot');assert(Math.abs(raised.lidSpeed)<.002&&Math.abs(raised.tilt)<.001,'Lid does not settle');
  const waterDrops=f.motion.group.children.find(o=>o.isInstancedMesh&&o.count===156),quadrants=new Set(),dropMatrix=new THREE.Matrix4(),dropPosition=V();for(let i=0;i<waterDrops.count;i++){waterDrops.getMatrixAt(i,dropMatrix);dropPosition.setFromMatrixPosition(dropMatrix);quadrants.add(`${Math.sign(dropPosition.x-f.x)},${Math.sign(dropPosition.z-f.z)}`);}assert.equal(quadrants.size,4,'Water is not distributed around the lid');
  for(let step=0;step<30;step++){f.motion.update(1/30,32+step/30,true,1);for(let i=0;i<waterDrops.count;i++){waterDrops.getMatrixAt(i,dropMatrix);dropPosition.setFromMatrixPosition(dropMatrix);assert((dropPosition.x/4.7)**2+((dropPosition.z-2.5)/3.45)**2<1,'A fountain droplet exits the pond');assert(dropPosition.z>3.45,'A fountain droplet crosses the bridge');}}
  for(const o of f.motion.group.children){if(o.isInstancedMesh)for(const n of o.instanceMatrix.array)assert(Number.isFinite(n),'Water matrix is not finite');if(o.geometry?.attributes.position)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n),'Stream geometry is not finite');}
}
const visibleMoon=createVisibleMoon({scene:skyTest});
const windowMaterial=mat('#ffffff'),lanternMaterial=mat('#ffffff'),moon=visibleMoon.material,moonCraters=visibleMoon.craters,windows=[new THREE.PointLight('#fff',10)],lanterns=[{bulb:new THREE.SpotLight('#fff',6),base:6}],coldLights=[{light:new THREE.DirectionalLight('#fff',1.6),base:1.6}],halo=visibleMoon.halo;
scene.fog=new THREE.FogExp2('#000000');
const palaceGlazing=[mat('#fff'),mat('#fff')],palaceMoonTrim=[mat('#fff'),mat('#fff')];
const night=createNightLighting({scene,renderer:{},facade,windowMaterial,palaceGlazing,palaceMoonTrim,windowHaze:haze,windows,lanternMaterial,lanterns,moon,moonCraters,halo,spores,ghosts,coldLights,garden:g});
assert.equal(night.update(0).moon,defaultAtmosphere.moonStrength);
assert.equal(moon.uniforms.uVisibility.value,1);
night.setMoonStrength(.75);night.update(0);assert.equal(moon.uniforms.uEclipse.value,0);
night.setMoonStrength(defaultAtmosphere.moonStrength);night.update(0);
const sewingLamp=facade.lights.find(l=>l.doorstepBoost>0).lamp,baseSewingLight=sewingLamp.intensity;
const baseWindow=windowMaterial.emissiveIntensity,baseHaze=haze.snapshot().level;
night.update(0,1);
assert(sewingLamp.intensity>baseSewingLight&&windowMaterial.emissiveIntensity<baseWindow&&haze.snapshot().level<baseHaze,'Doorstep should favor the sewing prop over the glowing panes');
night.update(0);
assert.equal(sewingLamp.intensity,baseSewingLight);assert.equal(windowMaterial.emissiveIntensity,baseWindow);
night.setMoonStrength(.2);night.update(0);assert(moon.uniforms.uEclipse.value>.9,'Dimming moonlight did not trigger button-stone eclipse');assert.equal(moon.uniforms.uVisibility.value,1,'Eclipsed moon vanished before zero');
night.setMoonStrength(0);night.update(0);assert.equal(moon.uniforms.uVisibility.value,0,'Moon occludes stars at zero moonlight strength');
night.setMoonStrength(defaultAtmosphere.moonStrength);night.update(0);
night.update(0);night.set('facade',false);night.update(.55);assert(facade.snapshot().level>0&&facade.snapshot().level<1);const intermediate=facade.snapshot().light;night.set('facade',true);night.update(0);assert.equal(facade.snapshot().light,intermediate,'Wall light reversal jumps');night.update(3);assert.equal(facade.snapshot().level,1);
night.update(0);night.set('windows',false);night.set('lanterns',false);const fading=night.update(.5);assert(fading.windows>0&&fading.windows<1&&fading.lanterns>0&&fading.lanterns<1,'Lights should still be fading');assert(windowMaterial.emissiveIntensity>0&&windows[0].intensity>0);assert(bridgeLights.every((l,i)=>l.intensity>0&&l.intensity<bridgeLightBaseline[i]));
night.update(.76);assert.equal(night.groups.lanterns.value,0,'Lamp off duration should be 1.26 seconds');assert(night.groups.windows.value>0);night.update(.24);assert.equal(night.groups.windows.value,0,'Window off duration should be 1.5 seconds');assert.equal(haze.snapshot().level,0,'Window halo remains after lights go out');
for(const id of Object.keys(night.groups))night.set(id,false);for(const z of g.zones)g.setZone(z.id,false,false);night.update(3);
for(const value of Object.values(night.update(0,1)))assert.equal(value,0);assert.equal(windowMaterial.emissiveIntensity,0);assert([...palaceGlazing,...palaceMoonTrim].every(m=>m.emissiveIntensity===0)&&palaceStep.intensity===0);assert.equal(lanternMaterial.emissiveIntensity,0);assert.equal(windows[0].intensity,0);assert.equal(lanterns[0].bulb.intensity,0);assert(bridgeLights.every(l=>l.intensity===0));assert.equal(coldLights[0].light.intensity,0);assert.equal(g.fountains[0].light.intensity,0);assert.equal(moon.emissiveIntensity,0);assert.equal(spores.snapshot().light,0);assert.equal(facade.snapshot().light,0);assert.equal(sewingLamp.intensity,0);
assert.equal(ghosts.snapshot().light,0,'Ghosts remain lit after switching everything off');
console.log(JSON.stringify({counts:g.counts,soilBeds:g.soilSurfaces.length,mainMushrooms:mainMushrooms.length,closePairs,layeredPairs,companionFlowers:g.companions.length,fenceBells:fenceBells.length,roadside:pathBotany.snapshot(),violetMargin:marginTest.snapshot(),understory:understory.snapshot(),bridgePlanters:bridgeDecor.userData.planters.length,bridgeLanterns:bridgeLights.length,pondPlantings:g.waterSnapshot(),swing:nook.snapshot(),porchCurios:porchCurios.snapshot(),mushroomStages:[0,1,2].map(stage=>mushroomPlacements.filter(p=>p.stage===stage).length),botanicalMeshes,bridgeClearance:g.clearance,stars:nightSky.snapshot().stars,ghostCapacity,checks:'in-bounds layered mushroom canopies and multiscale soil relief, brushed bridge lantern fades, sewn verge clearance, four lily colonies and safe floating ornaments, sprite-free carved pumpkins, measured rear and entry planting, vine-draped swing, stationary frame and clear flagstone spur, sharper pond profiles and 50% startup fountain height, cap spacing, four porch still-life and step clearances, shared fading candle lights, understory path and bed clearances, bridge ornament deck clearance, layout clearances, raised soil and planted roots, finite geometry, eight botanical animations and scarlet tree, moon direction and water highlight alignment, depth-tested window haze, eight patterned spore signatures with quiet gaps and synchronized flower cues, bounded Fine scaling and finer pond reflections, path petals and plant clearances, reversible facade lamps, reflective pond decorations, negative frame protection, radial droplets inside pond, gravity and damped lid oscillation, 1.26s lamp / 1.5s window fades, clustered stars, clear ridge, configurable cloud veil and isolated low mist, three aligned doors, stairs and aprons, bridge approach tangents, shared default atmosphere, seven facade fixtures, three themed facade reliefs, three lantern styles and cat-vine gate, 900s ghost spacing, density fades and isolated bridge encounters, paused ghosts, independent paused plant transitions, Soft flower and reflection quality, one local mirror-flower glance, two offset heartbeat cues, selective plant accents, one-shot velvet spores, bounded per-flower lights and eight-channel surface bounce with paused zone controls, and complete lights out passed'},null,2));

