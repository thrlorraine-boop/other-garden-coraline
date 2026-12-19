import * as THREE from 'three';
import {bridgePlan,bridgeHeight,pathHeight} from './layout.js';
import {decorateBridge} from './bridge-garden.js';

// Repeated hand-forged motifs, kept thin enough to preserve the garden view.
export function createFence({scene,M,mat,mesh,ball,line,rod,V,islandPlan}){
  const root=new THREE.Group();root.name='Forged moon garden fence';scene.add(root);
  const iron=mat('#272c36',{metalness:.35,roughness:.78}),patina=mat('#555f5c',{metalness:.22,roughness:.85});
  const count=72,start=Math.asin((islandPlan.gateX+1.15)/islandPlan.fenceX),end=Math.PI*2+Math.asin((islandPlan.gateX-1.15)/islandPlan.fenceX),point=(a,y)=>V(Math.sin(a)*islandPlan.fenceX,y,Math.cos(a)*islandPlan.fenceZ);
  for(let i=0;i<count;i++){
    const a=start+i/count*(end-start),b=start+(i+1)/count*(end-start),mid=(a+b)/2,p=point(a,.12),q=point(b,.12);
    if(i%3===0){rod(root,iron,p.toArray(),point(a,1.08).toArray(),.05,.035,8);const cap=mesh(new THREE.ConeGeometry(.085,.22,4),patina,root,p.x,1.18,p.z);cap.rotation.y=a+Math.PI/4;for(const y of [.23,.88])ball(root,patina,p.x,y,p.z,.06,.035,.06);}
    for(const y of [.3,.76])line(root,iron,[point(a,y),point(mid,y+.015),point(b,y)],.024,8);
    for(const t of [.27,.73]){const theta=a+(b-a)*t,foot=point(theta,.3),top=point(theta,.98);line(root,iron,[foot,point(theta-.003,.6),top],.018,9);const finial=mesh(new THREE.ConeGeometry(.045,.14,4),patina,root,top.x,1.03,top.z);finial.rotation.y=theta;}
    // Paired curlicues suggest moth wings rather than uniform toy pickets.
    const c=point(mid,.57),tangent=V(Math.cos(mid),0,-Math.sin(mid));
    for(const s of [-1,1]){const pts=[];for(let k=0;k<=19;k++){const t=k/19,angle=t*Math.PI*2*1.12,r=.17*(1-t*.8);pts.push(c.clone().addScaledVector(tangent,s*(.1+Math.cos(angle)*r)).add(V(0,Math.sin(angle)*r,0)));}line(root,iron,pts,.015,20);}
  }
  for(const [a,x] of [[start,islandPlan.gateX+1.15],[end,islandPlan.gateX-1.15]])for(const y of [.3,.76])line(root,iron,[point(a,y),V(x,y,islandPlan.gateZ)],.024,5);
  return root;
}

export function createBridge({scene,M,mat,mesh,box,ball,line,rod,leaf,wobble,rand,V}){
  const bridge=new THREE.Group();bridge.position.z=2.5;bridge.name='Moon vine footbridge';scene.add(bridge);
  const wood=mat('#71616a'),woodLight=mat('#857279'),woodDark=mat('#51464e'),iron=mat('#45474d',{metalness:.28,roughness:.8}),patina=mat('#798074',{metalness:.18,roughness:.85}),nail=mat('#37383e',{metalness:.45});
  const deck=bridgeHeight;
  for(let i=0;i<43;i++){
    const x=-5.15+i*10.3/42,y=deck(x),plank=mesh(wobble(new THREE.BoxGeometry(.238,.15,1.58,1,1,4),.012),i%5===0?woodDark:i%3===0?woodLight:wood,bridge,x,y,0);plank.rotation.z=Math.atan(-3.1*x/5.15**2);
    for(const s of [-1,1])ball(bridge,nail,x,y+.085,s*.59,.023,.012,.023);
    if(i%3===0)for(const z of [-.28,.22])line(bridge,woodDark,[V(x-.07,y+.081,z-.2),V(x+.02,y+.083,z+.05),V(x-.035,y+.081,z+.3)],.007,5);
  }
  for(const side of [-1,1]){
    // Three broad shallow treads meet the level stone approach squarely.
    for(let i=0;i<3;i++){
      const x=side*(5.24+i*.19),surface=THREE.MathUtils.lerp(.55,pathHeight({x:side*bridgePlan.landing,z:bridgePlan.z})+.043,(i+1)/3);
      box(bridge,wood,x,surface-.065,0,.205,.13,bridgePlan.width);
      for(const z of [-.60,.60])ball(bridge,nail,x,surface+.007,z,.019,.009,.019);
      box(bridge,woodLight,x+side*.08,surface-.012,0,.035,.025,bridgePlan.width-.06);
    }
    const beam=[],handrail=[],lower=[];
    for(let k=0;k<=60;k++){const x=-5.25+k*10.5/60;beam.push(V(x,deck(x)-.13,side*.82));handrail.push(V(x,deck(x)+.94,side*.84));lower.push(V(x,deck(x)+.12,side*.84));}
    line(bridge,woodDark,beam,.13,60);line(bridge,iron,handrail,.044,60);line(bridge,iron,lower,.028,60);
    for(let i=0;i<13;i++){
      const x=-5.1+i*10.2/12,y=deck(x),z=side*.84;rod(bridge,iron,[x,y,z],[x,y+1,z],.028,.021,8);ball(bridge,patina,x,y+.99,z,.045,.055,.045);
      if(i===12)continue;
      const end=x+.85,mid=x+.425;
      for(const s of [-1,1]){const pts=[];for(let k=0;k<=22;k++){const t=k/22,a=t*Math.PI*2*1.15,r=.27*(1-t*.8);const xx=mid+s*(.11+Math.cos(a)*r);pts.push(V(xx,deck(xx)+.48+Math.sin(a)*r,z));}line(bridge,iron,pts,.019,24);}
      // A pointed leaf in each panel ties the bridge to the living garden.
      leaf(bridge,V(mid,deck(mid)+.25,z),V(mid+.13,deck(mid)+.66,z),.07,patina);
      if(i%3===0){const crescent=mesh(new THREE.TorusGeometry(.115,.016,5,20,Math.PI*1.5),patina,bridge,mid,deck(mid)+.73,z);crescent.rotation.z=.35;}
    }
    for(const x of [-5.18,5.18]){
      rod(bridge,iron,[x,.38,side*.84],[x,1.66,side*.84],.06,.039,8);
      const curl=[];for(let k=0;k<=26;k++){const a=k/26*Math.PI*2*1.25,r=.2*(1-k/31);curl.push(V(x+Math.cos(a)*r,1.75+Math.sin(a)*r,side*.84));}line(bridge,patina,curl,.026,28);
      for(const y of [.5,1.35])ball(bridge,patina,x,y,side*.84,.08,.035,.08);
    }
  }
  const decoration=decorateBridge({bridge,M,mat,mesh,box,ball,line,rod,leaf,V});
  bridge.setLightLevel=decoration.setLightLevel;
  bridge.userData.decorations={planters:decoration.userData.planters.length,lanterns:decoration.userData.fixtures.length,clearWalkway:decoration.userData.clearWalkway};
  return bridge;
}
