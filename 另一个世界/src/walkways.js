import * as THREE from 'three';
import {pathCurves,pathHeight,entrancePlans,bridgePlan} from './layout.js';

// One height field and one layout align brick lanes, doorstep aprons and bridge
// approaches. All surface details remain static and can be material batched.
export function createWalkways({scene,M,mat,mesh,box,ball,line,rod,wobble,rand,V}){
  const root=new THREE.Group();root.name='Aligned storybook stone paths';scene.add(root);
  const mortar=mat('#474652'),border=mat('#8d7b7c'),inlay=mat('#a99b88'),placed=[],landings=[];
  const landingAt=p=>entrancePlans.some(e=>{
    const s=e.scale||1,dx=(p.x-e.x)/s,dz=(p.z-e.z)/s,c=Math.cos(e.rotation),sn=Math.sin(e.rotation);
    const x=c*dx-sn*dz,z=sn*dx+c*dz;
    return Math.abs(x)<e.stairWidth*.58&&z>e.foot-.03&&z<e.foot+.8;
  });
  const curbSamples=pathCurves.map(curve=>curve.getSpacedPoints(70));
  for(const [route,curve] of pathCurves.entries()){
    const rows=Math.ceil(curve.getLength()/.295),pos=[],idx=[];
    for(let row=0;row<=rows;row++){
      const t=row/rows,p=curve.getPointAt(t),dir=curve.getTangentAt(t),side=V(-dir.z,0,dir.x),y=pathHeight(p),angle=Math.atan2(dir.x,dir.z);
      for(const s of [-1,1]){const q=p.clone().addScaledVector(side,s*.75);pos.push(q.x,y-.046,q.z);}
      if(row<rows){const n=row*2;idx.push(n,n+2,n+1,n+1,n+2,n+3);}
      for(let col=-2;col<=2;col++){
        const u=THREE.MathUtils.clamp(t+(Math.abs(col)%2?.5/rows:0),0,1),center=curve.getPointAt(u),tangent=curve.getTangentAt(u),normal=V(-tangent.z,0,tangent.x),q=center.clone().addScaledVector(normal,col*.281);
        const bridgeTread=Math.abs(q.z-bridgePlan.z)<.79&&Math.abs(q.x)<5.85&&Math.abs(q.x)>5.1;
        if(bridgeTread||landingAt(q)||placed.some(v=>v.distanceToSquared(q)<.039))continue;placed.push(q);
        const tile=mesh(wobble(new THREE.BoxGeometry(.257,.085,.268),.007),[M.stone,M.stone2,M.stone3][(row+col+6)%3],root,q.x,pathHeight(q),q.z);tile.rotation.y=Math.atan2(tangent.x,tangent.z)+rand(-.014,.014);
      }
      if(row%2===0)for(const s of [-1,1]){
        const q=p.clone().addScaledVector(side,s*.79);
        if(landingAt(q)||curbSamples.some((points,i)=>i!==route&&points.some(v=>v.distanceToSquared(q)<.86**2)))continue;
        const curb=box(root,border,q.x,pathHeight(q)+.004,q.z,.12,.11,.50);curb.rotation.y=angle;
      }
    }
    const ribbon=new THREE.BufferGeometry();ribbon.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ribbon.setIndex(idx);ribbon.computeVertexNormals();mesh(ribbon,mortar,root).material.side=THREE.DoubleSide;
  }
  for(const e of entrancePlans){
    const g=new THREE.Group(),s=e.scale||1,p=e.world(0,e.landing,0);g.position.set(p.x,pathHeight(p),p.z);g.rotation.y=e.rotation;root.add(g);g.name=`${e.kind} threshold stone apron`;
    const w=(e.stairWidth+.25)*s,d=.80*s;
    box(g,mortar,0,-.03,0,w,.13,d);
    for(let row=0;row<3;row++)for(let col=0;col<7;col++)box(g,(row+col)%3===0?M.stone3:M.stone,(-.5+(col+.5)/7)*w,.005,(-.5+(row+.5)/3)*d,w/7-.018,.075,d/3-.016);
    for(const side of [-1,1])box(g,border,side*(w/2+.025),.015,0,.10,.10,d+.12);
    box(g,inlay,0,.011,d/2+.025,w+.15,.10,.10);
    // A small understated copper diamond marks each arrival point.
    const mark=box(g,inlay,0,.049,0,.14,.012,.14);mark.rotation.y=Math.PI/4;
    landings.push({kind:e.kind,center:[p.x,pathHeight(p)+.043,p.z],foot:e.world(0,e.foot).toArray()});
  }
  return {root,placed,landings,snapshot:()=>({stones:placed.length,landings})};
}
