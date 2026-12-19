import * as THREE from 'three';
import {entrancePlans} from './layout.js';
import {createEntrance,createPorch} from './entrances.js';

// Three distinct storybook interpretations of the residents' spaces, rather
// than three copies of the same house. All lighted panes share the window switch.
export function createResidences({houseRoot,housePlans,M,mat,mesh,box,ball,line,rod,leaf,wobble,rand,V,window,gable,tower,chimney,light,warmLights,windowHaze}){
  const plum=mat('#70445f'),plumDark=mat('#4e344b'),rose=mat('#b87591'),cream=mat('#c3b4a6'),sage=mat('#638071'),circus=mat('#8b6657'),burgundy=mat('#7e3e4e'),roof=mat('#333d53'),brass=mat('#9b875b',{metalness:.25,roughness:.75});
  const roots=[];
  function group(plan,name){const g=new THREE.Group();g.name=name;g.position.set(plan.x,.19,plan.z);g.rotation.y=plan.rotation;g.rotation.z=plan.main?-.016:.025;g.scale.setScalar(plan.scale||1);houseRoot.add(g);roots.push(g);return g;}
  function siding(g,color,w,d,height){
    box(g,M.edge,0,.22,0,w+.18,.44,d+.15);mesh(wobble(new THREE.BoxGeometry(w,height,d,4,8,3),.018),color,g,0,.45+height/2,0);
    for(let i=0;i<height/.2;i++)for(const side of [-1,1]){box(g,color,0,.5+i*.2,side*(d/2+.025),w+.025,.024,.045);box(g,color,side*(w/2+.025),.5+i*.2,0,.045,.024,d);}
    for(const x of [-w/2+.04,w/2-.04])for(const z of [-d/2,d/2])box(g,cream,x,height/2+.45,z,.11,height,.1);
  }
  function plaque(g,text,x,y,z,w=1.4){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d');
    c.fillStyle='#271e2c';c.fillRect(0,0,512,128);
    c.strokeStyle='#e4c795';c.lineWidth=5;c.strokeRect(8,8,496,112);
    c.strokeStyle='#7d5c3f';c.lineWidth=1.5;c.strokeRect(15,15,482,98);
    c.fillStyle='#fff4df';c.textAlign='center';c.font='bold 29px Georgia,serif';
    c.shadowColor='#e8b56f';c.shadowBlur=8;c.fillText(text,256,77);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    box(g,mat('#ffffff',{map:texture,emissive:'#ffdfaa',emissiveMap:texture,emissiveIntensity:.55,roughness:.4,bumpMap:null}),x,y,z,w,.32,.09);
  }
  function roundWindow(g,x,y,z,r=.34,hero=false){const glow=new THREE.Group();glow.position.set(x,y-r,z);g.add(glow);windowHaze?.add(glow,r*2,r*2,'circle',hero?1.12:1);mesh(new THREE.CircleGeometry(r,24),hero?M.palaceWindow:M.window,g,x,y,z);mesh(new THREE.TorusGeometry(r+.025,.045,6,24),cream,g,x,y,z+.025);for(const a of [0,Math.PI/2]){const bar=box(g,cream,x,y,z+.045,r*1.9,.035,.05);bar.rotation.z=a;}}
  function sideWindows(g,w,d,levels){for(const y of levels)for(const side of [-1,1])for(const z of [-.7,.7]){const q=new THREE.Group();q.position.set(side*(w/2+.035),y,z);q.rotation.y=side*Math.PI/2;g.add(q);window(q,0,0,0,.48,.9);}}
  function entry(g,kind,width){const plan=entrancePlans.find(p=>p.kind===kind);createPorch({parent:g,plan,width,M,mat,mesh,box,ball,line,rod,V});createEntrance({parent:g,plan,M,mat,mesh,box,ball,line,rod,V});}
  let windowPattern=null,palacePattern=null;
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,256,256);ctx.filter='blur(5px)';ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(64,224);ctx.lineTo(192,224);ctx.lineTo(192,96);ctx.arc(128,96,64,0,Math.PI,true);ctx.closePath();ctx.fill();ctx.filter='blur(2px)';ctx.fillStyle='#15100d';ctx.fillRect(123,32,10,198);ctx.fillRect(60,137,136,9);
    windowPattern=new THREE.CanvasTexture(c);
    // A softer penumbra and narrower mullions distinguish the palace's bay
    // light from the other patterned windows. The footprint stays local.
    const hero=document.createElement('canvas');hero.width=hero.height=512;
    const h=hero.getContext('2d');h.scale(2,2);h.fillStyle='#000';h.fillRect(0,0,256,256);
    const glow=h.createRadialGradient(128,132,22,128,132,123);
    glow.addColorStop(0,'#fff7e8');glow.addColorStop(.63,'#FFF');glow.addColorStop(1,'#a99883');
    h.fillStyle=glow;h.filter='blur(6px)';h.beginPath();h.moveTo(60,221);h.lineTo(196,221);h.lineTo(196,102);h.arc(128,102,68,0,Math.PI,true);h.closePath();h.fill();
    h.filter='blur(2.5px)';h.fillStyle='#281e1a';h.fillRect(124,31,8,198);h.fillRect(62,140,132,7);
    palacePattern=new THREE.CanvasTexture(hero);
  }
  // Window spill points out through the glazing. A point in front of the
  // facade would illuminate the same wall and send light through the house.
  function warm(g,front,y,intensity,distance,x=0,shadow=false){
    const hero=g===roots[0]&&shadow;
    const spill=new THREE.SpotLight('#ffbc78',intensity*(g.scale.x**2),distance,hero?.83:.92,.72,2);
    g.add(spill,spill.target);spill.position.set(x,y,front+.16);spill.target.position.set(x,y-1.45,front+2.7);spill.map=hero?palacePattern:shadow?windowPattern:null;
    spill.castShadow=shadow;
    const size=hero?1024:512;spill.shadow.mapSize.set(size,size);
    spill.shadow.normalBias=hero?.013:.025;spill.shadow.bias=hero?-.00016:-.0003;spill.shadow.camera.near=hero?.32:.12;
    spill.userData.isWindowLight=true;spill.userData.canCastShadow=shadow;
    warmLights.push(spill);
  }
  function porchBounce(g,z){}

  const palacePlan=housePlans.find(p=>p.kind==='palace'),palace=group(palacePlan,'Pink Palace Apartments');
  siding(palace,rose,4.7,3.5,6.1);gable(palace,4.95,3.65,6.5,9.05,rose,.18,true);
  for(const y of [.95,2.85,4.75]){for(const x of [-1.38,1.28])window(palace,x,y,1.84,.67,1.18,true,true);for(const x of [-1.35,1.25]){const q=new THREE.Group();q.position.set(x,y,-1.79);q.rotation.y=Math.PI;palace.add(q);window(q,0,0,0,.63,1.05);}box(palace,cream,0,y-.14,1.81,4.85,.1,.15);}
  sideWindows(palace,4.7,3.5,[1,2.9,4.8]);entry(palace,'palace',4.7);
  // Wraparound porch trim, bay window and a tall octagonal corner turret.
  tower(palace,2.25,-.35,.4,6.85,.8,rose);
  const bay=new THREE.Group();bay.position.set(-2.35,.35,-.45);bay.rotation.y=-Math.PI/2;palace.add(bay);mesh(new THREE.CylinderGeometry(.74,.82,2.9,6),plum,bay,0,1.7,0);
  for(let i=-1;i<=1;i++){const a=i*Math.PI/3,q=new THREE.Group();q.position.set(Math.sin(a)*.72,.9,Math.cos(a)*.72);q.rotation.y=a;bay.add(q);window(q,0,0,0,.42,1.25);}mesh(new THREE.ConeGeometry(.9,.9,6),roof,bay,0,3.6,0);
  box(palace,cream,0,4.38,2.05,2.5,.12,.65);for(let k=0;k<12;k++)rod(palace,cream,[-1.16+k*.21,4.4,2.33],[-1.16+k*.21,5,2.33],.025);box(palace,cream,0,5.02,2.33,2.58,.07,.09);
  roundWindow(palace,.15,7.35,1.89,.35,true);chimney(palace,-1.35,7.4,-.9);plaque(palace,'PINK PALACE APARTMENTS',0,2.98,2.55,2.25);
  rod(palace,M.iron,[.18,9.05,0],[.18,9.9,0],.024);const vane=mesh(new THREE.TorusGeometry(.17,.025,5,24,Math.PI*1.6),brass,palace,.2,9.75,0);vane.rotation.z=.4;
  for(const x of [-1.38,1.28])warm(palace,1.84,1.55,24,5.5,x,x<0);
  warm(palace,1.84,3.45,16,5.5,1.28);
  porchBounce(palace,3);

  const theatrePlan=housePlans.find(p=>p.kind==='theatre'),theatre=group(theatrePlan,'Spink & Forcible: Plum Theatre Cottage');
  siding(theatre,plum,3.8,3.25,3.85);gable(theatre,4.05,3.4,4.25,6.2,plum,-.25);sideWindows(theatre,3.8,3.25,[.95,2.6]);entry(theatre,'theatre',3.8);
  for(const x of [-1.2,1.15])window(theatre,x,.9,1.72,.68,1.15);
  for(const x of [-1,1]){window(theatre,x,2.7,1.72,.63,.95);for(const s of [-1,1]){box(theatre,burgundy,x+s*.22,3.2,1.84,.16,.7,.025,s*.09);ball(theatre,brass,x+s*.2,3.1,1.87,.03);}}
  roundWindow(theatre,-.25,5.05,1.75,.34);chimney(theatre,-1.13,4.75,-.8);
  for(const y of [.95,2.7]){for(const x of [-1.15,1.1]){const q=new THREE.Group();q.position.set(x,y,-1.65);q.rotation.y=Math.PI;theatre.add(q);window(q,0,0,0,.58,1.05);}}
  box(theatre,plumDark,0,.75,-1.65,1.05,1.5,.08);box(theatre,cream,0,1.55,-1.68,1.18,.1,.12);ball(theatre,brass,.35,.72,-1.71,.05,.05,.05);roundWindow(theatre,-.25,5.05,-1.68,.32);
  // A velvet scalloped canopy and paired theatre masks frame the front door.
  for(let i=0;i<12;i++){const x=-1.55+i*.28;box(theatre,i%2?plumDark:burgundy,x,2.95,2.5,.3,.11,.9);ball(theatre,i%2?plumDark:burgundy,x,2.83,2.93,.14,.16,.055);}
  for(const side of [-1,1]){
    const mask=new THREE.Group();mask.position.set(side*.42,3.53,1.88);mask.rotation.z=side*.15;theatre.add(mask);ball(mask,cream,0,0,0,.2,.26,.06);
    for(const x of [-.065,.065])ball(mask,plumDark,x,.05,.055,.035,.025,.015);
    const smile=[];for(let k=0;k<=12;k++){const t=k/12;smile.push(V((t-.5)*.18,-.085+(side===1?1:-1)*Math.sin(t*Math.PI)*.04,.067));}line(mask,plumDark,smile,.013,12);
  }
  plaque(theatre,'SPINK & FORCIBLE',0,3.98,1.86,1.65);
  for(const side of [-1,1]){mesh(new THREE.CylinderGeometry(.25,.2,.32,10),plumDark,theatre,side*1.5,.35,2.04);for(let k=0;k<5;k++){const a=k*2.4;leaf(theatre,V(side*1.5,.5,2.04),V(side*1.5+Math.cos(a)*.28,.9,2.04+Math.sin(a)*.25),.07,sage);}}
  for(const x of [-1.2,1.15])warm(theatre,1.72,1.5,23,5.2,x,x>0);
  porchBounce(theatre,2.8);

  const circusPlan=housePlans.find(p=>p.kind==='circus'),attic=group(circusPlan,'Bobinsky: Circus Attic Tower');
  siding(attic,sage,3.25,3.15,4.5);sideWindows(attic,3.25,3.15,[1,2.8]);entry(attic,'circus',3.25);
  for(const y of [1,2.9])for(const x of [-.95,.95])window(attic,x,y,1.68,.55,1.05);
  for(const y of [1,2.9])for(const x of [-.95,.95]){const q=new THREE.Group();q.position.set(x,y,-1.6);q.rotation.y=Math.PI;attic.add(q);window(q,0,0,0,.52,1.02);}
  for(const x of [-.32,.32])rod(attic,M.wood,[x,.3,-1.68],[x,4.45,-1.68],.032);
  for(let k=0;k<12;k++)rod(attic,M.wood,[-.32,.5+k*.33,-1.68],[.32,.5+k*.33,-1.68],.022);
  // An overhanging octagonal attic, striped tent roof and tiny star finial.
  mesh(wobble(new THREE.CylinderGeometry(1.84,1.65,2.2,8,3),.025),circus,attic,0,5.65,0);
  for(const y of [4.6,6.7])mesh(new THREE.CylinderGeometry(1.94,1.94,.1,8),cream,attic,0,y,0);
  for(let k=0;k<8;k++){const a=k/8*Math.PI*2,q=new THREE.Group();q.position.set(Math.sin(a)*1.73,5.05,Math.cos(a)*1.73);q.rotation.y=a;attic.add(q);window(q,0,0,0,.57,1.05);rod(attic,cream,[Math.sin(a)*1.79,4.6,Math.cos(a)*1.79],[Math.sin(a)*1.79,6.7,Math.cos(a)*1.79],.04);}
  const roofGeo=new THREE.ConeGeometry(2.17,2.65,8,1,false),roofMesh=new THREE.Mesh(roofGeo,[burgundy,cream]);roofMesh.position.set(.14,8.07,0);roofMesh.rotation.z=-.06;roofMesh.castShadow=roofMesh.receiveShadow=true;for(const group of roofGeo.groups)group.materialIndex=group.start<24?Math.floor(group.start/3)%2:0; // side groups below are rebuilt for alternating panels
  roofGeo.clearGroups();for(let i=0;i<8;i++)roofGeo.addGroup(i*3,3,i%2);roofGeo.addGroup(24,24,0);attic.add(roofMesh);
  for(let k=0;k<8;k++){const a=(k+.5)/8*Math.PI*2;rod(attic,brass,[Math.sin(a)*2.15,6.75,Math.cos(a)*2.15],[.2,9.39,0],.025);}
  rod(attic,M.iron,[.2,9.3,0],[.25,10.2,0],.024);const star=new THREE.Shape();for(let k=0;k<10;k++){const a=Math.PI/2+k/10*Math.PI*2,r=k%2?.09:.2;const x=Math.cos(a)*r,y=Math.sin(a)*r;k?star.lineTo(x,y):star.moveTo(x,y);}star.closePath();mesh(new THREE.ExtrudeGeometry(star,{depth:.025,bevelEnabled:false}),brass,attic,.25,10.15,0);
  const balcony=new THREE.Group();balcony.position.set(0,4.6,1.75);attic.add(balcony);box(balcony,plumDark,0,0,0,2.5,.14,.85);for(let k=0;k<11;k++)rod(balcony,M.iron,[-1.15+k*.23,.1,.4],[-1.15+k*.23,.8,.4],.025);box(balcony,brass,0,.82,.4,2.55,.045,.07);
  // A miniature bunting string and an exterior ladder allude to the circus.
  line(attic,M.iron,[V(-1.55,5.05,1.9),V(0,4.85,2.12),V(1.55,5.05,1.9)],.015,16);
  for(let k=0;k<9;k++){const x=-1.35+k*.34,flag=new THREE.Shape([new THREE.Vector2(-.12,0),new THREE.Vector2(.12,0),new THREE.Vector2(0,-.25)]);mesh(new THREE.ShapeGeometry(flag),k%2?cream:burgundy,attic,x,4.9+x*x*.06,2.12);}
  for(const x of [1.7,2.05])rod(attic,M.wood,[x,.4,0],[x+.18,4.6,0],.035);for(let k=0;k<12;k++)rod(attic,M.wood,[1.7+k*.015,.65+k*.32,0],[2.05+k*.015,.65+k*.32,0],.025);
  plaque(attic,'BOBINSKY · MOUSE CIRCUS',0,3.3,2.55,1.95);for(const x of [-.95,.95])warm(attic,1.68,1.55,24,5.2,x,x>0);
  porchBounce(attic,2.8);
  houseRoot.updateMatrixWorld(true);
  return {roots,bounds:roots.map(g=>({name:g.name,box:new THREE.Box3().setFromObject(g)}))};
}
