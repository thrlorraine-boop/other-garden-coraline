import * as THREE from 'three';
import { inBed,inRestArea,inHouse,furniturePlans,restAreas,islandPlan,treePlans,inPorchCurio,fitsGardenPocket } from './layout.js';
import {createMarginFlowers,planVioletMargin} from './margin-flowers.js';

export function* buildDetails({scene,M,mat,mesh,box,ball,line,rod,leaf,wobble,rand,random,V,isPath,garden,gardenOrnaments}){
  const TAU=Math.PI*2,fern=mat('#526b50'),fernTip=mat('#8a9468'),grass=mat('#6b7b4e'),clover=mat('#4d684e'),soil=mat('#494539'),pebble=mat('#777662');
  const cover=new THREE.Group();scene.add(cover);let patches=0;
  // A low woodland margin softens the exposed strip outside the iron fence.
  // Every cluster fits between the fence footing and the island lip; the
  // entrance stays open. Dark moss, slate and creeping leaves form loose drifts.
  const margin=new THREE.Group();margin.name='Violet flower island margin';scene.add(margin);
  const marginStone=mat('#525f58'),marginMoss=mat('#536449'),marginGround=new THREE.IcosahedronGeometry(1,1);
  for(let i=0;i<300;i++){
    const a=i*2.399963,blend=.34+.35*random();
    const rx=THREE.MathUtils.lerp(islandPlan.fenceX,islandPlan.radius,blend),rz=THREE.MathUtils.lerp(islandPlan.fenceZ,islandPlan.radius*islandPlan.depthScale,blend);
    const x=Math.cos(a)*rx,z=Math.sin(a)*rz;
    if(z>10&&Math.abs(x-islandPlan.gateX)<1.65)continue;
    if(Math.sin(a*5)+Math.cos(a*3)<-.9&&i%3!==0)continue;
    const pad=mesh(marginGround,i%6===0?marginStone:marginMoss,margin,x,.13,z);
    pad.scale.set(rand(.12,.17),rand(.045,.075),rand(.12,.17));pad.rotation.y=a;
  }
  const violetPlan=planVioletMargin(),marginFlowers=createMarginFlowers({root:margin,placements:violetPlan,mat,mesh});
  document.querySelector('canvas').dataset.outerMargin=JSON.stringify({clusters:violetPlan.length,...marginFlowers.snapshot()});
  // Solid sewing props and the low verge have priority over generic cover.
  const open=(x,z,r)=>!gardenOrnaments.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+r+.02);
  // Broad patches have different foliage habits: fern fronds in the shade,
  // low clover by stones and upright sedges on the outside of the pool.
  const anchors=[[-10.4,5.3],[-7.3,8.7],[-3.2,10.1],[5.2,10.1],[8.1,8.6],[11.5,1.8],[10.6,-1.7],[-11,-.8],[-3,-1.8],[3.4,-1.6],[-7.2,-8.5],[.3,-9.5],...treePlans.map(([x,z])=>[x,z])];
  const canGrow=(x,z,margin=.35)=>(x/(islandPlan.fenceX-.35))**2+(z/(islandPlan.fenceZ-.35))**2<.98&&!isPath(x,z,margin)&&!garden.containsPond(x,z,margin)&&!inBed(x,z,.12)&&!inRestArea(x,z,margin)&&!inHouse(x,z,margin)&&!inPorchCurio(x,z,margin)&&!garden.groundPlants.some(p=>p.free&&Math.hypot(x-p.x,z-p.z)<p.r+.19);
  const fernEdge=(x,z)=>x>-7.2&&x<-1.5&&z>8.4&&z<10.5;
  // Low surface relief fills the unplanted earth, without scattering tall
  // foliage everywhere: moss crust, humus, embedded shale and dried seed heads.
  const humus=mat('#655348'),lichen=mat('#748069'),shale=mat('#69626b'),dry=mat('#90714e'),terrain=new THREE.Group();terrain.name='Woodland floor';scene.add(terrain);
  [humus,lichen,shale,dry].forEach(garden.bounce.receive);
  const floorGeo=new THREE.IcosahedronGeometry(1,1);
  let floorPatches=0;
  for(let i=0;i<1800;i++){
    if(i%80===0)yield;
    const a=i*2.39996,r=Math.sqrt((i+.5)/1800)*(islandPlan.radius-.65),x=Math.cos(a)*r,z=Math.sin(a)*r*.88;
    if(!canGrow(x,z,.18))continue;floorPatches++;
    const start=terrain.children.length;
    const patch=mesh(floorGeo,i%7===0?shale:i%3===0?humus:M.moss2,terrain,x,.105+rand(0,.025),z);patch.scale.set(rand(.14,.34),rand(.035,.085),rand(.12,.3));patch.rotation.y=a;
    if(i%9===0){for(let k=0;k<4;k++){const theta=k*2.4;ball(terrain,lichen,x+Math.cos(theta)*.14,.15,z+Math.sin(theta)*.14,.07,.017,.055);}}
    if(i%13===0&&!fernEdge(x,z))for(let k=0;k<3;k++){const theta=a+k*2.1,p=V(x+Math.cos(theta)*.08,.14,z+Math.sin(theta)*.08),end=p.clone().add(V(Math.cos(theta)*.18,.28,Math.sin(theta)*.18));rod(terrain,dry,p.toArray(),end.toArray(),.006,.003,4);ball(terrain,dry,end.x,end.y,end.z,.025,.045,.025);}
    if(i%6===0){const end=V(x+Math.cos(a)*.2,.15,z+Math.sin(a)*.2);leaf(terrain,V(x,.13,z),end,.055,dry);}
    if(!open(x,z,.37))terrain.remove(...terrain.children.slice(start));
  }
  // Surface detail at smaller scales: pressed leaves and chipped slate just
  // above the soil. The texture supplies continuity between these accents.
  const litter=[mat('#8e624f'),mat('#87764f'),mat('#755b58')],chips=new THREE.IcosahedronGeometry(1,0);
  litter.forEach(garden.bounce.receive);
  for(let i=0;i<1060;i++){
    if(i%80===0)yield;
    const a=i*2.39996,d=Math.sqrt((i+.43)/1060)*(islandPlan.radius-.6),x=Math.cos(a)*d,z=Math.sin(a)*d*.88;
    const grain=.5+.5*Math.sin(x*1.38+z*1.24)*Math.cos(z*1.47-x*.42);
    if(grain<.29||!fitsGardenPocket(x,z,.14)||inBed(x,z,.31)||!open(x,z,.15)||
      garden.bedEdging.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+.12))continue;
    for(let j=0;j<3;j++){
      const angle=a+j*2.1,xx=x+Math.cos(angle)*.10,zz=z+Math.sin(angle)*.10,s=.035+.041*grain;
      if(i%3===0){
        const start=V(xx,.159,zz),end=start.clone().add(V(Math.cos(angle)*s*1.35,0,Math.sin(angle)*s*1.35));
        // Flatten the existing hand-cut leaf about its base on the soil.
        const chip=leaf(terrain,start,end,s*.36,litter[(i+j)%3]);
        chip.scale.y=.20;chip.position.y=.127;chip.castShadow=false;
      }else{
        const shard=mesh(chips,i%2?shale:humus,terrain,xx,.136,zz);shard.scale.set(s,.022,s*.61);shard.rotation.y=angle;shard.castShadow=false;
      }
    }
  }
  document.querySelector('canvas').dataset.floorPatches=String(floorPatches);
  // Low irregular cushions join the clumps into a planted landscape. They use
  // vertex tint, rough surfaces and buried edges rather than isolated spheres.
  const cushionMat=mat('#4e6347',{vertexColors:true}),cushionGeo=new THREE.SphereGeometry(1,9,5);
  for(let i=0;i<360;i++){
    if(i%80===0)yield;
    const [cx,cz]=anchors[i%anchors.length],a=i*2.39996,r=Math.sqrt(random())*1.9,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.75;
    if(!canGrow(x,z,.7))continue;
    const geo=cushionGeo.clone(),p=geo.attributes.position,color=[];for(let j=0;j<p.count;j++){const xx=p.getX(j),yy=p.getY(j),zz=p.getZ(j),s=.8+.12*Math.sin(xx*6+zz*3+i);p.setXYZ(j,xx*(1+.12*Math.sin(zz*5+i)),yy,zz*(1+.08*Math.sin(xx*5)));color.push(s,s,s*.87);}geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));geo.computeVertexNormals();
    const patch=mesh(geo,cushionMat,cover,x,.09,z);patch.scale.set(rand(.34,.65),rand(.08,.15),rand(.3,.55));patch.rotation.y=a;if(!open(x,z,.75))cover.remove(patch);
  }
  for(let i=0;i<1050;i++){
    if(i%80===0)yield;
    const [cx,cz]=anchors[i%anchors.length],a=rand(0,TAU),r=Math.sqrt(random())*2,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.8;
    if(!canGrow(x,z,.45))continue;
    const start=cover.children.length;patches++;
    if(i%4===0){
      ball(cover,M.moss2,x,.12,z,rand(.28,.5),.1,rand(.25,.4));
      for(let f=0;f<5;f++){
        const angle=f*1.57+rand(-.2,.2),length=rand(.4,.8),tip=V(x+Math.cos(angle)*length,.2+length*.55,z+Math.sin(angle)*length),base=V(x,.14,z);
        line(cover,fernTip,[base,base.clone().lerp(tip,.5).add(V(0,.12,0)),tip],.012,7);
        for(let k=1;k<6;k++){const t=k/6,p=base.clone().lerp(tip,t);p.y+=Math.sin(t*Math.PI)*.12;for(const s of [-1,1]){const w=(1-t)*.2;leaf(cover,p,p.clone().add(V(-Math.sin(angle)*w*s,.035,Math.cos(angle)*w*s)),.045,fern);}}
      }
    }else if(i%3===0){
      for(let k=0;k<4;k++){const a=k*2.4,xx=x+Math.cos(a)*.16,zz=z+Math.sin(a)*.16;rod(cover,clover,[xx,.13,zz],[xx,.22,zz],.006);for(let j=0;j<3;j++){const a=j/3*TAU;const p=ball(cover,clover,xx+Math.cos(a)*.055,.23,zz+Math.sin(a)*.055,.065,.012,.055);p.rotation.y=a;}}
    }else if(i%5===0){
      // Thick low rosettes fill front corners without obscuring the flowers.
      for(let k=0;k<7;k++){const a=k*2.39996,h=rand(.26,.5),length=rand(.3,.55);leaf(cover,V(x,.12,z),V(x+Math.cos(a)*length,.13+h,z+Math.sin(a)*length),.1,k%3?clover:fernTip);}
    }else{
      for(let k=0;k<5;k++){const a=k*2.4,h=rand(.18,.48);leaf(cover,V(x,.13,z),V(x+Math.cos(a)*h*.45,.13+h,z+Math.sin(a)*h*.45),.025,grass);}
    }
    if(!open(x,z,i%4===0?.86:.57))cover.remove(...cover.children.slice(start));
  }
  for(let i=0;i<100;i++){
    const a=rand(0,TAU),r=rand(6,islandPlan.radius-.8),x=Math.cos(a)*r,z=Math.sin(a)*r*.88;if(!canGrow(x,z,.4))continue;
    const start=cover.children.length;
    if(i%3===0){const p=mesh(wobble(new THREE.IcosahedronGeometry(rand(.07,.16),0),.008),pebble,cover,x,.14,z);p.scale.y=.5;}
    else leaf(cover,V(x,.12,z),V(x+rand(-.2,.2),.13,z+rand(.12,.3)),.055,soil);
    if(!open(x,z,.37))cover.remove(...cover.children.slice(start));
  }
  const ceramic=mat('#638a84',{roughness:.37,bumpScale:.018}),cream=mat('#c3b295',{roughness:.6}),terracotta=mat('#9a6d58'),dark=mat('#282b29');
  function pot(x,z,s,tilt=0){
    const g=new THREE.Group();g.position.set(x,.16,z);g.scale.setScalar(s);g.rotation.z=tilt;scene.add(g);
    const profile=[[0,0],[.27,0],[.31,.08],[.38,.4],[.31,.65],[.24,.72],[.24,.81],[.29,.83],[.29,.87],[.2,.87],[.2,.8],[.2,.73],[.26,.65],[.32,.4],[.25,.1]];
    mesh(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),32),ceramic,g);
    for(const y of [.21,.5,.76]){const r=y===.5?.355:y===.21?.33:.245;const band=mesh(new THREE.TorusGeometry(r,.017,5,32),cream,g,0,y,0);band.rotation.x=Math.PI/2;}
    mesh(new THREE.CylinderGeometry(.19,.19,.015,20),dark,g,0,.72,0);
    for(const side of [-1,1])line(g,ceramic,[V(side*.27,.65,0),V(side*.49,.7,0),V(side*.49,.4,0),V(side*.34,.38,0)],.035,12);
    if(!tilt)for(let i=0;i<5;i++){const a=i*2.4;line(g,fern,[V(0,.73,0),V(Math.cos(a)*.1,1.05,Math.sin(a)*.1),V(Math.cos(a)*.26,1.12,Math.sin(a)*.26)],.013,8);leaf(g,V(0,.85,0),V(Math.cos(a)*.35,1.08,Math.sin(a)*.35),.08,fern);}
  }
  for(const [id,size,tilt] of [['pot-c',.6,0],['pot-d',.6,0]]){const p=furniturePlans.find(p=>p.id===id);pot(p.x,p.z,size,tilt);}
  function chair(x,z,angle){
    const g=new THREE.Group();scene.add(g);g.position.set(x,.2,z);g.rotation.y=angle;
    for(let i=0;i<5;i++)box(g,M.wood,0,.52,-.27+i*.12,.72,.07,.09);
    for(const s of [-1,1]){rod(g,M.iron,[s*.29,0,.22],[s*.29,.52,.22],.025);rod(g,M.iron,[s*.29,0,-.25],[s*.29,1.25,-.3],.025);line(g,M.iron,[V(s*.4,.5,.26),V(s*.4,.76,.2),V(s*.4,.76,-.28)],.025,10);}
    for(let i=0;i<3;i++)box(g,M.wood,0,.85+i*.15,-.3,.74,.09,.06);
    const curl=[];for(let i=0;i<=20;i++){const a=i/20*TAU*1.3,r=.12*(1-i/25);curl.push(V(Math.cos(a)*r,1.25+Math.sin(a)*r,-.3));}line(g,M.iron,curl,.018,20);
  }
  for(const id of ['chair-west']){const p=furniturePlans.find(p=>p.id===id);chair(p.x,p.z,p.angle);}
  // An inset patch of worn flagstones dissolves into moss at its edge.
  // The swing stands on the east terrace; the west terrace keeps its chair.
  const patioStone=garden.bounce.receive(mat('#55536b',{roughness:.91})),patioRose=garden.bounce.receive(mat('#745a62',{roughness:.89})),patioStitch=mat('#9b8058',{roughness:.84});
  for(const p of restAreas){
    const swingTerrace=p===restAreas[0];
    const pad=mesh(new THREE.CylinderGeometry(1,1,.045,48),soil,scene,p.x,.115,p.z);pad.scale.set(p.rx,1,p.rz);
    for(let x=-p.rx+.2;x<p.rx-.1;x+=.42)for(let z=-p.rz+.2;z<p.rz-.1;z+=.44){
      const edge=(x/p.rx)**2+(z/p.rz)**2;if(edge>.87||edge>.62&&random()<.3)continue;
      const oldColor=random()>.5?M.stone2:M.edge;
      const palette=swingTerrace?(Math.sin(x*8+z*10)>.41?patioRose:patioStone):oldColor;
      const flag=mesh(wobble(new THREE.CylinderGeometry(.245,.26,.05,swingTerrace?6:5),.015),palette,scene,p.x+x+rand(-.035,.035),.16,p.z+z+rand(-.035,.035));flag.scale.z=.85;flag.rotation.y=rand(0,TAU);
      if(swingTerrace&&edge>.59){
        const a=Math.atan2(z/(p.rz*p.rz),x/(p.rx*p.rx)),inlay=box(scene,patioStitch,flag.position.x,.187,flag.position.z,.084,.012,.022);
        inlay.rotation.y=-a+Math.PI/2;inlay.castShadow=false;
      }
    }
    for(let i=0;i<45;i++){
      const a=i*2.39996,x=p.x+Math.cos(a)*(p.rx+rand(-.05,.15)),z=p.z+Math.sin(a)*(p.rz+rand(-.05,.15));
      if(isPath(x,z,.3)||garden.containsPond(x,z,.3)||inBed(x,z,.3)||furniturePlans.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+.18)||garden.groundPlants.some(q=>q.free&&Math.hypot(x-q.x,z-q.z)<q.r+.22))continue;
      if(swingTerrace&&!open(x,z,.28))continue;
      ball(scene,M.moss2,x,.14,z,.19,.065,.16);
      for(let k=0;k<4;k++){const t=a+k*2.4;leaf(scene,V(x,.14,z),V(x+Math.cos(t)*.25,.35+rand(0,.2),z+Math.sin(t)*.25),.075,fern);}
    }
  }

  document.querySelector('canvas').dataset.groundPatches=String(patches);
  return {cover,terrain,margin};
}
