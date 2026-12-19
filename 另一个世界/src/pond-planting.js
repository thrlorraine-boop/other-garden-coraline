import * as THREE from 'three';
import {bridgePlan} from './layout.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const TAU=Math.PI*2,level=.327,pondZ=2.5,ellipse=(x,z)=>(x/4.7)**2+((z-pondZ)/3.45)**2;

// A radial cut, asymmetric rim and raised veins make the pads read at low angles.
function padGeometry(){
  const positions=[],colors=[],triangles=[],veins=[];
  const cuts=32,rings=6,start=.24,end=TAU-.26;
  const surface=(a,t)=>{
    const edge=1+.038*Math.sin(5*a)+.025*Math.cos(9*a),r=t*edge;
    return [Math.cos(a)*r,.025*t+.06*t**5*(.62+.38*Math.cos(a*3+1.1))+.014*t*Math.cos(7*a),.87*Math.sin(a)*r];
  };
  for(let j=0;j<=rings;j++)for(let i=0;i<=cuts;i++){
    const a=start+(end-start)*i/cuts,t=j/rings;positions.push(...surface(a,t));
    const c=.84+.14*Math.cos(a*3-t*2)+.09*Math.cos(a*9)*t;colors.push(c,c+.06,c*.93);
    if(i<cuts&&j<rings){const n=j*(cuts+1)+i,m=n+cuts+1;if(j===0)triangles.push(m,n+1,m+1);else triangles.push(n,n+1,m,m,n+1,m+1);}
  }
  for(let i=1;i<=10;i++)for(let j=1;j<8;j++){
    const a=start+(end-start)*i/11;
    for(const t of [j/9,(j+1)/9]){const p=surface(a+.08*(1-t),t);p[1]+=.008;veins.push(...p);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(triangles);geometry.computeVertexNormals();
  const lines=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(veins,3));
  return {geometry,lines};
}

function petalGeometry(){
  const p=[],indices=[];
  for(let j=0;j<=8;j++)for(let i=0;i<=4;i++){
    const t=j/8,s=i/2-1;p.push(s*.31*Math.sin(Math.PI*t)**.75+.07*t*t,.26*t+.29*t**3+.21*s*s*Math.sin(Math.PI*t),t);
    if(j<8&&i<4){const n=j*5+i;indices.push(n,n+5,n+1,n+1,n+5,n+6);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

export function createPondPlanting({scene,fountainPositions}){
  const root=new THREE.Group();root.name='Lily colonies and drifting autumn leaves';root.userData.skipBatch=true;scene.add(root);
  let seed=90631;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const pads=[],leaves=[],weedSpots=[],bridgeFlotsam=[],occupied=[];
  const {geometry,lines}=padGeometry(),petal=petalGeometry();
  const padMats=['#526b54','#63783f','#3e675e','#7d694b'].map(color=>new THREE.MeshStandardMaterial({color,vertexColors:true,side:THREE.DoubleSide,roughness:.55}));
  const vein=new THREE.LineBasicMaterial({color:'#75835e',transparent:true,opacity:.53});
  const bloomMats=['#e1ceb5','#c4808e','#a0757e','#b99d63'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.76,side:THREE.DoubleSide}));
  const husk=new THREE.SphereGeometry(1,8,5),dummy=new THREE.Object3D();
  const leafGeo=new THREE.BufferGeometry(),v=[],idx=[];
  for(let j=0;j<=8;j++)for(const s of [-1,0,1]){
    const t=j/8;v.push(s*Math.sin(t*Math.PI)*(.44+.075*Math.cos(j*2.5))+.10*t*t,.07*Math.sin(t*4)+Math.abs(s)*.18*Math.sin(t*Math.PI),t-.5);
    if(j<8&&s!==1){const n=j*3+s+1;idx.push(n,n+3,n+1,n+1,n+3,n+4);}
  }
  leafGeo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));leafGeo.setIndex(idx);leafGeo.computeVertexNormals();
  const autumn=new THREE.InstancedMesh(leafGeo,new THREE.MeshStandardMaterial({color:'#ffffff',side:THREE.DoubleSide,roughness:.60}),26);
  const weed=new THREE.InstancedMesh(new THREE.CircleGeometry(1,7),new THREE.MeshStandardMaterial({color:'#6e8961',roughness:.72,side:THREE.DoubleSide}),70);
  const petals=new THREE.InstancedMesh(petal,new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.79,side:THREE.DoubleSide}),24);
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);petals.frustumCulled=false;root.add(petals);
  autumn.instanceMatrix.setUsage(THREE.DynamicDrawUsage);autumn.frustumCulled=false;root.add(autumn,weed);
  const fits=(x,z,r,underBridge=false)=>(underBridge?Math.abs(x)>.5&&Math.abs(z-pondZ)>.46:Math.abs(z-pondZ)>bridgePlan.width/2+r+.14)&&
    // A conservative inset ellipse keeps the entire swept disk inside water.
    Math.sqrt(ellipse(x,z))+r/3.45<.983&&
    !fountainPositions.some(([fx,fz,s])=>Math.hypot(x-fx,z-fz)<s*.94+.43+r)&&
    !occupied.some(p=>Math.hypot(x-p.x,z-p.z)<r+p.r+.025);
  function addPad(x,z,size,cluster,underBridge=false){
    const r=size*1.07+.021;if(!fits(x,z,r,underBridge))return false;
    const rootlet=new THREE.Group();rootlet.rotation.y=random()*TAU;root.add(rootlet);
    const blade=new THREE.Mesh(geometry,padMats[(pads.length+cluster)%padMats.length]);blade.scale.setScalar(size);blade.receiveShadow=true;rootlet.add(blade);
    const ribs=new THREE.LineSegments(lines,vein);ribs.scale.copy(blade.scale);rootlet.add(ribs);
    const flower=!pads.some(p=>p.cluster===cluster),phase=random()*TAU;
    if(flower){
      const cup=new THREE.Group();cup.position.set(-size*.08,.019,size*.03);rootlet.add(cup);
      for(let ring=0;ring<2;ring++){
        const parts=[],scale=size*(ring?.37:.59),count=ring?6:9;
        for(let j=0;j<count;j++)parts.push(petal.clone().scale(scale,scale*(ring?1.65:1),scale)
          .rotateY(j/count*TAU+ring*.42+Math.sin(j*2+phase)*.11).translate(0,ring*.019,0));
        cup.add(new THREE.Mesh(mergeGeometries(parts),bloomMats[ring?0:cluster%3]));
        for(const part of parts)part.dispose();
      }
      const eye=new THREE.Mesh(husk,bloomMats[3]);eye.position.y=size*.17;eye.scale.set(size*.085,size*.052,size*.085);cup.add(eye);
    }
    const p={x,z,r,cluster,flower,rootlet,phase,underBridge};pads.push(p);occupied.push(p);return true;
  }
  function decorate(mirrorSpots){
    occupied.push(...mirrorSpots.map(([x,z,s])=>({x,z,r:.48*s+.045})));
    // Four unequal rafts hug the banks, keeping the mirror axis open.
    const anchors=[[2.77,.67],[1.48,-.03],[-.73,.04],[.04,5.05]];
    for(const [cluster,[ax,az]] of anchors.entries()){
      let n=0;
      for(let i=0;i<110&&n<(cluster===0?6:4);i++){
        const a=i*2.39996+cluster,reach=i===0?0:.10+Math.sqrt(i/110)*1.10;
        if(addPad(ax+Math.cos(a)*reach,az+Math.sin(a)*reach*.71,n===0?.30+random()*.04:.15+random()*.12,cluster))n++;
      }
    }
    // Break up the water beneath both outside boards with uneven rafts that
    // emerge from under the railing. The central reflected span stays open.
    const lanes=[[-2.88,1],[-1.08,1],[2.57,1],[2.36,-1],[-1.98,-1]];
    for(const [i,[ax,side]] of lanes.entries()){
      const az=pondZ+side*(.84+(i%2)*.12);
      addPad(ax,az,.255+(i%3)*.023,4+i,true);
      let small=0;
      for(let j=0;j<38&&small<2;j++){
        const a=j*2.39996+i,reach=.33+.31*Math.sqrt(j/38);
        if(addPad(ax+Math.cos(a)*reach,az+side*Math.sin(a)*reach*.62,.12+(j%4)*.015,4+i,true))small++;
      }
    }
    const flotsamColors=['#e3c5cc','#bb92ac','#ad83a6','#e6d1b2'].map(c=>new THREE.Color(c));
    for(const [i,[ax,side]] of lanes.entries())for(let j=0;j<23&&bridgeFlotsam.length<(i+1)*4;j++){
      const a=j*2.39996+i,reach=.30+Math.sqrt(j/23)*.47,x=ax+Math.cos(a)*reach,z=pondZ+side*(.90+Math.sin(a)*reach*.42),r=.092;
      if(!fits(x,z,r,true))continue;
      const p={x,z,r,a,size:.073+random()*.035,phase:random()*TAU};bridgeFlotsam.push(p);occupied.push(p);
      petals.setColorAt(bridgeFlotsam.length-1,flotsamColors[(j+i)%flotsamColors.length]);
    }
    petals.count=bridgeFlotsam.length;
    const leafTones=['#ae7450','#a28450','#936351','#aa8866','#6d7659'].map(c=>new THREE.Color(c));
    for(let i=0;i<1300&&leaves.length<26;i++){
      const a=random()*TAU,d=.32+.62*random(),x=Math.cos(a)*4.7*d,z=pondZ+Math.sin(a)*3.45*d;
      if((Math.abs(x)<.59&&Math.abs(z-pondZ)<1.67)||(!fits(x,z,.14)))continue;
      const p={x,z,r:.14,a,phase:random()*TAU,size:.135+random()*.066};occupied.push(p);leaves.push(p);
      autumn.setColorAt(leaves.length-1,leafTones[i%leafTones.length]);
    }
    autumn.count=leaves.length;
    for(let i=0;i<1600&&weedSpots.length<70;i++){
      const a=i*2.39996,d=.77+random()*.167,x=Math.cos(a)*4.7*d,z=pondZ+Math.sin(a)*3.45*d,r=.017+random()*.026;
      if(Math.sin(a*7+.8)<-.27||!fits(x,z,r))continue;
      const p={x,z,r};occupied.push(p);weedSpots.push(p);
      dummy.position.set(x,level+.013,z);dummy.rotation.set(-Math.PI/2,0,a);dummy.scale.setScalar(r);dummy.updateMatrix();weed.setMatrixAt(weedSpots.length-1,dummy.matrix);
    }
    weed.count=weedSpots.length;weed.instanceMatrix.needsUpdate=true;update(0);
  }
  function update(time){
    for(const p of pads){const phase=time*.92+p.phase;p.rootlet.position.set(p.x+Math.sin(p.phase+time*.21)*.010,level+.022+Math.sin(phase)*.003,p.z+Math.cos(time*.18+p.phase)*.010);p.rootlet.rotation.x=.022*Math.cos(phase);p.rootlet.rotation.z=.023*Math.sin(phase);}
    bridgeFlotsam.forEach((p,i)=>{
      const wave=time*.66+p.phase;dummy.position.set(p.x+Math.sin(time*.24+p.phase)*.019,level+.021+Math.sin(wave)*.004,p.z+Math.cos(time*.22+p.phase)*.015);
      dummy.rotation.set(.07*Math.sin(wave),p.a+.14*Math.sin(wave*.44),.065*Math.cos(wave));dummy.scale.set(p.size*.96,p.size*.75,p.size);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);
    });petals.instanceMatrix.needsUpdate=true;
    leaves.forEach((p,i)=>{dummy.position.set(p.x+Math.sin(time*.18+p.phase)*.034,level+.020+Math.sin(time*.9+p.phase)*.004,p.z+Math.cos(time*.15+p.phase)*.025);dummy.rotation.set(.041*Math.sin(time*.7+p.phase),p.a+Math.sin(time*.29+p.phase)*.13,.035*Math.cos(time*.8+p.phase));dummy.scale.setScalar(p.size);dummy.updateMatrix();autumn.setMatrixAt(i,dummy.matrix);});autumn.instanceMatrix.needsUpdate=true;
  }
  return {root,decorate,update,snapshot:()=>({lilyPads:pads.length,lilyBlossoms:pads.filter(p=>p.flower).length,floatingLeaves:leaves.length,duckweed:weedSpots.length,bridgePads:pads.filter(p=>p.underBridge).length,bridgePetals:bridgeFlotsam.length}),placements:{pads,leaves,weedSpots,bridgeFlotsam}};
}
