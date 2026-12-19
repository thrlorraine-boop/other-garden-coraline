import * as THREE from 'three';

// Three irregular pockets leave the fountain axis and mirror between the banks clear.
export const mirrorClusters=[
  [[3.52,3.66,1.06],[4.04,3.26,.68],[3.78,4.10,.59],[3.26,4.30,.56],[3.98,2.73,.54]],
  [[-3.59,3.91,.76],[-3.97,3.24,.62],[-3.17,4.55,.68],[-2.77,4.86,.52]],
  [[-2.86,.59,.70],[-3.42,1.07,.55],[-2.25,.28,.64],[-1.74,.11,.51]],
];

function skin(rows,columns,point){
  const positions=[],uv=[],triangles=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
    const t=i/rows,s=j/columns;positions.push(...point(t,s*2-1));uv.push(s,t);
    if(i<rows&&j<columns){const k=i*(columns+1)+j;triangles.push(k,k+columns+1,k+1,k+1,k+columns+1,k+columns+2);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(triangles);g.computeVertexNormals();return g;
}

const step=(a,b,t)=>THREE.MathUtils.smoothstep(t,a,b);
const hump=(a,b,c,t)=>step(a,b,t)*(1-step(b,c,t));
export const heartBeatDelays=Object.freeze([1.38,1.96]);
export const heartLightPeaks=Object.freeze([.61,1.06]);
// Keep the vignette alive long enough for the last detached petal to fade.
export const flowerExchangeDuration=4.98;
export function flowerExchange(t){
  const glance=step(.10,.76,t)*(1-step(.98,2.12,t));
  const beats=(delay)=>{
    const s=t-delay;
    return {pinch:.85*hump(.04,.34,.67,s)+.35*hump(.78,.94,1.12,s),light:hump(.37,heartLightPeaks[0],.88,s)+.67*hump(.88,heartLightPeaks[1],1.39,s)};
  };
  return {glance,hearts:heartBeatDelays.map(beats)};
}

export function createMirrorFlowers({zone,plant,head,mark,mat,mesh,box,ball,V}){
  const glaze=(color,emissive,intensity,roughness)=>zone.material(mat(color,{emissive,emissiveIntensity:intensity,roughness,bumpScale:.012,side:THREE.DoubleSide}));
  const shell=[glaze('#b9b6c9','#b8abc4',.23,.57),glaze('#d6cbcb','#c6adb1',.26,.52),glaze('#aabcc0','#a4bfc2',.20,.56)];
  const inner=glaze('#cec6d7','#c4bbd6',.29,.53),pad=glaze('#385749','#527165',.13,.85),rim=glaze('#639083','#708f88',.12,.68);
  const button=glaze('#443543','#5b405a',.26,.68),thread=glaze('#685361','#322a47',.1,.85);
  const silver=zone.material(mat('#101521',{emissive:'#b7daff',emissiveIntensity:0,roughness:.64}));
  const outer=skin(10,8,(t,s)=>{
    const w=.004+.125*Math.pow(Math.sin(Math.PI*t),.74),crease=(1-Math.abs(s))*.029;
    return [s*w+.025*t*t,.012+.044*t+.078*t**4+Math.sin(Math.PI*t)*(.027+crease+.031*s*s),.018+.39*t];
  });
  const mantle=skin(9,6,(t,s)=>{
    const w=.004+.084*Math.pow(Math.sin(Math.PI*t),.65);
    return [s*w-.018*t*t,.009+.038*t+.036*Math.sin(Math.PI*t)*(1-.65*Math.abs(s)),.159-.179*t];
  });
  const outline=new THREE.Shape();outline.moveTo(.029,.005);
  for(let i=0;i<=38;i++){
    const a=.28+i/38*(Math.PI*2-.55),r=.40*(1+.04*Math.sin(a*5+.5));outline.lineTo(Math.cos(a)*r,Math.sin(a)*r*.89);
  }
  outline.closePath();const padGeo=new THREE.ShapeGeometry(outline);padGeo.rotateX(-Math.PI/2);
  const cup=new THREE.SphereGeometry(1,12,8);
  let glanceSpill;
  for(const [cluster,spots] of mirrorClusters.entries())for(const [i,[x,z,size]] of spots.entries()){
    const hero=cluster===0&&i===0,p=plant(zone,x,.361,z,size,(cluster*3+i)*.065,cluster*2.4+i*1.71),g=p.g;
    g.rotation.y=hero?.48:cluster*2.17+i*1.76;
    zone.bounce(x,z,.49*size,.18);
    const disc=mesh(padGeo,pad,g,.017,0,.02);disc.rotation.y=i*1.41+cluster*.62;
    for(let v=0;v<4;v++){
      const vein=box(g,rim,Math.sin(v*1.24)*.14,.002,Math.cos(v*1.24)*.14,.008,.003,.27);vein.rotation.y=v*1.24;
    }
    const corolla=head(p,V(0,.014,0));
    for(let j=0;j<8;j++){
      const m=mesh(outer,shell[(j+cluster+i)%3],corolla);m.rotation.y=j*Math.PI/4+.09*Math.sin(j*3+i);
      m.scale.set(1+.17*Math.sin(j*2.4),.82+.33*Math.sin(j*3.61+i)**2,.79+.20*Math.cos(j*2.04+i)**2);
    }
    mark(corolla);
    // The matte handmade button is not the moving part; two overlapping folds slide around it.
    const core=mesh(cup,button,g,.033,.120,-.022);core.scale.set(.081,.030,.070);core.rotation.z=-.17;
    for(const x of [.013,.052])ball(g,thread,x,.148,-.017,.011,.007,.010);
    for(const side of [-1,1]){
      const fold=head(p,V(side*.047,.098,.005),V(0,side*Math.PI*.5,0));
      mesh(mantle,inner,fold);if(hero)fold.userData.flowerCue=new THREE.Vector4(side*Math.cos(g.rotation.y),0,-side*Math.sin(g.rotation.y),1);
      mark(fold);
    }
    if(hero){
      const seam=head(p,V(-.004,.129,.057));seam.userData.flowerCue=new THREE.Vector4(0,0,0,4);
      const slit=ball(seam,silver,0,0,0,.012,.008,.092);slit.rotation.x=.16;mark(seam);
      glanceSpill=zone.spill(seam,V(.10,.14,.06),.027,.67,'#b7d8ec');
    }
  }
  return {setGlance:(glance)=>{zone.uniforms.uGlance.value=glance;silver.emissiveIntensity=1.55*glance*zone.level;glanceSpill.l.intensity=(glanceSpill.base+.078*glance)*zone.level;}};
}

export function createHeartFlowers({zone,plant,head,mark,mat,mesh,line,V}){
  const silk=(color,emissive,intensity,options={})=>zone.material(mat(color,{emissive,emissiveIntensity:intensity,roughness:.82,side:THREE.DoubleSide,...options}));
  const mauve=[silk('#a48699','#cc91b0',.24,{vertexColors:true}),silk('#906f90','#b48ab2',.20,{vertexColors:true}),silk('#806580','#a980a4',.17,{vertexColors:true})];
  const stalk=silk('#565363','#7b617c',.07),seam=silk('#bd899e','#df9ab2',.26),fin=silk('#82607f','#a984a0',.16);
  const filament=silk('#c4a2ac','#ffc5c2',.60),pollen=silk('#f0c3bb','#ffd2c6',.80);
  const innerVein=silk('#a87796','#d6a1bd',.20);
  const dusk=silk('#b37c8c','#d87a8c',.32),rim=silk('#ca98a5','#ee9ba3',.42);
  const replySpills=[];
  const cores=[.72,.57].map(base=>({base,lining:silk('#d7a1ac','#ff9ca8',base),drop:silk('#ebbec3','#ffb3af',base*1.17)}));
  const outline=new THREE.Shape();outline.moveTo(.014,-.071);
  outline.bezierCurveTo(.030,.028,.126,.074,.177,-.023);
  outline.bezierCurveTo(.232,-.125,.173,-.213,.095,-.274);
  outline.bezierCurveTo(.043,-.323,.028,-.362,.014,-.373);
  outline.bezierCurveTo(.002,-.342,.048,-.251,.038,-.180);
  outline.bezierCurveTo(.032,-.133,.007,-.109,.014,-.071);
  const edge=outline.getSpacedPoints(32);
  // Uneven, thick satin petals: sculpted convex faces, corrugated edges and a colored crease.
  const lobes=[-1,1].map(side=>{
    const geo=skin(12,32,(t,s)=>{
      const j=Math.round((1+s)*16),q=edge[j],a=t*Math.PI,r=Math.sin(a),fold=.015*Math.sin(j*.82)*r*r;
      return [side*(.103+(q.x-.103)*r),-.148+(q.y+.148)*r,.108*Math.cos(a)*(1-.22*r)+fold-.055*(q.y+.14)*r];
    });
    const colors=[],a=geo.attributes.position;
    for(let i=0;i<a.count;i++){
      const crease=.12*Math.cos(Math.atan2(a.getY(i)+.15,Math.abs(a.getX(i))-.10)*11);
      const v=Math.max(.46,Math.min(1.09,.81+crease+Math.abs(a.getZ(i))*.75));colors.push(v,v*.95,v);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return geo;
  });
  const satin=new THREE.SphereGeometry(1,12,8),tear=satin.clone(),a=tear.attributes.position;
  for(let i=0;i<a.count;i++){
    const y=a.getY(i),w=.68-.29*y;a.setXYZ(i,a.getX(i)*w,y,a.getZ(i)*w);
  }tear.computeVertexNormals();
  function add(world,{tree,branch,length,phase,main=false,bud=false,size=1}){
    const cue=main&&tree===3?(branch===2?0:branch===1?1:-1):-1;
    const p=plant(zone,world.x,world.y,world.z,size,(branch+tree)*.047,phase),g=p.g;
    g.rotation.y=cue>=0?-.52+cue*.07:phase*1.57;
    const sideShift=.065*Math.cos(phase);
    line(g,stalk,[V(),V(sideShift,-length*.34,.042),V(sideShift*.63,-length*.73,.021),V(0,-length,0)],.011,7);
    const h=head(p,V(0,-length,0),V(.10*Math.cos(phase),0,.23*Math.sin(phase)));
    h.scale.setScalar(cue===0?1.81:cue===1?1.57:bud?.52:main?1.07+.30*Math.sin(phase)**2:.79+.22*Math.sin(phase)**2);
    const choice=mauve[(tree+branch)%3],open=cue>=0||main&&(branch*3+tree)%7<2;
    if(bud){
      const closed=mesh(tear,choice,h,0,-.11,0);closed.scale.set(.15,.18,.108);
      for(const side of [-1,1]){
        line(h,fin,[V(0,-.018,.034),V(side*.049,-.107,.076),V(side*.009,-.245,.033)],.007,6);
        const sep=mesh(tear,stalk,h,side*.048,-.027,0);sep.scale.set(.038,.071,.055);sep.rotation.z=side*.5;
      }
    }else{
      for(const side of [-1,1]){
        const l=mesh(lobes[side>0?1:0],choice,h);l.scale.y=1+.06*side*Math.sin(phase);
        for(const front of [-1,1]){
          line(h,seam,[V(side*.040,-.048,front*.054),V(side*.107,-.098,front*.088),V(side*.129,-.165,front*.078),V(side*.079,-.265,front*.043)],.0056,7);
          line(h,fin,[V(side*.052,-.072,front*.064),V(side*.155,-.104,front*.064),V(side*.142,-.190,front*.058)],.004,5).userData.quality='full';
          for(let j=0;j<2;j++){
            const y=-.118-j*.039;
            const vein=line(h,innerVein,[V(side*.104,y-.043,front*.104),V(side*.129,y-.022,front*.100),V(side*(.151-j*.005),y,front*.084)],.0032,5);
            vein.name='Heartbeat satin veins';vein.userData.quality='full';
          }
        }
        const calyx=mesh(satin,stalk,h,side*.044,-.018,.003);calyx.scale.set(.029,.062,.041);calyx.rotation.z=side*.6;
      }
      // Backlit inner petals run into the seam, so a heartbeat lights the cup as well as the drop.
      for(const side of [-1,1]){
        const fold=mesh(tear,cue>=0?cores[cue].lining:open?rim:dusk,h,side*.047,-.258,.049);
        fold.scale.set(open?.10:.065,.141,.043);fold.rotation.z=side*.32;
      }
      const drop=mesh(tear,cue>=0?cores[cue].drop:open?rim:dusk,h,.003,-.374,.053);drop.scale.set(.072,.125,.055);
      for(const side of [-1,1]){
        const end=V(side*(open?.082:.055),open?-.443:-.398,.076);
        line(h,filament,[V(side*.023,-.251,.073),V(side*.043,-.362,.091),end],.0046,8);
        const bead=mesh(tear,pollen,h,...end.toArray());bead.name='Heartbeat pearl anther';
        bead.scale.set(.016,.026,.016);bead.rotation.z=side*.32;
      }
    }
    if(cue>=0){
      h.userData.flowerCue=new THREE.Vector4(0,0,0,2+cue);
      replySpills[cue]=zone.spill(h,V(.075,-.29,.20),.105,1.11,'#eca4ae');
    }
    mark(h);
    for(const side of [-1,1]){
      const leaflet=mesh(satin,stalk,g,side*.092,.018,.014);leaflet.scale.set(.11,.022,.042);leaflet.rotation.z=side*.28;
    }
    return h;
  }
  return {add,setHearts:(hearts)=>{
    for(let i=0;i<2;i++){
      const {base,lining,drop}=cores[i],light=hearts[i].light;
      const {l,base:spill}=replySpills[i];l.intensity=(spill+light*.10)*zone.level;
      zone.uniforms.uPinch.value.setComponent(i,hearts[i].pinch);
      lining.emissiveIntensity=(base+light*1.18)*zone.level;
      drop.emissiveIntensity=(base*1.17+light*1.26)*zone.level;
    }
  }};
}
