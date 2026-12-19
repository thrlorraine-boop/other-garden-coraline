import * as THREE from 'three';

const TAU=Math.PI*2;
const SEAT=1.36,SPILL=.535;
const colors={west:['#b65526','#f5a147'],east:['#bb632d','#ffb257']};
const profiles=[{lobes:11,phase:.37,width:1.01,top:.48,base:.46},{lobes:9,phase:1.21,width:.95,top:.48,base:.39}];

// Draw the faces on the skin's angular/vertical plane and triangulate around
// the outlines. A second surface between the matching edges is the cut flesh.
function facePaths(east){
  const shape=(x,y,draw)=>{const p=new THREE.Path();p.moveTo(x,y);draw(p);p.closePath();const pts=p.getPoints(8);pts.pop();return pts.flatMap((a,i)=>{
    const b=pts[(i+1)%pts.length],n=Math.max(1,Math.ceil(a.distanceTo(b)/.028));
    return Array.from({length:n},(_,j)=>a.clone().lerp(b,j/n));
  });};
  const eyes=[-1,1].map(s=>shape(s*.145,east?.675:.652,p=>{
    p.bezierCurveTo(s*.22,.702,s*.38,east?.814:.781,s*(east?.444:.427),east?.791:.789);
    p.bezierCurveTo(s*.501,.752,s*.491,.657,s*.400,.632);
    p.bezierCurveTo(s*.324,.597,s*.217,.606,s*.145,east?.675:.652);
  }));
  const nose=shape(-.073,.508,p=>{p.quadraticCurveTo(-.011,.595,.019,.556);p.quadraticCurveTo(.071,.505,.073,.482);p.quadraticCurveTo(0,.473,-.073,.508);});
  const mouth=shape(-.59,east?.427:.397,p=>{
    p.quadraticCurveTo(-.46,.352,-.34,.329);p.lineTo(-.317,.284);p.lineTo(-.235,.269);p.lineTo(-.219,.309);
    p.quadraticCurveTo(-.178,.290,-.127,.285);p.lineTo(-.110,.253);p.lineTo(-.017,.242);p.lineTo(.004,.280);
    p.quadraticCurveTo(.13,.278,.223,.308);p.lineTo(.244,.273);p.lineTo(.320,.295);p.lineTo(.334,.341);
    p.quadraticCurveTo(.48,.367,.59,east?.464:.419);
    p.bezierCurveTo(.536,.309,.435,.226,.316,.192);p.lineTo(.292,.220);p.lineTo(.214,.193);p.lineTo(.198,.161);
    p.quadraticCurveTo(.059,.126,-.072,.140);p.lineTo(-.090,.170);p.lineTo(-.169,.187);p.lineTo(-.196,.158);
    p.bezierCurveTo(-.378,.192,-.527,.279,-.59,east?.427:.397);
  });
  return [...eyes,nose,mouth];
}

