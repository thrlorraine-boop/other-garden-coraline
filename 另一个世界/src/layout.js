import * as THREE from 'three';

// Shared footprints keep paths, beds, lamps and furniture out of one another.
export const islandPlan={radius:14.2,depthScale:.88,fenceX:13.35,fenceZ:11.65,gateX:1,gateZ:11.3};
export const housePlans=[
  {x:.7,z:-6.5,main:true,kind:'palace',rotation:-.055,color:'pink',rx:3,rz:2.1},
  {x:-5.9,z:-6.2,scale:.86,kind:'theatre',rotation:.18,color:'lilac',rx:2.1,rz:1.9},
  {x:6.45,z:-5.9,scale:.8,kind:'circus',rotation:-.22,color:'teal',rx:2.15,rz:1.8}
];
// Doorstep, landing and path endpoints are derived from the same local plan.
export const entrancePlans=housePlans.map(h=>{
  const front=h.kind==='palace'?1.75:h.kind==='theatre'?1.625:1.575;
  const porchCenter=front+.65,porchEdge=porchCenter+.82,stairBack=porchEdge-.025;
  const stairRun=1.08,foot=stairBack+stairRun,landing=foot+.38,scale=h.scale||1;
  const world=(x,z,y=.19)=>new THREE.Vector3(h.x+scale*(Math.cos(h.rotation)*x+Math.sin(h.rotation)*z),y,h.z+scale*(-Math.sin(h.rotation)*x+Math.cos(h.rotation)*z));
  return {...h,front,porchCenter,porchEdge,stairBack,stairRun,foot,landing,stairWidth:h.main?1.82:1.5,world,
    pathEnd:world(0,landing,.15)};
});
export const bridgePlan={halfSpan:5.15,landing:5.66,z:2.5,width:1.58};
// Curated objects occupy the four pockets beside the front steps, never the
// stair approach. Their footprints also reserve space in ground-cover passes.
export const porchCurioPlans=[
  {id:'theatre-relics',kind:'theatre',x:-1.75,z:4.55,r:.45},
  {id:'sewing-keepsakes',kind:'palace',x:-1.8,z:4.5,r:.48},
  {id:'watchful-cat',kind:'circus',x:-1.509,z:4.622,r:.43},
  {id:'mouse-circus',kind:'circus',x:1.55,z:4.4,r:.45}
].map(p=>{const house=entrancePlans.find(e=>e.kind===p.kind),world=house.world(p.x,p.z,.15);return {...p,localX:p.x,localZ:p.z,x:world.x,z:world.z,rotation:house.rotation,scale:house.scale||1};});
export const inPorchCurio=(x,z,margin=0)=>porchCurioPlans.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+margin);
export const bridgeHeight=x=>.5+1.55*Math.max(0,1-(x/bridgePlan.halfSpan)**2);
export const bedPlans=[
  {id:'blue-front',type:0,x:-9,z:.9,rx:2.25,rz:2.5},
  {id:'blue-back',type:0,x:-9.4,z:-3.15,rx:1.9,rz:1},
  {id:'fungi',type:1,x:-8.38,z:6.29,rx:2.35,rz:2.03,rotation:-.12,outline:[.884,1.028,1.116,1.144,1.056,.884,.788,.776,.896,.964,.944,.86,.8,.776,.788,.836,.908,1.028,1.048,.968,.788,.788,.932,1.076,1.148,1.148,1.148,1.096,.992,.872,.824,.824]},
  {id:'bells-front',type:2,x:8,z:5.55,rx:2.7,rz:2.45},
  {id:'bells-side',type:2,x:9.55,z:-.4,rx:2.4,rz:2.25},
  {id:'blossom',type:2,x:10.35,z:-4.55,rx:1.4,rz:1.2},
  {id:'woodland',type:0,x:-9.55,z:-5.8,rx:1,rz:1},
  {id:'rear-velvet',type:1,x:-3.4,z:-9.45,rx:1.8,rz:.72},
  {id:'rear-bells',type:2,x:4.7,z:-9.55,rx:1.5,rz:.6},
  {id:'fern-front',type:5,x:-5.2,z:9.3,rx:2.7,rz:.8,rotation:.3},
  {id:'chair-velvet',type:1,x:-11.65,z:3.29,rx:.81,rz:.45,rotation:.10},
  {id:'rear-palace-velvet',type:1,x:-.45,z:-10.10,rx:.72,rz:.59,rotation:-.24},
  {id:'rear-circus-embers',type:2,x:7.23,z:-8.21,rx:.65,rz:.56,rotation:.12},
  {id:'rear-theatre-trumpets',type:0,x:-6.92,z:-8.55,rx:.99,rz:.49,rotation:.08},
  {id:'rear-palace-embers',type:2,x:1.88,z:-10.34,rx:.74,rz:.43,rotation:.09},
  {id:'rear-circus-trumpets',type:0,x:9.25,z:-6.95,rx:.72,rz:.49,rotation:.12},
  {id:'bells-fence',type:2,x:12.16,z:1.85,rx:.63,rz:1.44,rotation:.34}
];
export const treePlans=[[-9.55,-6.05,6.1],[-3.4,-9.45,6.2],[5.1,-9.55,6.4],[10.3,-4.3,5.1]];
export const scarletTreePlan={id:'scarlet-bridge-tree',x:7.3,z:2.05,h:4.45,r:.67};
// The narrow entry pocket is measured from the real deck edge, not the
// wider exclusion reserved for scattered plants around a facade.
const palaceEntryVine=entrancePlans[0].world(1.88,3.70);
export const topiaryPlans=[
  {id:'spiral-west',x:-12.25,z:.8,h:3.6,width:.72,r:.6},
  {id:'spiral-east',x:11.3,z:3.9,h:3.3,width:.7,r:.6},
  {id:'spiral-west-door',x:-3.3,z:-2.4,h:2.7,width:.54,r:.5},
  {id:'spiral-east-door',x:2.8,z:9.4,h:3,width:.57,r:.5},
  {id:'spiral-woodland',x:-12.1,z:-2.8,h:3.7,width:.6,r:.5},
  {id:'spiral-palace-east',x:3.81,z:-3.48,h:1.95,width:.31,r:.47,shoots:48},
  {id:'spiral-palace-steps',x:palaceEntryVine.x,z:palaceEntryVine.z,h:1.38,width:.43,r:.43,shoots:42,narrow:.54,atDeckEdge:true}
];
export const restAreas=[{x:4.2,z:8.65,rx:1.8,rz:1.2},{x:-10.9,z:4.55,rx:1.05,rz:.65}];
export const lampPlans=[
  {id:'entry',x:-1.1,z:10.65,angle:-1.3,style:'path',scale:.9},
  {id:'west-path',x:-3.25,z:6,angle:-1.5,style:'path',scale:.85},
  {id:'east-path',x:4.45,z:.15,angle:1.2,style:'path',scale:.85},
  {id:'west-door',x:-4.15,z:-2.15,angle:-1.45,style:'path',scale:.8},
  {id:'reading',x:5.75,z:7.8,angle:-.65,style:'petal',scale:.95},
  {id:'mushroom',x:-11.65,z:5.3,angle:.2,style:'cage',scale:.8}
];
export const furniturePlans=[
  {id:'swing',x:4.12,z:8.28,r:1.17,angle:-.24},
  {id:'chair-west',x:-10.2,z:4.55,r:.55,angle:1.2},
  {id:'pot-a',x:5.48,z:9.30,r:.39},
  {id:'pot-b',x:5.9,z:8.75,r:.22},
  {id:'pot-c',x:-11.7,z:4.55,r:.3},
  {id:'pot-d',x:8,z:-3.25,r:.3}
];
// A narrow spur branches to the swing; small leafy pockets flank it instead
// of spreading across the path, the terrace, or the view of the pond.
export const swingApproach=[
  {x:1.05,z:9.05,r:.29},{x:1.53,z:8.85,r:.27},{x:2.02,z:8.60,r:.29},
  {x:2.50,z:8.37,r:.29},{x:2.99,z:8.24,r:.24}
];
export const swingBeds=[
  {x:1.28,z:8.31,r:.44},{x:2.19,z:7.85,r:.53},{x:3.00,z:7.24,r:.42},
  {x:1.72,z:9.65,r:.44},{x:4.18,z:9.64,r:.39}
];
const swingLandscape=[...swingApproach,...swingBeds];
const V=(x,z)=>new THREE.Vector3(x,.15,z);
export const pathCurves=[
  new THREE.CatmullRomCurve3([[1,11.3],[.1,9.9],[-2.15,8.35],[-4.1,6.6],[-5.7,5.1],[-5.95,3.05],[-5.94,2.5],[-bridgePlan.landing,2.5]].map(p=>V(...p))),
  new THREE.CatmullRomCurve3([[bridgePlan.landing,2.5],[5.9,2.5],[5.85,1.85],[5.95,.55],[4.7,-1.2],[2.35,-1.45]].map(p=>V(...p)).concat(entrancePlans[0].world(0,entrancePlans[0].landing+.65,.15),entrancePlans[0].pathEnd)),
  new THREE.CatmullRomCurve3([V(-5.95,3.05),V(-5.8,1.35),V(-5.5,-.45),entrancePlans[1].world(0,entrancePlans[1].landing+.62,.15),entrancePlans[1].pathEnd]),
  new THREE.CatmullRomCurve3([V(4.7,-1.2),V(5.3,-1.6),entrancePlans[2].world(0,entrancePlans[2].landing+.48,.15),entrancePlans[2].pathEnd])
];
const pathSamples=pathCurves.flatMap(c=>c.getSpacedPoints(Math.ceil(c.getLength()/.12)));
export function pathDistance(x,z){let d=Infinity;for(const p of pathSamples){const dx=x-p.x,dz=z-p.z;d=Math.min(d,dx*dx+dz*dz);}return Math.sqrt(d);}
export function isPath(x,z,margin=0){const reach=.76+margin;if(reach<=0)return false;const r2=reach*reach;for(const p of pathSamples){const dx=x-p.x,dz=z-p.z;if(dx*dx+dz*dz<r2)return true;}return false;}
export const pathHeight=p=>.18+.08*Math.max(0,1-Math.min(Math.hypot(p.x+bridgePlan.landing,p.z-bridgePlan.z),Math.hypot(p.x-bridgePlan.landing,p.z-bridgePlan.z))/1.05);
function bedEdge(b,a){
  const scallop=1+.025*Math.sin(a*3+b.x)+.018*Math.cos(a*5+b.z);
  if(!b.outline)return scallop;
  const n=b.outline.length,u=((a/(2*Math.PI)%1+1)%1)*n,i=Math.floor(u),t=u-i;
  return scallop*THREE.MathUtils.lerp(b.outline[i],b.outline[(i+1)%n],t*t*(3-2*t));
}
export function bedRadiusAt(b,x,z,margin=0){const p=bedLocal(b,x,z),dx=p.x/(b.rx+margin),dz=p.z/(b.rz+margin);return Math.hypot(dx,dz)/bedEdge(b,Math.atan2(dz,dx));}
export function bedPoint(b,a,r=1){const k=bedEdge(b,a)*r,c=Math.cos(b.rotation||0),s=Math.sin(b.rotation||0),x=Math.cos(a)*b.rx*k,z=Math.sin(a)*b.rz*k;return {x:b.x+x*c-z*s,z:b.z+x*s+z*c};}
export function bedLocal(b,x,z){const c=Math.cos(b.rotation||0),s=Math.sin(b.rotation||0),dx=x-b.x,dz=z-b.z;return {x:dx*c+dz*s,z:-dx*s+dz*c};}
export function bedHeight(b,x,z){const p=bedLocal(b,x,z),dx=p.x/b.rx,dz=p.z/b.rz,a=Math.atan2(dz,dx),r=Math.hypot(dx,dz)/bedEdge(b,a),t=Math.max(0,1-r*r);return .14+.26*t**.7+Math.sin(x*3.1+z*.9)*Math.cos(z*2.7)*.035*t;}
export function inBed(x,z,margin=0){return bedPlans.some(b=>bedRadiusAt(b,x,z,margin)<1);}
export function inRestArea(x,z,margin=0){return restAreas.some(b=>((x-b.x)/(b.rx+margin))**2+((z-b.z)/(b.rz+margin))**2<1)||[...furniturePlans,...topiaryPlans,scarletTreePlan].some(p=>Math.hypot(x-p.x,z-p.z)<p.r+margin+.2)||lampPlans.some(p=>Math.hypot(x-p.x,z-p.z)<.45+margin);}
// Solid ground-level volumes include the porch, bay, turret and exterior
// ladder. Transform into each building's space so tilted facades keep clearance.
export function inHouse(x,z,margin=0,{atDeckEdge=false}={}){return housePlans.some(p=>{
  const s=p.scale||1,dx=(x-p.x)/s,dz=(z-p.z)/s,c=Math.cos(p.rotation),sn=Math.sin(p.rotation),lx=c*dx-sn*dz,lz=sn*dx+c*dz,m=margin/s+(atDeckEdge?.025:.08);
  const rect=(cx,cz,rx,rz)=>Math.abs(lx-cx)<rx+m&&Math.abs(lz-cz)<rz+m;
  const entry=entrancePlans.find(e=>e.kind===p.kind),porch=atDeckEdge?[entry.porchCenter,2.5,.82]:[2.75,2.5,1];
  if(rect(0,entry.foot-.25,entry.stairWidth/2+.1,.45))return true;
  if(p.kind==='palace')return rect(0,0,2.4,1.8)||rect(0,...porch)||Math.hypot(lx-2.25,lz+.35)<1.02+m||Math.hypot(lx+2.35,lz+.45)<.85+m;
  if(p.kind==='theatre')return rect(0,0,1.95,1.7)||rect(0,2.65,2.05,1.05);
  return rect(0,0,1.7,1.65)||rect(0,2.6,1.78,1.05)||rect(1.95,0,.35,.2);
});}
// Clearance for measured footprints placed on bare ground, outside built beds.
export function fitsGardenPocket(x,z,r){
  return (x/(islandPlan.fenceX-.24-r))**2+(z/(islandPlan.fenceZ-.23-r))**2<1&&
    (x/(4.88+r))**2+((z-2.5)/(3.64+r))**2>1&&
    !isPath(x,z,r+.05)&&!inHouse(x,z,r+.10)&&!inRestArea(x,z,r)&&!inPorchCurio(x,z,r+.14)&&
    !swingLandscape.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r+.04)&&
    !treePlans.some(([tx,tz])=>Math.hypot(x-tx,z-tz)<.56+r);
}
export function auditLayout(){
  const issues=[],gaps=[];
  const objects=[...furniturePlans,...topiaryPlans,scarletTreePlan,...porchCurioPlans,...lampPlans.map(p=>({...p,r:p.style==='path'?.22:.3}))];
  for(const p of objects){const gap=pathDistance(p.x,p.z)-.7-p.r;gaps.push({id:p.id,gap:+gap.toFixed(2)});if(gap<.03)issues.push(`${p.id} intersects a path`);if((p.x/(islandPlan.fenceX-.2))**2+(p.z/(islandPlan.fenceZ-.2))**2>1)issues.push(`${p.id} outside fence`);}
  for(const p of objects){if((p.x/(4.9+p.r))**2+((p.z-2.5)/(3.65+p.r))**2<1)issues.push(`${p.id} intersects pool rim`);if(inHouse(p.x,p.z,p.r,{atDeckEdge:p.atDeckEdge}))issues.push(`${p.id} intersects house`);}
  for(let i=0;i<objects.length;i++)for(let j=i+1;j<objects.length;j++){const a=objects[i],b=objects[j],gap=Math.hypot(a.x-b.x,a.z-b.z)-a.r-b.r;if(gap<.04)issues.push(`${a.id} / ${b.id}: ${gap.toFixed(2)}`);}
  for(const bed of bedPlans)for(let i=0;i<120;i++){
    const {x,z}=bedPoint(bed,i/120*Math.PI*2);
    if(isPath(x,z,.2)){issues.push(`${bed.id} border intersects path`);break;}
    if(inHouse(x,z,.22)){issues.push(`${bed.id} border intersects house`);break;}
    const object=objects.find(p=>Math.hypot(p.x-x,p.z-z)<p.r+.22);if(object){issues.push(`${bed.id} border touches ${object.id}`);break;}
    if(restAreas.some(p=>((x-p.x)/(p.rx+.2))**2+((z-p.z)/(p.rz+.2))**2<1)){issues.push(`${bed.id} border touches terrace`);break;}
    if((x/(islandPlan.fenceX-.25))**2+(z/(islandPlan.fenceZ-.25))**2>.99){issues.push(`${bed.id} border reaches fence`);break;}
  }
  for(let i=0;i<bedPlans.length;i++)for(let j=i+1;j<bedPlans.length;j++){
    const a=bedPlans[i],b=bedPlans[j];let gap=Infinity;
    for(let k=0;k<80;k++){const p=bedPoint(a,k/80*Math.PI*2);for(let n=0;n<80;n++){const q=bedPoint(b,n/80*Math.PI*2);gap=Math.min(gap,Math.hypot(p.x-q.x,p.z-q.z));}}
    if(gap<.45)issues.push(`${a.id} / ${b.id} stone borders overlap`);
  }
  return {issues,pathClearances:gaps};
}
