import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {islandPlan} from './layout.js';

// Two staggered rings follow the full lip instead of thinning random sectors.
// A third row of smaller blossoms stitches the gaps between the two rows.
export function planVioletMargin(){
  let seed=43811;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const spots=[];
  for(const [row,count,blend,size] of [[0,225,.30,.82],[1,230,.69,.88],[2,223,.5,.86]])for(let i=0;i<count;i++){
    const a=(i+(row%2)*.5+(random()-.5)*.28)*Math.PI*2/count,t=blend+(random()-.5)*.035;
    const x=Math.cos(a)*THREE.MathUtils.lerp(islandPlan.fenceX,islandPlan.radius,t),z=Math.sin(a)*THREE.MathUtils.lerp(islandPlan.fenceZ,islandPlan.radius*islandPlan.depthScale,t);
    if(z>10&&Math.abs(x-islandPlan.gateX)<1.65)continue;
    spots.push({x,z,size,h:.19+.185*row,angle:a});
  }
  return spots;
}

// Slender spoon petals in two loose whorls, inspired by the reference flowers.
// Build shared, merged geometry so the perimeter does not add hundreds of draws.
export function createMarginFlowers({root,placements,mat,mesh}){
  let seed=49127;const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  const petalMaterial=mat('#9571c5',{vertexColors:true,side:THREE.DoubleSide}),leafMaterial=mat('#394f55',{side:THREE.DoubleSide});
  const heartMaterial=mat('#443b68'),pollenMaterial=mat('#bcabd1');
  const petals=[],stalks=[],hearts=[],pollen=[],flowers=[];
  function spoon(rows){
    const geometry=new THREE.BufferGeometry(),positions=[],colors=[],indices=[];
    for(let row=0;row<=rows;row++){
      const t=row/rows,w=Math.pow(Math.sin(t*Math.PI),.55)*.22;
      for(let s=-1;s<=1;s++){positions.push(s*w,.065*Math.sin(t*Math.PI)-.12*t*t+.035*Math.abs(s),t);colors.push(.65+t*.35,.56+t*.35,.84+t*.16);}
      if(row<rows){const n=row*3;indices.push(n,n+3,n+1,n+1,n+3,n+4,n+1,n+4,n+2,n+2,n+4,n+5);}
    }
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    return geometry;
  }
  const petal=spoon(8),simplePetal=spoon(3),simplePetals=[];
  const cylinder=new THREE.CylinderGeometry(1,1,1,5),heart=new THREE.SphereGeometry(1,10,6),bead=new THREE.IcosahedronGeometry(1,0),dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  function add(geo,bucket,pos,scale,rotation=null,parent=null){dummy.position.copy(pos);dummy.scale.copy(scale);dummy.rotation.set(rotation?.x||0,rotation?.y||0,rotation?.z||0);dummy.updateMatrix();const matrix=parent?parent.clone().multiply(dummy.matrix):dummy.matrix;bucket.push(geo.clone().applyMatrix4(matrix));}
  function stem(a,b,r){const direction=b.clone().sub(a);dummy.position.copy(a).add(b).multiplyScalar(.5);dummy.scale.set(r,direction.length(),r*.85);dummy.quaternion.setFromUnitVectors(up,direction.normalize());dummy.updateMatrix();stalks.push(cylinder.clone().applyMatrix4(dummy.matrix));}
  for(const [i,p] of placements.entries()){
    const count=p.size?1:i%3===0?3:2;
    for(let j=0;j<count;j++){
      const a=i*2.399963+j*2.1,x=p.x+Math.cos(a)*.045,z=p.z+Math.sin(a)*.045,h=p.h!=null?p.h+random()*.16:.35+random()*.34;
      const base=new THREE.Vector3(p.size?p.x:x,.13,p.size?p.z:z),lean=p.size?.036:.045,dir=p.size?-p.angle:a,top=base.clone().add(new THREE.Vector3(Math.sin(dir)*lean,h,Math.cos(dir)*lean));
      const flowerRadius=(.155+random()*.035)*(p.size??1);
      const clearance=flowerRadius+.035;
      if(top.z>10&&Math.abs(top.x-islandPlan.gateX)<1.65+clearance)continue;
      if((top.x/(islandPlan.radius-clearance))**2+(top.z/(islandPlan.radius*islandPlan.depthScale-clearance))**2>1||(top.x/(islandPlan.fenceX+clearance))**2+(top.z/(islandPlan.fenceZ+clearance))**2<1)continue;
      stem(base,top,.009);
      for(let k=0;k<3;k++){
        const q=base.clone().lerp(top,.22+k*.19),theta=a+k*2.4;
        add(petal,stalks,q,new THREE.Vector3(.075,.4,.13),new THREE.Euler(-.5,theta,.2));
      }
      const head=new THREE.Object3D();head.position.copy(top);head.rotation.set(Math.sin(a)*.24,a,Math.cos(a)*.22);head.updateMatrix();
      for(let ring=0;ring<2;ring++)for(let k=0;k<(ring?9:13);k++){
        const theta=k/(ring?9:13)*Math.PI*2+ring*.22,length=flowerRadius*(ring?.76:1);
        const position=new THREE.Vector3(Math.sin(theta)*.025,ring*.014,Math.cos(theta)*.025),scale=new THREE.Vector3(length*.76,1,length),rotation=new THREE.Euler(ring?-.08:.02,theta,0);
        add(petal,petals,position,scale,rotation,head.matrix);
        if(ring===0)add(simplePetal,simplePetals,position,scale,rotation,head.matrix);
      }
      add(heart,hearts,new THREE.Vector3(0,.022,0),new THREE.Vector3(.047,.027,.047),null,head.matrix);
      for(let k=0;k<8;k++){const theta=k*2.4,r=Math.sqrt((k+.5)/8)*.035;add(bead,pollen,new THREE.Vector3(Math.sin(theta)*r,.045,Math.cos(theta)*r),new THREE.Vector3(.006,.007,.006),null,head.matrix);}
      flowers.push({x:top.x,z:top.z,y:top.y,r:flowerRadius+.035});
    }
  }
  for(const [bucket,material,name,quality] of [[petals,petalMaterial,'Violet spoon petals','full'],[simplePetals,petalMaterial,'Violet spoon petals (Soft)','soft'],[stalks,leafMaterial,'Fine stems and alternating leaves'],[hearts,heartMaterial,'Plum flower centers'],[pollen,pollenMaterial,'Pale pollen beads','full']]){
    if(!bucket.length)continue;
    for(const g of bucket){g.deleteAttribute('uv');if(material!==petalMaterial)g.deleteAttribute('color');}
    const geometry=mergeGeometries(bucket,false);
    const o=mesh(geometry,material,root);o.name=name;o.castShadow=false;o.userData.quality=quality;
    for(const g of bucket)g.dispose();
  }
  return {flowers,snapshot:()=>({flowers:flowers.length,color:'violet',issues:flowers.filter(p=>(p.x/(islandPlan.radius-p.r))**2+(p.z/(islandPlan.radius*islandPlan.depthScale-p.r))**2>1||(p.x/(islandPlan.fenceX+p.r))**2+(p.z/(islandPlan.fenceZ+p.r))**2<1).length})};
}
