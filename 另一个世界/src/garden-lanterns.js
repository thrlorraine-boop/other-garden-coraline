import * as THREE from 'three';

// Bent black metal, narrow amber glass and insect-like ornaments keep these
// lamps in the same handmade set as the crooked houses, without extra lights.
export function createGardenLantern({g,style,M,glass,mat,mesh,box,ball,line,rod,V}){
  const iron=M.iron,patina=M.gold,enamel=mat('#426e7a',{side:THREE.DoubleSide});
  const l=new THREE.Group();g.add(l);
  for(const y of [.08,.17,.27]){mesh(new THREE.CylinderGeometry(.17-y*.14,.23-y*.12,.065,8),iron,g,0,y,0);}
  function scroll(parent,x,y,z,r=.16,side=1){const p=[];for(let k=0;k<=24;k++){const t=k/24,a=t*Math.PI*2.2,rr=r*(1-t*.84);p.push(V(x+Math.cos(a)*rr*side,y+Math.sin(a)*rr,z));}line(parent,patina,p,.015,24);}
  if(style==='path'){
    line(g,iron,[V(0,.18,0),V(-.045,1.15,0),V(-.07,2.4,0),V(.10,2.92,0),V(.47,3.01,0),V(.65,2.79,0),V(.53,2.55,0)],.044,36);
    for(const y of [.4,1.55,2.38]){const collar=mesh(new THREE.TorusGeometry(.065,.018,5,14),patina,g,-.03,y,0);collar.rotation.x=Math.PI/2;}
    scroll(g,.17,2.68,0,.21,-1);rod(g,iron,[.53,2.60,0],[.53,2.43,0],.02);
    l.position.set(.53,2.08,0);
    const body=mesh(new THREE.CylinderGeometry(.12,.085,.48,6),glass,l);body.castShadow=false;
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2;line(l,iron,[V(Math.cos(a)*.09,-.28,Math.sin(a)*.09),V(Math.cos(a)*.15,-.03,Math.sin(a)*.15),V(Math.cos(a)*.12,.25,Math.sin(a)*.12)],.014,9);}
    for(const y of [-.27,.25])mesh(new THREE.CylinderGeometry(.17,.15,.045,6),patina,l,0,y,0);
    mesh(new THREE.ConeGeometry(.24,.25,6),iron,l,0,.39,0).rotation.z=.07;
    mesh(new THREE.ConeGeometry(.13,.16,6),iron,l,0,-.36,0).rotation.z=Math.PI;
    ball(l,patina,0,.55,0,.035,.055,.035);ball(l,patina,0,-.47,0,.025,.04,.025);
    for(const s of [-1,1])line(l,iron,[V(s*.12,.23,0),V(s*.25,.30,0),V(s*.29,.11,0),V(s*.15,.01,0)],.013,12);
  }else if(style==='petal'){
    line(g,iron,[V(0,.2,0),V(-.04,1.15,0),V(.12,1.86,0),V(.45,2.15,0),V(.7,2.06,0),V(.66,1.89,0)],.041,28);
    scroll(g,.22,1.60,0,.18);l.position.set(.66,1.69,0);
    const leafShape=new THREE.Shape();leafShape.moveTo(0,.25);leafShape.bezierCurveTo(.10,.17,.28,-.02,.27,-.13);leafShape.quadraticCurveTo(.10,-.01,0,-.08);leafShape.quadraticCurveTo(-.1,-.01,-.27,-.13);leafShape.bezierCurveTo(-.28,-.02,-.10,.17,0,.25);
    for(let k=0;k<5;k++){const part=new THREE.Group();part.rotation.y=k/5*Math.PI*2;l.add(part);mesh(new THREE.ShapeGeometry(leafShape,12),enamel,part,0,.03,0);line(part,patina,[V(0,.28,.015),V(.13,.07,.015),V(.27,-.10,.015)],.009,10);}
    ball(l,glass,0,-.12,0,.105,.16,.105).castShadow=false;
    for(const s of [-1,1])line(g,patina,[V(.04,1.35,0),V(.04+s*.22,1.54,.015),V(.04+s*.29,1.40,.015),V(.04,1.32,0)],.013,14);
  }else{
    line(g,iron,[V(0,.2,0),V(-.07,.51,0),V(0,.74,0)],.052,12);l.position.set(0,1.05,0);
    ball(l,glass,0,0,0,.115,.235,.115).castShadow=false;
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2;line(l,iron,[V(0,-.32,0),V(Math.cos(a)*.19,-.18,Math.sin(a)*.19),V(Math.cos(a)*.18,.16,Math.sin(a)*.18),V(0,.31,0)],.016,12);}
    const roof=mesh(new THREE.ConeGeometry(.25,.22,6),M.roof2,l,0,.32,0);roof.rotation.z=.10;
    for(const side of [-1,1]){line(l,patina,[V(0,.40,0),V(side*.13,.53,0),V(side*.24,.42,0),V(side*.10,.36,0)],.013,12);}
    scroll(g,-.03,.62,0,.11);
  }
  l.name=`${style} handcrafted lantern pendant`;
  l.userData.pivotY=.38;l.userData.origPos=l.position.clone();
  return l;
}