export function createPumpkin({scene,id,x,z,size,rotation,mat,mesh,ball,line,taper,leaf,V}){
  const east=id==='east',profile=profiles[Number(east)],[peelColor,fleshColor]=colors[id];
  const grainData=new Uint8Array(64*64*4);
  for(let i=0;i<64*64;i++){
    const u=i%64,v=Math.floor(i/64),a=TAU*u/64,b=TAU*v/64;
    const g=128+27*Math.sin(a*4+b*9)+19*Math.cos(a*7-b*11)+12*Math.cos(a*27+b*23);
    grainData.set([g,g,g,255],i*4);
  }
  const grain=new THREE.DataTexture(grainData,64,64);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.set(11,4);grain.minFilter=grain.magFilter=THREE.LinearFilter;grain.needsUpdate=true;
  const peel=mat(peelColor,{vertexColors:true,roughness:.73,bumpMap:grain,bumpScale:.024});
  const flesh=mat(fleshColor,{roughness:.94,side:THREE.DoubleSide,bumpMap:grain,bumpScale:.014,emissive:'#ee8134'});
  const cavity=mat('#8e481c',{side:THREE.BackSide,roughness:1,vertexColors:true,emissive:'#ef661b'});
  const wax=mat('#c39258',{roughness:.88,emissive:'#ffb357'}),flame=mat('#fbd28f',{emissive:'#ffa83c',roughness:.55});
  const vine=mat('#50624c',{roughness:.95}),stem=mat('#665045',{roughness:.93,bumpMap:grain,bumpScale:.036});
  const stemRib=mat('#8a7453'),brass=mat('#987248',{roughness:.62,metalness:.32});

  const root=new THREE.Group();root.name=`Carved ${id} pumpkin`;root.position.set(x,.37,z);root.rotation.y=rotation;root.scale.setScalar(size);scene.add(root);
  const lid=new THREE.Group();lid.name=`Fitted ${id} pumpkin lid`;lid.position.set(x,.37+SEAT*size,z);lid.rotation.y=rotation;lid.scale.setScalar(size);scene.add(lid);
  const rib=a=>Math.pow(.5+.5*Math.cos(a*profile.lobes+profile.phase+.12*Math.sin(a*3)),1.1);
  const sample=(a,t,inside=false)=>{
    const theta=THREE.MathUtils.lerp(Math.asin(profile.base),Math.PI-Math.asin(profile.top),t),mid=Math.sin(Math.PI*t);
    const bulge=Math.sin(theta)*profile.width*(1+.135*mid*(rib(a)-.48))+.025*mid*Math.sin(a*3+t*3);
    const r=bulge-(inside?.085:0);
    return V(Math.sin(a)*r+.034*mid*t,SEAT*t,Math.cos(a)*r*(east?.91:1));
  };
  function surface(vertices,indices,point,skin=false){
    const pos=[],uv=[],color=[];
    for(const {x:a,y:t} of vertices){
      pos.push(...point(a,t).toArray());uv.push(.5+a/TAU,t);
      const mottling=.82+.16*rib(a)+.11*Math.sin(a*2+t*6)+.049*Math.cos(a*19-t*11);
      if(skin)color.push(mottling,mottling*(.83+.14*t),mottling*(.76+.20*t));
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    if(skin)g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(indices);g.computeVertexNormals();return g;
  }
  function panel(a,b,holes=[],vertical=30){
    const polygon=[];
    for(let j=0;j<vertical;j++)polygon.push(new THREE.Vector2(a,j/vertical));
    for(let j=0;j<36;j++)polygon.push(new THREE.Vector2(a+(b-a)*j/36,1));
    for(let j=0;j<vertical;j++)polygon.push(new THREE.Vector2(b,1-j/vertical));
    for(let j=0;j<36;j++)polygon.push(new THREE.Vector2(b-(b-a)*j/36,0));
    const faces=THREE.ShapeUtils.triangulateShape(polygon,holes),points=polygon.concat(...holes),indices=[],midpoints=new Map();
    function midpoint(i,j){
      const key=i<j?`${i}:${j}`:`${j}:${i}`;
      if(!midpoints.has(key)){midpoints.set(key,points.length);points.push(points[i].clone().lerp(points[j],.5));}return midpoints.get(key);
    }
    function add(i,j,k){
      const p=points[i],q=points[j],r=points[k];
      const edges=[[i,j,p.distanceToSquared(q)],[j,k,q.distanceToSquared(r)],[k,i,r.distanceToSquared(p)]];
      const [u,v,length]=edges.reduce((m,e)=>e[2]>m[2]?e:m);
      if(length<.035**2){indices.push(i,j,k);return;}
      const w=u===i?k:u===j?i:j,m=midpoint(u,v);add(u,m,w);add(m,v,w);
    }
    for(const f of faces)add(...f);
    return surface(points,indices,sample,true);
  }
  const face=facePaths(east),front=mesh(panel(-.68,.68,face),peel,root);front.name='Clean carved face openings';
  function grid(a,b,cols,rows,point,skin){
    const vertices=[],idx=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      vertices.push(new THREE.Vector2(THREE.MathUtils.lerp(a,b,i/cols),j/rows));
      if(i<cols&&j<rows){const q=j*(cols+1)+i;idx.push(q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1);}
    }
    return surface(vertices,idx,point,skin);
  }
  const shell=mesh(grid(.68,TAU-.68,136,60,sample,true),peel,root);shell.name='Hand ribbed pumpkin shell';
  const inner=mesh(grid(-Math.PI,Math.PI,76,24,(a,t)=>sample(a,.03+t*.93,true),true),cavity,root);inner.name='Warm hollow cavity';inner.castShadow=false;
  // Use continuous analytic normals on the front/rear peel join.
  for(const g of [front.geometry,shell.geometry]){
    const n=g.attributes.normal,uv=g.attributes.uv;
    for(let i=0;i<n.count;i++){
      const a=(uv.getX(i)-.5)*TAU,t=uv.getY(i),du=sample(a+.001,t).sub(sample(a-.001,t)),dv=sample(a,t+.001).sub(sample(a,t-.001)),v=du.cross(dv).normalize();
      n.setXYZ(i,...v.toArray());
    }
  }
  function cutWall(path){
    const pos=[],uv=[],idx=[];
    path.forEach(({x:a,y:t},i)=>{
      const outer=sample(a,t),middle=outer.clone().lerp(sample(a,t,true),.19),inner=sample(a*.986,.50+(t-.50)*.968,true);
      for(const [j,p] of [outer,middle,inner].entries()){pos.push(...p.toArray());uv.push(i/path.length,j*.5);}
      for(let j=0;j<2;j++){const n=i*3+j,m=((i+1)%path.length)*3+j;idx.push(n,m,n+1,n+1,m,m+1);}
    });
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  for(const contour of face)mesh(cutWall(contour),flesh,root).name='Beveled pumpkin flesh';
  // A fluted seating edge, with a small central brass jet visible when raised.
  const rim=mesh(grid(0,TAU,96,2,(a,t)=>sample(a,1).add(V(-Math.sin(a)*t*.074,-t*.025,-Math.cos(a)*t*.074))),flesh,root);rim.name='Cut lid cradle';
  const plinth=mesh(new THREE.CylinderGeometry(.56,.64,.12,24),brass,root,0,-.032,0);plinth.name='Submerged brass support';
  mesh(new THREE.CylinderGeometry(.365,.33,.06,48),cavity,root,0,SEAT-.065,0);
  const nozzle=mesh(new THREE.TorusGeometry(.091,.021,8,24),brass,root,0,SEAT-.031,0);nozzle.rotation.x=-Math.PI/2;
  const cup=mesh(new THREE.CylinderGeometry(.145,.113,.084,20),brass,root,east?.105:-.10,.225,.12);cup.name='Pumpkin candle cup';
  const candle=mesh(new THREE.CylinderGeometry(.080,.086,.19,18),wax,root,cup.position.x,.348,.12);candle.rotation.z=east?-.075:.056;
  const fire=ball(root,flame,cup.position.x+.012,.493,.13,.038,.086,.035);fire.rotation.z=east?.19:-.26;fire.castShadow=false;

  const dome=grid(0,TAU,78,16,(a,t)=>{
    const edge=sample(a,1),r=(1-t)**.53*(1+.18*Math.sin(t*Math.PI));
    return V(edge.x*r,(east?.252:.226)*Math.sin(t*Math.PI*.5)+.046*Math.sin(t*Math.PI)*rib(a),edge.z*r);
  },true);
  // Ring rows run inwards as y rises, so the shell and cap share winding.
  mesh(dome,peel,lid).name='Sculpted ribbed pumpkin lid';
  const bottom=mesh(grid(TAU,0,78,4,(a,t)=>sample(a,1).multiplyScalar(1-t).setY(0)),flesh,lid);bottom.name='Carved underside of lid';
  const stemCurve=new THREE.CatmullRomCurve3(east?[V(0,.19,0),V(-.10,.33,.01),V(-.22,.50,-.04),V(-.19,.62,-.07)]:[V(0,.18,0),V(.062,.34,0),V(.21,.56,.016),V(.16,.71,.071),V(.07,.76,.06)]);
  taper(lid,stem,stemCurve.points,.092,.039,20);
  for(let k=0;k<7;k++){
    const pts=[],a=k/7*TAU;
    for(let j=0;j<=9;j++){const t=j/9,r=.088-.050*t,p=stemCurve.getPointAt(t);pts.push(p.add(V(Math.cos(a)*r,0,Math.sin(a)*r)));}
    line(lid,stemRib,pts,.0055,10);
  }
  for(const side of [-1,1]){
    const a=side*1.65+(east?.55:0),p=V(Math.sin(a)*.31,.105,Math.cos(a)*.29);
    const tendril=[];for(let i=0;i<=22;i++){const t=i/22,r=.096*(1-t*.76),b=t*TAU*1.45;tendril.push(V(Math.sin(a)*(.18+.17*t+r*Math.sin(b)),.17+t*.03+r*Math.cos(b),Math.cos(a)*(.18+.17*t+r*Math.sin(b))));}
    line(lid,vine,[V(0,.239,0),...tendril],.010,23);
    if(side===1||!east)leaf(lid,p,p.clone().add(V(Math.sin(a)*.20,.033,Math.cos(a)*.16)),.09,vine);
  }
  const light=new THREE.PointLight('#ffad59',4,3.2,2);
  light.position.copy(root.localToWorld(V(0,.55,.22)));scene.add(light);
  const hydraulics={rest:.37+size*SEAT,origin:.37+size*(SEAT-.031),rimRadius:size*SPILL};
  return {root,lid,light,hydraulics,footprint:size*1.09,setLight(level){
    light.intensity=(east?4.3:4.8)*level;flame.emissiveIntensity=2.6*level;
    wax.emissiveIntensity=.20*level;flesh.emissiveIntensity=.105*level;cavity.emissiveIntensity=.42*level;
  }};
}
