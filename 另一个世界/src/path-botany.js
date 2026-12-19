import * as THREE from 'three';
import {pathCurves,pathDistance,pathHeight,inBed,inHouse,fitsGardenPocket,lampPlans,topiaryPlans,scarletTreePlan,furniturePlans} from './layout.js';

// A cupped, slightly folded petal also makes the creeping oval foliage.
function petalGeometry(){
  const p=[],idx=[];
  for(let row=0;row<=10;row++){
    const t=row/10,w=Math.pow(Math.sin(t*Math.PI),.72)*.32;
    for(const col of [-1,0,1])p.push(w*col,Math.sin(t*Math.PI)*(.055+Math.abs(col)*.09)+t*t*.06,t);
    if(row<10){const n=row*3;idx.push(n,n+1,n+3,n+1,n+4,n+3,n+1,n+2,n+4,n+2,n+5,n+4);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
}
export function createPathBotany({scene,M,mat,mesh,ball,line,rod,rand,random,V,garden}){
  const root=new THREE.Group();root.name='Cream petals and low path planting';scene.add(root);
  const pale=mat('#eee3bd',{side:THREE.DoubleSide,roughness:.92}),butter=mat('#d7ba70',{side:THREE.DoubleSide}),blush=mat('#d4ae99',{side:THREE.DoubleSide});
  const mossLeaf=mat('#708064',{side:THREE.DoubleSide}),stalk=mat('#8d7749'),petal=petalGeometry();
  const amber=mat('#be8e42',{side:THREE.DoubleSide}),velvet=mat('#65454c',{side:THREE.DoubleSide}),blue=mat('#527f90',{side:THREE.DoubleSide}),center=mat('#c6a966');
  const petals=[],clumps=[];
  const reserved=[...garden.bedEdging,...garden.groundPlants,
    ...furniturePlans,...topiaryPlans,scarletTreePlan,...lampPlans.map(p=>({...p,r:.29}))];
  const scatter=(x,z,y,a,size,material,tilt=0)=>{const o=mesh(petal,material,root,x,y,z);o.scale.set(size*.9,size*.6,size);o.rotation.y=a;o.rotation.z=tilt;o.castShadow=false;return o;};
  // Small drifts gather against the curbs; most paving remains exposed.
  function scatterPetals(){for(const [route,curve] of pathCurves.entries()){
    const count=Math.round(curve.getLength()*15);
    for(let i=0;i<count;i++){
      const t=random()*.97+.015,p=curve.getPointAt(t),dir=curve.getTangentAt(t),side=V(-dir.z,0,dir.x);
      const drift=.46+.34*Math.sin(t*27+route*2);if(random()>drift)continue;
      const offset=(random()<.5?-1:1)*rand(.22,.61);p.addScaledVector(side,offset);
      if(inHouse(p.x,p.z,.04)||garden.containsPond(p.x,p.z,.20))continue;
      const size=rand(.13,.235),y=pathHeight(p)+.054;
      scatter(p.x,p.z,y,rand(0,Math.PI*2),size,i%7===0?blush:i%3===0?butter:pale,rand(-.09,.09));petals.push({x:p.x,z:p.z,y,size});
    }
  }}
  // Site the original flowering drifts first, then reserve adjacent pockets
  // for low companion shrubs. Sample several offsets before skipping a bend.
  for(const [route,curve] of pathCurves.entries()){
    const count=Math.ceil(curve.getLength()/.46);
    for(let i=0;i<count;i++)for(const side of [-1,1]){
      const t=(i+.5)/count,center=curve.getPointAt(t),dir=curve.getTangentAt(t),normal=V(-dir.z,0,dir.x);
      const size=.66+.10*Math.sin(i*3.18+side+route),radius=.46*size;
      const p=[.89+radius,1.22+radius,1.54+radius].map((offset,j)=>center.clone().addScaledVector(normal,side*(offset+.053*Math.sin(i*3+j))))
        .find(p=>pathDistance(p.x,p.z)>.85+radius&&fitsGardenPocket(p.x,p.z,radius)&&!inBed(p.x,p.z,radius+.04)&&
          !reserved.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<q.r+radius+.025)&&!clumps.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<q.r+radius+.115));
      if(!p)continue;
      const start=root.children.length,index=clumps.length;clumps.push({x:p.x,z:p.z,r:radius,type:index%3===0?'blue-pin':'velvet-cup'});
      // Branching yellow stems support pairs of cream, butter and blush leaves.
      for(let k=0;k<5;k++){
        const a=k*2.39996+route,end=V(p.x+Math.cos(a)*.28,.17+.08+.10*(.5+.5*Math.sin(k*6.16+i)),p.z+Math.sin(a)*.28);
        line(root,stalk,[V(p.x,.14,p.z),V(p.x+Math.cos(a)*.12,.16,p.z+Math.sin(a)*.12),end],.009,7);
        for(let j=1;j<=3;j++)for(const s of [-1,1]){
          const u=j/3,x=THREE.MathUtils.lerp(p.x,end.x,u),z=THREE.MathUtils.lerp(p.z,end.z,u),y=THREE.MathUtils.lerp(.16,end.y,u),m=(j+k)%6===0?blush:(j+k)%3===0?butter:pale;
          const l=scatter(x,z,y,a+s*1.05,.11+.07*(.5+.5*Math.sin(k*3+j*2+i)),m);l.rotation.x=s*.3;
        }
      }
      if(index%3===0){
        // Blue pin flowers radiate from a small fan of ochre stems.
        for(let k=0;k<7;k++){
          const a=k*2.4,end=V(p.x+Math.cos(a)*.29,.46+.02+.19*(.5+.5*Math.cos(k*2.71+i)),p.z+Math.sin(a)*.25);rod(root,stalk,[p.x,.16,p.z],end.toArray(),.009,.004,4);
          for(let j=0;j<4;j++){const l=scatter(end.x,end.z,end.y,j/4*Math.PI*2,.10,blue);l.scale.y=.12;}
          ball(root,center,end.x,end.y+.018,end.z,.02);
        }
      }else{
        // Low velvet cups, with a thin ochre rim and a cluster of stamens.
        for(let f=0;f<2;f++){
          const x=p.x+(f-.5)*.23,z=p.z+.13,h=.3+f*.08;
          rod(root,mossLeaf,[x,.14,z],[x,h,z],.012,.007,4);
          for(let j=0;j<6;j++){
            const a=j/6*Math.PI*2,l=scatter(x,z,h,a,.18,amber);l.scale.y=.30;
            const inner=scatter(x,z,h+.009,a,.156,velvet);inner.scale.y=.27;
          }
          for(let k=0;k<5;k++){const a=k*2.4;rod(root,center,[x,h,z],[x+Math.cos(a)*.035,h+.12,z+Math.sin(a)*.035],.004,.003,4);ball(root,center,x+Math.cos(a)*.035,h+.12,z+Math.sin(a)*.035,.012);}
        }
      }
      // Keep the full geometry inside the same envelope used for placement.
      const group=new THREE.Group();group.position.set(p.x*(1-size),.12*(1-size),p.z*(1-size));group.scale.setScalar(size);
      group.add(...root.children.slice(start));root.add(group);
    }
  }

  return {root,petals,clumps,scatterPetals,snapshot:()=>({petals:petals.length,clumps:clumps.length,issues:petals.filter(p=>Math.abs(p.y-pathHeight(p)-.054)>1e-6||pathDistance(p.x,p.z)>.73).length+clumps.filter(p=>pathDistance(p.x,p.z)<.85+p.r||!fitsGardenPocket(p.x,p.z,p.r)).length})};
}
