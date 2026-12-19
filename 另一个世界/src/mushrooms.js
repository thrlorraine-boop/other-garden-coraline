import * as THREE from 'three';

// Aubergine velvet stays dark on top; thinner tissue transmits the pale
// violet light of the gills near the rolled skirt.
export const mushroomCapRadius=[.46,.35,.235];
export const mushroomStemRadius=(stage,seed)=>[.130,.110,.087][stage]*(.91+.17*(.5+.5*Math.sin(seed*2.6+.7)));

export function createMushroomSculptor({mat,mesh,line,rod,V,zone}){
  const TAU=Math.PI*2;
  const grain=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const v=Math.round(126+28*Math.sin(x*5.3+y*7.1)+16*Math.sin(x*12.8-y*4.7));
    grain.set([v,v,v,255],(y*64+x)*4);
  }
  const skinGrain=new THREE.DataTexture(grain,64,64);skinGrain.wrapS=skinGrain.wrapT=THREE.RepeatWrapping;skinGrain.repeat.set(3,2);skinGrain.needsUpdate=true;
  const velvet=new Uint8Array(128*48*4);
  for(let y=0;y<48;y++)for(let x=0;x<128;x++){
    const t=y/47,a=x/128*TAU;
    const streak=(.5+.5*Math.cos(a*13+.56*Math.sin(a*5+t*4)+t*6))**3;
    const thin=THREE.MathUtils.smoothstep(t,.42,.98);
    const v=Math.round(255*(.055+.045*(1-t)+thin*(.27+.32*streak)+.027*t*Math.sin(a*7+t*14)));
    velvet.set([v,v,v,255],(y*128+x)*4);
  }
  const capGlow=new THREE.DataTexture(velvet,128,48);capGlow.wrapS=THREE.RepeatWrapping;
  capGlow.magFilter=capGlow.minFilter=THREE.LinearFilter;capGlow.needsUpdate=true;
  const skin=mat('#473554',{vertexColors:true,roughness:.93,bumpMap:skinGrain,bumpScale:.024,emissive:'#9470ba',emissiveMap:capGlow,emissiveIntensity:.22});
  // The folds are strongest in the middle; taper their light before the rim.
  const folds=new Uint8Array(96*32*4);
  for(let y=0;y<32;y++)for(let x=0;x<96;x++){
    const t=y/31,a=x/96*TAU,ray=.5+.5*Math.cos(a*24+.4*Math.sin(a*5+t*3));
    const v=Math.round(255*(.14+.86*ray**2)*Math.sin(Math.PI*(.12+t*.86))**.86);
    folds.set([v,v,v,255],(y*96+x)*4);
  }
  const gillMask=new THREE.DataTexture(folds,96,32);gillMask.wrapS=THREE.RepeatWrapping;
  gillMask.minFilter=gillMask.magFilter=THREE.LinearFilter;gillMask.needsUpdate=true;
  const flesh=mat('#b7a6b5',{roughness:1,vertexColors:true,emissive:'#c4a9e5',emissiveMap:gillMask,emissiveIntensity:.77});
  const edge=mat('#746184',{roughness:.95,emissive:'#bca2d7',emissiveIntensity:.106});
  const gill=mat('#bba4cf',{roughness:1,emissive:'#c3a9df',emissiveIntensity:.62});
  const luminousGill=mat('#c6acd5',{roughness:1,emissive:'#d1b7eb',emissiveIntensity:1.05});
  const stem=mat('#b8ad9e',{roughness:1,bumpMap:skinGrain,bumpScale:.017});
  const fiber=mat('#817875',{roughness:1}),wart=mat('#887799',{roughness:1,emissive:'#ccb3e3',emissiveIntensity:.115}),soil=mat('#63534b',{roughness:1});
  const thread=mat('#806b90',{roughness:.92,emissive:'#d1a7eb',emissiveIntensity:.22});
  const button=mat('#4f3d66',{roughness:.78,emissive:'#8865a6',emissiveIntensity:.09});
  const pearl=mat('#dbc0ea',{roughness:.76,emissive:'#ddc0f8',emissiveIntensity:.53});
  const materials=Object.fromEntries(Object.entries({skin,flesh,edge,gill,luminousGill,stem,fiber,wart,soil,thread,button,pearl}).map(([key,m])=>[key,zone.material(m)]));

  const scaleGeo=new THREE.SphereGeometry(1,7,4),buttonGeo=new THREE.SphereGeometry(1,16,6);
  const buttonLip=new THREE.TorusGeometry(.055,.0055,5,19);buttonLip.rotateX(-Math.PI/2);
  function capShape(stage,seed,form){
    const radius=mushroomCapRadius[stage],height=(stage===0?.28:stage===1?.40:.36)*(form==='parasol'?.76:form==='bonnet'?1.19:1);
    const depth=form==='parasol'?.86:stage===0?.92:1;
    const rim=(a)=>.022+(.017*Math.sin(a*5+seed)+.010*Math.sin(a*9-seed))*(form==='parasol'?1.65:stage===0?1:.55);
    const outer=(a)=>radius*(1+.047*Math.sin(a*3+seed)+.025*Math.cos(a*7-seed));
    const top=(t,a)=>{
      const r=outer(a)*t;
      const dome=Math.pow(Math.max(0,1-t*t),form==='parasol'?.90:form==='bonnet'?.34:stage===0?.68:.5);
      const y=height*dome+rim(a)*t*t+.018*(1-t)*Math.cos(a-seed)*t;
      return V(Math.cos(a)*r,y,Math.sin(a)*r*depth);
    };
    const under=(t,a)=>{
      const r=outer(a)*t;
      return V(Math.cos(a)*r,-.065+.059*t**1.5+rim(a)*t*t,Math.sin(a)*r*depth);
    };
    return {radius,height,top,under};
  }
  function surface(sample,upper,seed){
    const rings=upper?13:7,sides=48,pos=[],uv=[],color=[],indices=[];
    const base=new THREE.Color(upper?'#d4b8dc':'#cfc2d9'),shade=new THREE.Color(upper?'#85709c':'#79667f'),tint=new THREE.Color();
    for(let row=0;row<=rings;row++)for(let k=0;k<=sides;k++){
      const t=row/rings,a=k/sides*TAU,p=sample(t,a);
      pos.push(...p.toArray());uv.push(k/sides,t);
      const mottling=.86+.07*Math.sin(a*9+t*16+seed)+.04*Math.cos(a*19-t*27);
      tint.copy(base).lerp(shade,upper?Math.max(0,1-t)*.6:.15).multiplyScalar(mottling);
      color.push(tint.r,tint.g,tint.b);
      if(row<rings&&k<sides){const n=row*(sides+1)+k;indices.push(...(upper?[n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1]:[n,n+sides+1,n+1,n+1,n+sides+1,n+sides+2]));}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
  }
  function build({g,head,height,bend,stage,seed,form='velvet'}){
    const shape=capShape(stage,seed,form),{radius,top,under}=shape;
    const spine=new THREE.CatmullRomCurve3([V(0,0,0),V(bend*.10,height*.32,.025),V(bend*.57,height*.71,-.018),V(bend,height,0)]);
    const stemRadius=mushroomStemRadius(stage,seed);
    const widthAt=t=>1.20-.37*t+.12*Math.sin(t*Math.PI)+.065*Math.sin(t*7+seed);
    const stalk=new THREE.TubeGeometry(spine,14,stemRadius,12,false),a=stalk.attributes.position;
    for(let row=0;row<=14;row++){
      const t=row/14,c=spine.getPointAt(t),width=widthAt(t);
      for(let k=0;k<=12;k++){const i=row*13+k;a.setXYZ(i,c.x+(a.getX(i)-c.x)*width,c.y+(a.getY(i)-c.y)*width,c.z+(a.getZ(i)-c.z)*width);}
    }
    stalk.computeVertexNormals();mesh(stalk,materials.stem,g).name='Fibrous curved mushroom stalk';
    for(let k=0;k<7;k++){
      const angle=k/7*TAU,points=[];
      for(let j=0;j<=8;j++){const t=.08+j*.102,c=spine.getPointAt(t),r=stemRadius*widthAt(t)*1.012,tangent=spine.getTangentAt(t),u=V(0,0,1).cross(tangent).normalize(),v=tangent.clone().cross(u);points.push(c.addScaledVector(u,Math.cos(angle)*r).addScaledVector(v,Math.sin(angle)*r));}
      line(g,materials.fiber,points,.0035,9);
    }
    const collarT=.72,collarPos=spine.getPointAt(collarT),collarR=stemRadius*widthAt(collarT);
    const collar=mesh(new THREE.CylinderGeometry(collarR*.87,collarR*1.43,.075,15,1,true),materials.stem,g,...collarPos.toArray());
    collar.quaternion.setFromUnitVectors(V(0,1,0),spine.getTangentAt(collarT));
    for(let k=0;k<5;k++){
      const angle=k/5*TAU;
      line(g,materials.soil,[V(Math.cos(angle)*.035,.08,Math.sin(angle)*.035),V(Math.cos(angle)*.10,.025,Math.sin(angle)*.10),V(Math.cos(angle)*.20,.012,Math.sin(angle)*.20)],.012,5);
    }
    mesh(surface(top,true,seed),materials.skin,head).name='Hand sculpted mushroom cap';
    mesh(surface(under,false,seed),materials.flesh,head).name='Recessed mushroom underside';
    const rim=[];for(let k=0;k<=48;k++)rim.push(under(1,k/48*TAU));
    line(head,materials.edge,rim,.008,48).name='Matte rolled cap seam';
    const gillCount=stage===0?36:stage===1?28:20;
    for(let k=0;k<gillCount;k++){
      const angle=k/gillCount*TAU,points=[],bright=(k+Math.floor(seed*7))%4===0;
      for(let j=0;j<=6;j++){
        const t=.18+j*.117,p=under(t,angle+.019*Math.sin(t*5+seed));
        p.y-=.007+Math.sin(Math.PI*t)*(.011+(k%3)*.002);points.push(p);
      }
      line(head,bright?materials.luminousGill:materials.gill,points,bright?.012:.006,7).name='Velvet gill fold';
    }
    // Flattened scales follow the actual skin, never floating above the dome.
    for(let k=0;k<(stage===0?16:8);k++){
      const angle=k*2.39996+seed,t=.22+.64*((k*.618+seed*.13)%1),center=top(t,angle),normal=V(center.x,.9*(1-t)+.18,center.z).normalize();
      const scale=mesh(scaleGeo,k%7===0?materials.pearl:materials.wart,head);scale.name='Velvet pearly cap scales';
      scale.position.copy(center).addScaledVector(normal,.004);scale.quaternion.setFromUnitVectors(V(0,1,0),normal);
      scale.scale.set(.014+(k%3)*.004,.005,.009+(k%2)*.005);
    }
    if(stage===0){
      // Tiny off-center button and a broken row of stitches, not a perfect circle.
      const patch=new THREE.Group(),a=seed+1.3,p=top(.33,a);
      patch.position.copy(p);patch.quaternion.setFromUnitVectors(V(0,1,0),V(p.x,.73,p.z).normalize());head.add(patch);
      const disc=mesh(buttonGeo,materials.button,patch,0,.011,0);disc.name='Velvet stitched button';disc.scale.set(.060,.018,.060);
      mesh(buttonLip,materials.thread,patch,0,.018,0);
      for(const sign of [-1,1]){
        const eye=mesh(scaleGeo,materials.button,patch,sign*.019,.026,0);eye.scale.set(.007,.003,.008);
      }
      line(patch,materials.pearl,[V(-.019,.028,0),V(0,.035,.004),V(.019,.028,0)],.0032,6);
    }
    if(stage!==2){
      for(let k=0;k<(stage===0?11:6);k++){
        const a=seed+.61+k*.167,t=.67+.057*Math.sin(k*.92+seed);
        const stitch=[top(t-.026,a-.025),top(t,a),top(t+.025,a+.025)];
        stitch.forEach((p,i)=>p.y+=i===1?.009:.006);
        const seam=line(head,materials.thread,stitch,.0035,5);seam.name='Velvet hand-sewn cap stitches';seam.userData.quality='full';
      }
    }
    head.userData.mushroom={stage,form,gills:gillCount,radius,capHeight:shape.height};
    return shape;
  }
  return {build};
}