export function createGardenGate({scene,M,mesh,box,ball,line,rod,V,islandPlan}){
  const g=new THREE.Group();g.position.set(islandPlan.gateX,0,islandPlan.gateZ);g.rotation.y=.16;g.name='Crooked cat and vine garden portal';scene.add(g);
  for(const side of [-1,1]){
    const x=side*1.15;rod(g,M.iron,[x,.15,0],[x,2.79,0],.065,.036,8);
    for(const y of [.26,1.05,2.4,2.73])ball(g,M.gold,x,y,0,.075,.035,.075);
    mesh(new THREE.ConeGeometry(.075,.26,4),M.iron,g,x,2.9,0);
    line(g,M.iron,[V(x,2.66,0),V(side*1.12,3.10,0),V(side*.66,3.60,0),V(side*.12,3.82,0),V(0,3.73,0)],.043,28);
    line(g,M.gold,[V(x,2.5,.01),V(side*.88,2.92,.01),V(side*.62,3.23,.01)],.018,18);
    for(let k=0;k<3;k++){
      const y=2.65+k*.22,x=side*(1.01-k*.21),p=[];
      for(let j=0;j<=22;j++){const t=j/22,a=t*Math.PI*2*1.2,r=.14*(1-t*.88);p.push(V(x+side*Math.cos(a)*r,y+Math.sin(a)*r,0));}line(g,M.iron,p,.019,24);
    }
  }
  // Thin cat silhouette and a curling tail above the entrance, like a carved
  // theatre prop. The opening below stays free of bars or swinging gate leaves.
  const cat=new THREE.Group();cat.position.set(-.14,3.94,0);g.add(cat);
  ball(cat,M.iron,0,0,0,.13,.19,.055);ball(cat,M.iron,.04,.21,0,.10,.085,.045);
  for(const x of [-.015,.105]){const ear=new THREE.Shape([new THREE.Vector2(x-.035,.25),new THREE.Vector2(x+.025,.25),new THREE.Vector2(x+.012,.35)]);mesh(new THREE.ExtrudeGeometry(ear,{depth:.025,bevelEnabled:false}),M.iron,cat);}
  line(cat,M.iron,[V(-.03,-.13,0),V(-.24,-.18,0),V(-.31,-.05,0),V(-.23,.01,0)],.025,18);
  for(const x of [.005,.07])ball(cat,M.gold,x,.22,.047,.012,.008,.009);
  mesh(new THREE.TorusGeometry(.10,.015,5,20),M.gold,g,.32,3.78,0);for(const side of [-1,1])rod(g,M.gold,[.28,3.78+side*.04,.01],[.36,3.78-side*.04,.01],.006);
  return g;
}
