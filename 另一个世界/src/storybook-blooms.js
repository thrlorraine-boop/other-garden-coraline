import * as THREE from 'three';

// Hand-cut silhouettes: a button daisy, a folded velvet pansy, and a spray
// of scalloped blue bells. All are lit by the scene, not self-illuminated.
export function createStorybookBlooms({mat,mesh,ball,line,leaf,V}){
  const cloth=color=>mat(color,{side:THREE.DoubleSide,roughness:.89});
  const ivory=cloth('#ece2cd'),cream=cloth('#d2ba9a'),gold=cloth('#bd8c54'),ink=cloth('#654a55'),rose=cloth('#d393ae'),wine=cloth('#885477'),lilac=cloth('#aa9bd2'),blue=cloth('#81abbd'),green=cloth('#63846b'),dark=cloth('#324d45');
  function petal(width,cup,ruffle){
    const v=[],faces=[];
    for(let j=0;j<=7;j++)for(let i=0;i<=4;i++){
      const t=j/7,s=i/2-1,span=Math.sin(t*Math.PI)**.74;
      v.push(width*span*s+.052*t*t,cup*t*t+.12*s*s*span+ruffle*t**4*Math.cos(s*8),t);
      if(j<7&&i<4){const n=j*5+i;faces.push(n,n+5,n+1,n+1,n+5,n+6);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(faces);g.computeVertexNormals();return g;
  }
  const accent={palace:[cloth('#ed9ab0'),cloth('#d86d93'),cloth('#e5c6ce'),cloth('#b2759d')],theatre:[cloth('#e1cafa'),cloth('#b29bd5'),cloth('#a98dd4'),cloth('#716cb4')],circus:[cloth('#ffcf82'),cloth('#d88b58'),cloth('#88c0ba'),cloth('#5c9c97')]};
  const spoon=petal(.24,-.17,.056),ruffled=petal(.55,.24,.13);
  const bell=new THREE.LatheGeometry([[.022,.05],[.034,.014],[.054,-.02],[.055,-.067],[.071,-.092]].map(p=>new THREE.Vector2(...p)),9);
  const band=new THREE.TorusGeometry(.052,.009,4,16);
  return function plant(g,x,z,scale,form,phase,y=.131,theme){
    const dyed=accent[theme];
    const shoot=new THREE.Group();shoot.position.set(x,y,z);shoot.scale.setScalar(scale);shoot.rotation.y=phase;g.add(shoot);
    const tip=V(.039,form===2?.49:form===0?.37:.30,0);
    line(shoot,green,[V(),V(-.019,tip.y*.54,0),tip],.009,7);
    for(let j=0;j<3;j++){
      const a=j*2.39+phase,y=.064+j*.047;
      leaf(shoot,V(0,y,0),V(Math.cos(a)*.138,y+.09,Math.sin(a)*.138),.044,j%2?green:dark);
    }
    if(form===2){
      for(let j=0;j<4;j++){
        const a=j*2.39996,y=tip.y-j*.069,end=V(.035+Math.cos(a)*.104,y+.033,Math.sin(a)*.121);
        line(shoot,green,[V(.024,y-.028,0),end.clone().add(V(0,.019,0)),end],.006,5);
        const bloom=mesh(bell,j%3===0?(dyed?.[2]??lilac):(dyed?.[3]??blue),shoot,...end.toArray());bloom.rotation.z=.23*Math.cos(a);bloom.rotation.x=.21*Math.sin(a);
        for(let k=0;k<5;k++){const theta=k/5*Math.PI*2;ball(shoot,j%3===0?(dyed?.[3]??blue):(dyed?.[2]??lilac),end.x+Math.cos(theta)*.058,end.y-.086,end.z+Math.sin(theta)*.058,.021,.018,.021);}
      }
      return;
    }
    const corolla=new THREE.Group();corolla.position.copy(tip);corolla.rotation.x=form===1?.45:.23;corolla.rotation.z=-.19;shoot.add(corolla);
    for(let j=0;j<(form===0?9:5);j++){
      const a=j/(form===0?9:5)*Math.PI*2,r=form===0?.142+(j%3)*.009:.139+(j%3)*.017;
      const p=mesh(form===0?spoon:ruffled,form===0?(j%3?ivory:(dyed?.[0]??cream)):(j<2?(dyed?.[1]??wine):(dyed?.[0]??rose)),corolla,Math.sin(a)*.023,j%2*.007,Math.cos(a)*.023);
      p.rotation.y=a;p.scale.set(r,r,r);
      if(form===1){const fleck=ball(corolla,lilac,Math.sin(a)*.068,.017,Math.cos(a)*.068,.024,.008,.043);fleck.rotation.y=a;}
    }
    ball(corolla,form===0?ink:wine,0,.016,0,.062,.027,.059);
    const rim=mesh(band,form===0?gold:rose,corolla,0,.031,0);rim.rotation.x=Math.PI/2;
    for(const a of [-1,1])for(const b of [-1,1])ball(corolla,form===0?gold:ivory,a*.020,.042,b*.015,.008,.006,.008);
  };
}
