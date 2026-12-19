import * as THREE from 'three';

export const GRAVITY=9.81;
export const jetVelocity=flow=>Math.sqrt(2*GRAVITY*(.8+THREE.MathUtils.clamp(flow,.2,1)*1.45));
export const ballistic=(age,speed,lateral,angle,origin=0,target=null)=>{const o=target||{x:0,y:0,z:0};o.x=Math.cos(angle)*lateral*age;o.y=origin+speed*age-.5*GRAVITY*age*age;o.z=Math.sin(angle)*lateral*age;return o;};

export function createFountainMotion({scene,lid,x,z,hydraulics,rand,random}){
  const {origin,rest,rimRadius}=hydraulics,group=new THREE.Group();group.name='Ballistic pumpkin water';scene.add(group);group.userData.skipBatch=true;
  const water=new THREE.MeshStandardMaterial({color:'#b3d0dc',roughness:.15,metalness:0,transparent:true,opacity:.55,depthWrite:false,emissive:'#83b9ca',emissiveIntensity:.08});
  const streamGeometry=new THREE.BufferGeometry(),streamPositions=new Float32Array(25*9*3);streamGeometry.setAttribute('position',new THREE.BufferAttribute(streamPositions,3));
  const indices=[];for(let row=0;row<24;row++)for(let k=0;k<8;k++){const n=row*9+k;indices.push(n,n+9,n+1,n+1,n+9,n+10);}streamGeometry.setIndex(indices);
  const stream=new THREE.Mesh(streamGeometry,water);stream.frustumCulled=false;group.add(stream);
  const drops=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),water,156);drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);drops.frustumCulled=false;group.add(drops);
  const data=Array.from({length:156},(_,i)=>({phase:random(),a:i*2.399963,v:rand(.88,1.04),lateral:rand(.5,.62),size:rand(.012,.025)}));
  const splashMaterial=water.clone();splashMaterial.opacity=.25;
  const splash=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),splashMaterial,48);splash.instanceMatrix.setUsage(THREE.DynamicDrawUsage);splash.frustumCulled=false;group.add(splash);
  const foamMaterial=new THREE.MeshStandardMaterial({color:'#e2f3f7',roughness:.85,metalness:0,transparent:true,opacity:.65,depthWrite:false,emissive:'#a6e0ed',emissiveIntensity:.14});
  const churn=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),foamMaterial,40);churn.instanceMatrix.setUsage(THREE.DynamicDrawUsage);churn.frustumCulled=false;group.add(churn);
  const rings=[];for(let i=0;i<4;i++){const m=new THREE.MeshBasicMaterial({color:'#adcbd0',transparent:true,opacity:0,depthWrite:false}),r=new THREE.Mesh(new THREE.TorusGeometry(1,.009,4,40),m);r.rotation.x=-Math.PI/2;r.position.set(x,.342+i*.002,z);group.add(r);rings.push(r);}
  const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),rotation=new THREE.Quaternion(),identity=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),velocity=new THREE.Vector3(),dropP={x:0,y:0,z:0};
  let pressure=0,lidY=rest,lidSpeed=0,waterLight=.6,lastTime=0,tilt=0,tiltSpeed=0,lastPressure=0,lastDelta=0;
  function update(dt,time,on,flow){
    dt=THREE.MathUtils.clamp(Number.isFinite(dt)?dt:0,0,.2);
    lastDelta=dt;
    pressure=THREE.MathUtils.damp(pressure,on?1:0,on?4.2:4,dt);const speed=jetVelocity(flow)*Math.sqrt(pressure),peak=speed*speed/(2*GRAVITY);
    // Upward jet force balances gravity. Modest damping lets the weighted
    // lid overshoot and shiver briefly, then settle at its equilibrium.
    const target=rest+peak*.87,forceAnchor=target+GRAVITY/46;
    let remaining=dt;while(remaining>0){const step=Math.min(remaining,1/120);lidSpeed+=((forceAnchor-lidY)*46-GRAVITY-lidSpeed*5.2)*step;lidY+=lidSpeed*step;if(lidY<rest){lidY=rest;lidSpeed=Math.max(0,lidSpeed)*.12;}tiltSpeed+=(-tilt*65-tiltSpeed*5+(pressure-lastPressure)*8)*step;tilt+=tiltSpeed*step;remaining-=step;}
    lastPressure=pressure;
    lid.position.set(x+tilt*.24,lidY,z-tilt*.16);lid.rotation.z=tilt;lid.rotation.x=-tilt*.65;
    const attr=streamGeometry.attributes.position;
    for(let row=0;row<=24;row++){
      const t=row/24,yy=THREE.MathUtils.lerp(origin,lidY-.008,t),vertical=Math.sqrt(Math.max(.5,speed*speed-2*GRAVITY*(yy-origin))),radius=Math.min(.1,.055*Math.sqrt(Math.max(.5,speed)/vertical))*Math.sqrt(pressure);
      for(let k=0;k<=8;k++){const a=k/8*Math.PI*2,wave=1+.08*Math.sin(time*15-t*20+a*3);attr.setXYZ(row*9+k,x+(lid.position.x-x)*t+Math.cos(a)*radius*wave,yy,z+(lid.position.z-z)*t+Math.sin(a)*radius*wave);}
    }attr.needsUpdate=true;streamGeometry.computeVertexNormals();stream.visible=pressure>.008;water.opacity=.64*Math.min(1,pressure*2);
    for(let i=0;i<data.length;i++){
      // Impact on the underside turns the upward stream outward. Droplets
      // start below the lid and fall freely instead of passing through it.
      const d=data[i],vy=-.16*d.v,impact=lidY-.012,life=(vy+Math.sqrt(vy*vy+2*GRAVITY*(impact-.33)))/GRAVITY,age=(time+d.phase*life)%life,lateral=d.lateral*Math.sqrt(pressure);
      const p=ballistic(age,vy,lateral,d.a,impact,dropP),active=p.y>=.33&&pressure>.015;
      const edge=rimRadius;position.set(lid.position.x+p.x+Math.cos(d.a)*edge,p.y,lid.position.z+p.z+Math.sin(d.a)*edge);velocity.set(Math.cos(d.a)*lateral,vy-GRAVITY*age,Math.sin(d.a)*lateral);const stretch=1+Math.min(2,velocity.length()*.13);rotation.setFromUnitVectors(up,velocity.normalize());const r=active?d.size*Math.sqrt(pressure):0;scale.set(r,r*stretch,r);matrix.compose(position,rotation,scale);drops.setMatrixAt(i,matrix);
    }drops.instanceMatrix.needsUpdate=true;
    // Distribute tiny impacts around the full ring beneath the lid.
    const reach=rimRadius+.56*Math.sqrt(pressure)*Math.sqrt(2*Math.max(0,lidY-.33)/GRAVITY);
    for(let i=0;i<48;i++){const phase=(time*1.3+i*.618)%1,age=phase*.23,a=i*2.39996,r=reach+age*.25,yy=.345+.85*age-.5*GRAVITY*age*age;position.set(x+Math.cos(a)*r,Math.max(.33,yy),z+Math.sin(a)*r);const s=yy>.33&&pressure>.02?.012*pressure:0;scale.set(s,s*1.4,s);matrix.compose(position,identity,scale);splash.setMatrixAt(i,matrix);}splash.instanceMatrix.needsUpdate=true;
    // Churning white foam collars: boiling water at the pumpkin mouth, and violent mist crown under the lid.
    for(let i=0;i<20;i++){
      const a=i/20*Math.PI*2,r=(.068+.022*Math.sin(time*16+i*2.4))*Math.sqrt(pressure),yy=origin+.015+.018*Math.sin(time*18+a*3);
      position.set(x+Math.cos(a)*r,yy,z+Math.sin(a)*r);const s=pressure>.01?.016*pressure*(.85+.3*Math.sin(time*22+i*1.8)):0;
      scale.set(s*1.2,s*.85,s*1.2);matrix.compose(position,identity,scale);churn.setMatrixAt(i,matrix);
    }
    for(let i=0;i<20;i++){
      const a=i/20*Math.PI*2+time*1.4,r=(.082+.03*Math.sin(time*20+i*2.1))*Math.sqrt(pressure),yy=lidY-.012+.01*Math.sin(time*24+a*4);
      position.set(lid.position.x+Math.cos(a)*r,yy,lid.position.z+Math.sin(a)*r);const s=pressure>.01?.018*pressure*(.9+.35*Math.cos(time*25+i)):0;
      scale.set(s*1.3,s*.75,s*1.3);matrix.compose(position,identity,scale);churn.setMatrixAt(20+i,matrix);
    }churn.instanceMatrix.needsUpdate=true;
    foamMaterial.opacity=.65*Math.min(1,pressure*2);churn.visible=pressure>.008;
    rings.forEach((r,i)=>{const phase=(time*.65+i/4)%1;r.position.set(x,.342+i*.002,z);r.scale.setScalar(reach+phase*.08);r.material.opacity=(1-phase)**2*.1*pressure*waterLight;});
    group.visible=pressure>.002;lastTime=time;
    return {pressure,lidY,peak,origin,speed};
  }
  return {group,update,setLight:value=>{waterLight=value;water.emissiveIntensity=.12*value;splashMaterial.emissiveIntensity=.09*value;foamMaterial.emissiveIntensity=.16*value;},snapshot:()=>({pressure,lidY,lidSpeed,tilt,dt:lastDelta,time:lastTime,origin})};
}
