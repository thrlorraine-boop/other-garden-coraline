import * as THREE from 'three';
import { bedPlans, bedPoint, bedLocal, bedHeight, bedRadiusAt, treePlans, topiaryPlans, furniturePlans, isPath, inHouse, inRestArea, inBed, fitsGardenPocket } from './layout.js';
import { createBridge } from './ironwork.js';
import { createFountainMotion } from './fountain.js';
import {createPumpkin} from './pumpkins.js';
import { createPondWater } from './water.js';
import {createBotanicalBounce} from './botanical-bounce.js';
import {createMushroomSculptor,mushroomCapRadius,mushroomStemRadius} from './mushrooms.js';
import {createStorybookBlooms} from './storybook-blooms.js';
import { createScarletTree } from './scarlet-tree.js';
import {defaultAtmosphere} from './defaults.js';
import {mirrorClusters,createMirrorFlowers,createHeartFlowers,flowerExchange,flowerExchangeDuration} from './featured-flowers.js';

// Plant geometry is batched by region, but every vertex retains its own plant
// base, flower axis and awakening delay. Roots stay planted while stems bend.
export function createGarden(options){
  const steps=buildGarden(options);
  let step;
  do{step=steps.next();}while(!step.done);
  return step.value;
}

// The browser can yield between groups without changing their seeded order.
export function* buildGarden({scene,M,mat,mesh,box,ball,line,rod,leaf,wobble,rand,random,V}) {
  const TAU=Math.PI*2,dynamicRoots=[],zones=[],fountains=[];
  let flow=defaultAtmosphere.fountainHeight,windEnabled=true,windStrength=defaultAtmosphere.sway;
  const beds=bedPlans.map(b=>[b.x,b.z,b.rx,b.rz]),groundPlants=[];
  const pond={x:0,z:2.5,rx:4.7,rz:3.45};
  const smooth=(a,b,t)=>{t=THREE.MathUtils.clamp((t-a)/(b-a),0,1);return t*t*(3-2*t);};
  function zone(id,name,color,type){
    const root=new THREE.Group();root.name=name;scene.add(root);dynamicRoots.push(root);
    const featured=type===3||type===4, tuned=!featured&&type!==1, dynamicGlow=type===2||type===6||type===7;
    const z={id,name,type,color,root,on:true,level:1,age:10,opening:1,materials:[],cache:new Map(),lights:[],plants:[],uniforms:{uAge:{value:10},uOpen:{value:1},uWind:{value:0},uTime:{value:0},uGesture:{value:1},uWoken:{value:0}}};
    if(featured){z.uniforms.uGlance={value:0};z.uniforms.uPinch={value:new THREE.Vector2()};}
    z.material=source=>{
      if(z.cache.has(source))return z.cache.get(source);
      const m=source.clone();z.materials.push({m,base:m.emissiveIntensity||0});z.cache.set(source,m);
      m.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,z.uniforms);
        const gesture=tuned?`attribute vec4 aAccent;uniform float uGesture,uWoken;
          float beat(float t,float a,float b,float c){return smoothstep(a,b,t)*(1.-smoothstep(b,c,t));}`:'';
        const voice=dynamicGlow?'varying float vBotanicalGlow;':'';
        if(dynamicGlow){shader.fragmentShader=voice+'\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vBotanicalGlow;');}
        shader.vertexShader=`${gesture}${voice} attribute vec4 aPlant;attribute vec4 aHead;attribute vec4 aAxis;uniform float uAge,uOpen,uWind,uTime;${featured?'attribute vec4 aCue;uniform float uGlance;uniform vec2 uPinch;':''}\n`+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          float localAge=max(0.,uAge-aAxis.w);float unfurl=smoothstep(0.,${type===0?'1.8':type===1?'1.25':type===2?'2.1':'2.4'},localAge)*uOpen;
          vec3 headDelta=transformed-aHead.xyz;vec3 axis=normalize(aAxis.xyz);float along=dot(headDelta,axis);vec3 radial=headDelta-axis*along;
          ${type===0?`transformed-=radial*(1.-unfurl)*aHead.w*.72;transformed-=axis*(1.-unfurl)*aHead.w*.09;`:type===1?`transformed-=radial*(1.-unfurl)*aHead.w*.2;transformed.y-=(1.-unfurl)*max(0.,position.y-aPlant.y)*.12;`:type===5?`float curl=(1.-unfurl)*aHead.w;transformed.x-=headDelta.x*curl*.25;transformed.z-=headDelta.z*curl*.25;transformed.y+=length(radial)*curl*.14;`:type===6?`transformed-=radial*(1.-unfurl)*aHead.w*.12;`:type===7?`float curl=(1.-unfurl)*aHead.w;transformed-=radial*curl*.65;transformed.y-=curl*.14;`:type===2||type===4?`float nod=sin(unfurl*3.14159)*.27*aHead.w;vec2 nodded=mat2(cos(nod),-sin(nod),sin(nod),cos(nod))*headDelta.xy;transformed.xy+=nodded-headDelta.xy;transformed-=radial*(1.-unfurl)*aHead.w*.38;`:`transformed-=radial*(1.-unfurl)*aHead.w*.62;transformed.y+=(1.-unfurl)*length(radial)*aHead.w*.65;`}
          ${type===3?'if(aCue.w>3.5){transformed-=headDelta*(1.-smoothstep(.20,.76,uGlance)*unfurl);}else{transformed+=aCue.xyz*uGlance*.060*unfurl;}':type===4?'if(aCue.w>1.5){float pinch=aCue.w<2.5?uPinch.x:uPinch.y;transformed-= (radial*.17+axis*along*.10)*pinch*unfurl;}':''}
          ${tuned?`// Small one-shots, either after a manual wake or on the initial scene clock.
          float eventAge=uWoken>.5?localAge-1.95-aAccent.y:uTime-aAccent.z;
          float move=uGesture*aAccent.x*beat(eventAge,0.,.54,1.65)*unfurl;
          ${type===0?'float tilt=.22*move;transformed.xy+=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*headDelta.xy-headDelta.xy;':
            type===2?'float tilt=.24*move;transformed.xy+=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*headDelta.xy-headDelta.xy;vBotanicalGlow=.84+ .38*aAccent.w+1.20*uGesture*aAccent.x*beat(eventAge,.64,1.12,2.20)*unfurl;':
            type===5?'transformed+=move*clamp((.09-length(radial))*13.,0.,1.)*vec3(.045*cos(aPlant.w),.13,.045*sin(aPlant.w));':
            type===6?'vBotanicalGlow=aAccent.w+(1.04*uGesture*aAccent.x*beat(eventAge,0.,.26,.76)*unfurl);':
            `float quiver=(sin(eventAge*15.)*.026+ .042)*move;transformed.x+=quiver*min(1.,length(headDelta)*2.8);transformed.z-=quiver*.56;vBotanicalGlow=aAccent.w+.55*move;`}`:''}
          float height=${type===4||type===7?'abs(transformed.y-aPlant.y)':'max(0.,transformed.y-aPlant.y)'};float phase=aPlant.w;
          float breeze=(sin(uTime*.85+phase)+.32*sin(uTime*1.37+phase*1.7))*uWind*unfurl;
          ${type===3?'transformed.y+=breeze*.014;':type===4||type===7?`float bend=clamp(height*3.,0.,1.)*${type===7?'.042':'.12'};transformed.x+=breeze*bend;transformed.z+=cos(uTime*.72+phase)*uWind*unfurl*bend*.5;`:`float bend=min(height*height,3.5)*${type===1?'.012':'.045'};transformed.x+=breeze*bend;transformed.z+=cos(uTime*.72+phase)*uWind*unfurl*bend*.5;`}
        `);
      };
      m.customProgramCacheKey=()=>`botanical-v5-${type}`;return m;
    };
    function addLight(position,intensity,reach,tint){
      const l=new THREE.PointLight(tint,intensity,reach,2);l.position.copy(position);scene.add(l);
      const entry={l,base:intensity};z.lights.push(entry);return entry;
    }
    z.bounce=(x,zPos,radius,energy)=>bounce.deposit(z,x,zPos,radius,energy);
    // Short-range, unshadowed bounce at an actual flower, not a lamp at the bed floor.
    z.spill=(head,offset,intensity,reach,tint=color)=>{
      head.updateWorldMatrix(true,false);
      const entry=addLight(head.localToWorld(offset),intensity,reach,tint);
      entry.source=head;entry.l.name=`${name}: local spill`;
      return entry;
    };
    zones.push(z);return z;
  }
  const blue=zone('trumpets','Moon trumpets','#72c9d4',0),fungi=zone('mushrooms','Velvet mushrooms','#b7a1d0',1),ember=zone('embers','Ember bells','#d9ac79',2),lilies=zone('lilies','Water-mirror flowers','#add5cb',3),canopy=zone('canopy','Heartbeat flowers','#c9a4c2',4),ferns=zone('ferns','Silver fiddleheads','#9dceba',5),spirals=zone('spirals','Spiral lantern vines','#becd9d',6),scarlet=zone('scarlet','Scarlet lantern tree','#ce8b70',7);
  const bounce=createBotanicalBounce(zones);
  for(const key of ['moss','moss2','leaf','leaf2','stone','stone2'])if(M[key])bounce.receive(M[key]);
  const stemMat=mat('#526f68'),veinMat=mat('#77928a'),rootMat=mat('#475b56');
  const cyan=mat('#336773',{emissive:'#54adbd',emissiveIntensity:.48,side:THREE.BackSide});
  const blueRim=mat('#699ea8',{emissive:'#5caab6',emissiveIntensity:.045,side:THREE.DoubleSide}),blueHeart=mat('#d9fcff',{emissive:'#92f1fa',emissiveIntensity:1.10});
  const bellGlowData=new Uint8Array(2*32*4);for(let y=0;y<32;y++)for(let x=0;x<2;x++){const i=(y*2+x)*4,t=y/31,v=Math.round(255*(.07+.93*Math.sin(t*Math.PI*.92)**2.2));bellGlowData.set([v,v,v,255],i);}
  const bellGlow=new THREE.DataTexture(bellGlowData,2,32);bellGlow.magFilter=bellGlow.minFilter=THREE.LinearFilter;bellGlow.needsUpdate=true;
  const podGlowData=new Uint8Array(2*32*4);for(let y=0;y<32;y++)for(let x=0;x<2;x++){const i=(y*2+x)*4,t=y/31,v=Math.round(255*(.14+.86*Math.sin(t*Math.PI)**1.2));podGlowData.set([v,v,v,255],i);}
  const podGlow=new THREE.DataTexture(podGlowData,2,32);podGlow.magFilter=podGlow.minFilter=THREE.LinearFilter;podGlow.needsUpdate=true;
  const orange=mat('#b88853',{emissive:'#efb66a',emissiveMap:bellGlow,emissiveIntensity:.39,side:THREE.DoubleSide}),orangeCore=mat('#f0dbab',{emissive:'#ffe5ae',emissiveIntensity:.57});
  const bellRim=mat('#edd19a',{emissive:'#ffdf9c',emissiveIntensity:.22}),bellVein=mat('#ceac75',{emissive:'#f3ce8d',emissiveIntensity:.09});
  function plant(z,x,y,zPos,scale=1,delay=0,phase=rand(0,TAU)){const g=new THREE.Group();g.position.set(x,y,zPos);g.scale.setScalar(scale);z.root.add(g);const p={g,base:V(x,y,zPos),phase,delay,emitters:[]};z.plants.push(p);return p;}
  function head(p,position,rotation=V()){const h=new THREE.Group();h.position.copy(position);h.rotation.set(rotation.x,rotation.y,rotation.z);p.g.add(h);p.emitters.push(h);return h;}
  function mark(h){h.traverse(o=>{if(o.isMesh)o.userData.flowerHead=h;});}
  function taper(parent,material,points,r=.05,end=.012,segments=14){
    const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),segments,r,6,false),a=geo.attributes.position;
    const curve=new THREE.CatmullRomCurve3(points);for(let i=0;i<=segments;i++){const center=curve.getPointAt(i/segments),s=1+(end/r-1)*(i/segments);for(let j=0;j<=6;j++){const k=i*7+j;a.setXYZ(k,center.x+(a.getX(k)-center.x)*s,center.y+(a.getY(k)-center.y)*s,center.z+(a.getZ(k)-center.z)*s);}}geo.computeVertexNormals();return mesh(geo,material,parent);
  }
  function veinedLeaf(g,z,start,end,width){leaf(g,start,end,width,z.material(stemMat));line(g,z.material(veinMat),[start,start.clone().lerp(end,.5).add(V(0,.17,0)),end],.009,6);}
  // Soil is a continuous sculpted surface. The same height function anchors
  // every stalk and piece of mulch, so roots sit in the earth after batching.
  const grain=new Uint8Array(64*64*4);for(let i=0;i<grain.length;i+=4){const c=rand(65,210);grain[i]=grain[i+1]=grain[i+2]=c;grain[i+3]=255;}
  const earthGrain=new THREE.DataTexture(grain,64,64);earthGrain.wrapS=earthGrain.wrapT=THREE.RepeatWrapping;earthGrain.repeat.set(7,7);earthGrain.needsUpdate=true;
  const earthMat=bounce.receive(mat('#ffffff',{vertexColors:true,bumpMap:earthGrain,bumpScale:.075,roughness:1}));
  const bedStone=mat('#4e514a'),bedStoneLight=mat('#616252'),mulch=mat('#6e5753'),earthClod=mat('#54474d'),moss=mat('#60836a'),underLeaf=mat('#456556'),underTip=mat('#809c73');
  const fungalStone=mat('#666171'),fungalStoneLight=mat('#827471');
  [bedStone,bedStoneLight,fungalStone,fungalStoneLight,mulch,earthClod,moss,underLeaf,underTip].forEach(bounce.receive);
  const soilSurfaces=[],bedEdging=[],fungalUnderplant=[];
  const sceneRandom=random,sceneRand=rand;
  const bedLoam=new THREE.Color('#594951'),bedMoss=new THREE.Color('#556d58'),bedTint=new THREE.Color();
  let newSoilSeed=39679;
  const soilRandom=()=>{newSoilSeed=(Math.imul(newSoilSeed,1664525)+1013904223)>>>0;return newSoilSeed/4294967296;};
  for(const [index,b] of bedPlans.entries()){
    const random=index<10?sceneRandom:soilRandom,rand=index<10?sceneRand:(a,b)=>a+(b-a)*soilRandom();
    const {x,z,rx,rz,type}=b,rings=10,sides=b.outline?128:64,pos=[],uv=[],colors=[],idx=[];
    for(let row=0;row<=rings;row++)for(let i=0;i<=sides;i++){
      const r=row/rings,a=i/sides*TAU,p=bedPoint(b,a,r),height=bedHeight(b,p.x,p.z),shade=.82+.18*Math.sin(p.x*2.1)*Math.cos(p.z*2.8)+.14*(1-r);
      const mossMix=smooth(.24,.77,.48+.29*Math.sin(p.x*1.81+p.z*.66)*Math.cos(p.z*2.41)+.13*r);
      bedTint.copy(bedLoam).lerp(bedMoss,mossMix).multiplyScalar(shade);
      pos.push(p.x,height,p.z);uv.push((p.x-x)/(rx*2)+.5,(p.z-z)/(rz*2)+.5);colors.push(bedTint.r,bedTint.g,bedTint.b);
      if(row<rings&&i<sides){const n=row*(sides+1)+i;idx.push(n,n+1,n+sides+1,n+1,n+sides+2,n+sides+1);}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
    const surface=mesh(geo,earthMat,scene);surface.name=`Raised soil: ${b.id}`;soilSurfaces.push(surface);
    // One quiet border vocabulary: partly buried, weathered fieldstones with
    // moss joining the seams. Size and planting vary, rather than fence props.
    const count=type===1&&b.outline?43:Math.ceil(Math.PI*(rx+rz)/.38);
    for(let i=0;i<count;i++){
      const a=i/count*TAU,p=bedPoint(b,a),h=rand(.1,.18),stone=ball(scene,b.outline?(i%4?fungalStone:fungalStoneLight):(i%4?bedStone:bedStoneLight),p.x,.13,p.z,rand(.23,.31),h,rand(.14,.2));stone.rotation.y=(b.outline?Math.atan2(-(bedPoint(b,a+.01).z-p.z),bedPoint(b,a+.01).x-p.x):-a)+rand(-.25,.25);stone.rotation.z=rand(-.13,.13);bedEdging.push({x:p.x,z:p.z,r:Math.max(stone.scale.x,stone.scale.z)});
      if(i%2===0){const q=bedPoint(b,a,.98);ball(scene,moss,q.x,.2,q.z,.21,.055,.15);}
      if(i%7===0){const q=bedPoint(b,a,.88),end=bedPoint(b,a+.14,.69);line(scene,rootMat,[V(p.x,.21,p.z),V(q.x,bedHeight(b,q.x,q.z)+.025,q.z),V(end.x,bedHeight(b,end.x,end.z)+.015,end.z)],.018,6);}
    }
    const scatter=Math.round(rx*rz*32);
    for(let i=0;i<scatter;i++){
      const a=i*2.39996,r=Math.sqrt(random())*.94,p=bedPoint(b,a,r),y=bedHeight(b,p.x,p.z);
      if(i%3===0){const chip=box(scene,mulch,p.x,y+.015,p.z,rand(.035,.1),.022,rand(.025,.055));chip.rotation.y=a;chip.rotation.z=rand(-.2,.2);}
      else ball(scene,i%5?earthClod:bedStone,p.x,y+.015,p.z,rand(.025,.065),rand(.02,.04),rand(.02,.05));
    }
    // Basal planting follows the bed rather than leaving a bare oval of dirt.
    // Ferns and broad leaves fill the lower layer beneath the luminous heads.
    const shoots=Math.round(rx*rz*12);
    for(let i=0;i<shoots;i++){
      const a=i*2.39996,r=Math.sqrt((i+.5)/shoots)*.94,p=bedPoint(b,a,r),y=bedHeight(b,p.x,p.z);
      if(inHouse(p.x,p.z,.3)||isPath(p.x,p.z,.4))continue;
      const patchStart=scene.children.length;
      if(i%4===0)ball(scene,moss,p.x,y-.025,p.z,.24,.07,.18);
      for(let k=0;k<3;k++){const theta=a+k*2.1,h=rand(.15,.34),reach=rand(.18,.34);leaf(scene,V(p.x,y-.015,p.z),V(p.x+Math.cos(theta)*reach,y+h,p.z+Math.sin(theta)*reach),type===1?.065:.085,i%4?underLeaf:underTip);}
      if(type===1&&i%6===0){const end=V(p.x+Math.cos(a)*.42,y+.43,p.z+Math.sin(a)*.42);line(scene,underTip,[V(p.x,y,p.z),end],.009,4);for(let k=1;k<5;k++){const q=V(p.x,y,p.z).lerp(end,k/5);for(const s of [-1,1])leaf(scene,q,q.clone().add(V(Math.sin(a)*.14*s,.06,-Math.cos(a)*.14*s)),.04,underLeaf);}}
      if(type===1)fungalUnderplant.push({...p,meshes:scene.children.slice(patchStart)});
    }
  }
  function allowed(b,x,z,margin=.42){const p=bedLocal(b,x,z);return (p.x/(b.rx-margin))**2+(p.z/(b.rz-margin))**2<1&&!isPath(x,z,.55)&&!inHouse(x,z,.6)&&!inRestArea(x,z,.1);}

  // Trumpets emerge from a basal rosette in groups of three to five. Their
  // stems taper, carry alternating leaves and end in a five-lobed corolla.
  const trumpetPos=[],trumpetIdx=[],throat=[];
  const trumpetRadius=(t,a)=>(.048+t**2.4*.32)*(1+t**6*.16*Math.cos(a*5));
  const pollenGrain=new THREE.IcosahedronGeometry(1,0),starRay=new THREE.OctahedronGeometry(1);
  const pollenSilver=blue.material(mat('#c7eaed',{emissive:'#b4f0f5',emissiveIntensity:.65,roughness:.66}));
  const starSilver=blue.material(mat('#e6fbff',{emissive:'#d2fafb',emissiveIntensity:1.84,roughness:.58}));
  for(let i=0;i<=13;i++){const t=i/13;for(let j=0;j<=30;j++){const a=j/30*TAU,r=trumpetRadius(t,a);trumpetPos.push(Math.cos(a)*r,t*.66+t**7*.045*Math.cos(a*5),Math.sin(a)*r);if(i<13&&j<30){const n=i*31+j;trumpetIdx.push(n,n+31,n+1,n+1,n+31,n+32);}}}
  // A trace of the inner teal glow bleeds through the matte outer silk.
  const mouthMask=new Uint8Array(2*32*4);
  for(let i=0;i<32;i++)for(let j=0;j<2;j++){const v=Math.round(255*Math.exp(-((i/31-.29)**2)/.053));mouthMask.set([v,v,v,255],(i*2+j)*4);}
  cyan.emissiveMap=new THREE.DataTexture(mouthMask,2,32);cyan.emissiveMap.minFilter=cyan.emissiveMap.magFilter=THREE.LinearFilter;cyan.emissiveMap.needsUpdate=true;
  for(let i=0;i<=13;i++)for(let j=0;j<=30;j++)throat.push(j/30,i/13);
  const trumpetGeo=new THREE.BufferGeometry();trumpetGeo.setAttribute('uv',new THREE.Float32BufferAttribute(throat,2));trumpetGeo.setAttribute('position',new THREE.Float32BufferAttribute(trumpetPos,3));trumpetGeo.setIndex(trumpetIdx);trumpetGeo.computeVertexNormals();
  const trumpetOutside=mat('#35535e',{roughness:.95,side:THREE.FrontSide,emissive:'#54adbd',emissiveMap:cyan.emissiveMap,emissiveIntensity:.14});
  const clumps=[],trumpetSources=[],mushroomSources=[],bellSources=[],fernSources=[];
  for(const [id,families,count] of [['blue-front',10,4],['blue-back',5,4],['woodland',3,3],['rear-theatre-trumpets',4,3],['rear-circus-trumpets',3,3]]){
    const b=bedPlans.find(b=>b.id===id);for(let i=0;i<families;i++){const a=i*2.39996,p=bedPoint(b,a,Math.sqrt((i+.4)/families)*.65);clumps.push({b,cx:p.x,cz:p.z,count});}
  }
  let work=0;
  for(const {b,cx,cz,count} of clumps)for(let i=0;i<count;i++){
    if(++work%12===0)yield;
    const rear=b.id.startsWith('rear-'),rand=rear?(a,b)=>a+(b-a)*soilRandom():sceneRand;
    const a=i/count*TAU+rand(-.2,.2),r=i===0?0:rand(.22,.36)*(rear?.60:1),h=rand(1.65,2.6),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
    if(!allowed(b,x,z,rear?.13:.35))continue;
    const reach=rear?.40:.42;if(rear&&(!fitsGardenPocket(x,z,reach)||b.id==='rear-theatre-trumpets'&&z>-8.44))continue;
    groundPlants.push({id:'trumpet',x,z,r:reach,bed:b.id});
    const scale=rand(.77,1.06)*(rear?.65:1),delay=(blue.plants.length%36)*.032;
    const p=rear?plant(blue,x,bedHeight(b,x,z)-.025,z,scale,delay,i*2.39996+cx):plant(blue,x,bedHeight(b,x,z)-.025,z,scale,delay),g=p.g,bend=rand(-.22,.22);
    taper(g,blue.material(stemMat),[V(),V(-bend,.4,0),V(bend,h*.75,.04),V(bend,h,.08)],.058,.027,16);
    for(let k=0;k<4;k++){const a=k*2.4;veinedLeaf(g,blue,V(0,.1,0),V(Math.cos(a)*.5,.28,Math.sin(a)*.5),.12);}
    for(let k=0;k<3;k++){const a=k*2.45,base=V(bend*.3,.45+k*.36,.02);veinedLeaf(g,blue,base,base.clone().add(V(Math.cos(a)*.6,.3,Math.sin(a)*.4)),.13);ball(g,blue.material(veinMat),base.x,base.y,base.z,.065,.035,.06);}
    const hRoot=head(p,V(bend,h,.08),V(.2,rand(0,TAU),rand(-.3,.3)));mesh(trumpetGeo,blue.material(cyan),hRoot);mesh(trumpetGeo,blue.material(trumpetOutside),hRoot);
    const n=blue.plants.length;
    if(b.id==='blue-front'&&n%5===1)hRoot.userData.accent=[1,n*.047,5.5+n*.36,0];
    if(i===0&&!rear)trumpetSources.push(hRoot);
    blue.bounce(x,z,1.27,.157*p.g.scale.x);
    const rim=[];for(let j=0;j<=40;j++){const a=j/40*TAU,r=.368*(1+.16*Math.cos(a*5));rim.push(V(Math.cos(a)*r,.66+.045*Math.cos(a*5),Math.sin(a)*r));}line(hRoot,blue.material(blueRim),rim,.011,40);
    for(let j=0;j<5;j++){const a=j/5*TAU;line(hRoot,blue.material(veinMat),[V(Math.cos(a)*.05,.08,Math.sin(a)*.05),V(Math.cos(a)*.1,.4,Math.sin(a)*.1),V(Math.cos(a)*.36,.68,Math.sin(a)*.36)],.006,10);}
    ball(hRoot,blue.material(blueHeart),0,.18,0,.05,.08,.05);
    for(let s=0;s<5;s++){const sa=s/5*TAU;line(hRoot,blue.material(blueHeart),[V(0,.12,0),V(Math.cos(sa)*.035,.32,Math.sin(sa)*.035)],.0035,5);ball(hRoot,blue.material(blueHeart),Math.cos(sa)*.035,.33,Math.sin(sa)*.035,.016,.016,.016);}
    // Constellations sit inside the corolla and unfold with the petals.
    for(let k=0;k<10;k++){
      const angle=k*2.39996+n*.91,t=.38+.57*((k*.618+n*.173)%1),r=trumpetRadius(t,angle)-.010;
      const star=V(Math.cos(angle)*r,t*.66+t**7*.045*Math.cos(angle*5),Math.sin(angle)*r);
      const fleck=mesh(pollenGrain,pollenSilver,hRoot,...star.toArray());fleck.name='Trumpet constellation grain';
      fleck.scale.setScalar(.008+(k%4)*.002);fleck.castShadow=false;
      if((k===2&&n%3===0)||(k===7&&n%11===0)){
        const motif=new THREE.Group();motif.position.copy(star).add(V(-.008*Math.cos(angle),.005,-.008*Math.sin(angle)));motif.rotation.y=-angle;
        hRoot.add(motif);
        for(const vertical of [true,false]){
          const ray=mesh(starRay,starSilver,motif);ray.name='Trumpet four-point star';
          ray.scale.set(vertical?.006:.018,vertical?.031:.005,.005);ray.castShadow=false;
        }
      }
    }
    mark(hRoot);
  }
  addSpacedSpills(blue,trumpetSources,V(.10,.49,.07),{count:4,spacing:1.65,intensity:.20,reach:1.12,tint:'#82dae4'});
  // Real accent lights are attached to a few dominant heads. A generous first
  // half of the falloff reaches a neighbor, but the cutoff stays inside the bed.
  function addSpacedSpills(zone,sources,offset,{count,spacing,intensity,reach,tint}){
    const placed=[];
    for(const h of sources){
      const contact=h.getWorldPosition(V());
      if(placed.some(p=>p.distanceTo(contact)<spacing))continue;
      zone.spill(h,offset.clone(),intensity,reach,tint);placed.push(contact);
      if(placed.length===count)break;
    }
  }

  // Pack two canopy tiers rather than shrinking each rejected plant to a pin.
  // The rim, plan and every rooted stalk refer to the same sculpted contour.
  const mushroomSculptor=createMushroomSculptor({mat,mesh,line,rod,V,zone:fungi}),mushroomPlacements=[];
  function addMushroom(p,i){
    const {x,z,y,scale,h,bend,stage,r,id,form,heading,tilt,spread}=p;
    const planted=plant(fungi,x,y,z,scale,0,i*2.39996+x-z),cap=head(planted,V(bend,h,0),V(0,0,tilt));
    planted.g.rotation.y=heading;
    cap.scale.set(spread,1,spread);
    mushroomSculptor.build({g:planted.g,head:cap,height:h,bend,stage,seed:i*1.71,form});mark(cap);
    if(stage<=1)mushroomSources.push({h:cap,id,lift:scale*h});
    fungi.bounce(x,z,.52+scale*.61,(stage===0?.39:stage===1?.29:.18)*(.35+.65*scale));
    mushroomPlacements.push(p);groundPlants.push({id:'mushroom',x,z,r:r+scale*bend,baseRadius:p.baseRadius,bed:id});
  }
  function fitsMushroom(p,b){
    if(!fitsGardenPocket(p.capX,p.capZ,p.r)||bedRadiusAt(b,p.x,p.z,-p.baseRadius)>.99)return false;
    // Test the swept cap about its displaced center, not about the root.
    for(let i=0;i<24;i++){
      const a=i/24*TAU;
      if(bedRadiusAt(b,p.capX+Math.cos(a)*p.r,p.capZ+Math.sin(a)*p.r)>.995)return false;
    }
    return mushroomPlacements.every(q=>{
      if(Math.hypot(p.x-q.x,p.z-q.z)<p.baseRadius+q.baseRadius+.03)return false;
      const d=Math.hypot(p.capX-q.capX,p.capZ-q.capZ);
      if(d>p.r+q.r+.014)return true;
      const gap=(lower,upper)=>lower.top+.029<upper.bottom&&
        lower.top*.88+lower.y*.12+.025<upper.bottom*.88+upper.y*.12&&
        Math.hypot(lower.capX-upper.stalkX,lower.capZ-upper.stalkZ)>=lower.r+upper.stalk+.019;
      return gap(p,q)||gap(q,p);
    });
  }
  // Fix each bed's starting seed so thinning the main bed doesn't reshuffle the others.
  for(const [id,quotas,size,seed] of [['fungi',[4,12,0],1,0],['rear-velvet',[1,6,0],.89,19],['chair-velvet',[0,4,1],.72,23],['rear-palace-velvet',[0,4,1],.78,28]]){
    const b=bedPlans.find(b=>b.id===id),main=id==='fungi';
    let i=seed;
    for(const [stage,limit] of quotas.entries())for(let slot=0;slot<limit;slot++){
      const hero=main&&stage===0&&slot===0,companion=main&&stage===1,form=hero?'velvet':['parasol','bonnet','velvet'][(stage+slot)%3];
      const tall=stage===0||stage===1&&slot%3===1;
      const scale=hero?1.26:companion?.71+slot%4*.031:(stage===0?.87+slot*.034:stage===1?.60+slot%4*.039:.61)*size;
      const h=hero?1.44:stage===0?1.28+slot*.11:tall?1.39+slot%4*.084:stage===1?.64+slot%3*.12:.74;
      const bend=h*(.078+.075*(.5+.5*Math.sin(i*2.39996+.65))),heading=i*2.39996+.32*Math.sin(slot),tilt=-bend/h*.61;
      const capY=h*scale,sway=.012*Math.min((capY+.35*scale)**2,3.5)*1.5,stem=mushroomStemRadius(stage,i*1.71);
      // Replace the tiny fillers with wider, stockier companion crowns while
      // leaving the silhouette and scale of the large anchors alone.
      const spread=hero?1.32:companion?1.24+.07*(.5+.5*Math.sin(slot*2.4)):stage===0?(slot%2?1.23:1.18):stage===1?(tall?1.18:1.08+.064*(.5+.5*Math.sin(slot*2.4))):1.10;
      const capRadius=mushroomCapRadius[stage]*spread;
      const r=scale*(capRadius*1.073+.019)+sway,stalk=scale*(stem*1.4+bend*.5+.024)+sway;
      const dx=scale*bend*Math.cos(heading),dz=-scale*bend*Math.sin(heading);
      const envelopeY=capRadius*Math.sin(Math.abs(tilt))*scale;
      let best=null,score=-Infinity;
      for(let j=0;j<670;j++){
        const q=bedPoint(b,j*2.39996+slot*.37,Math.sqrt(j/670)*.97),y=bedHeight(b,q.x,q.z)-.02;
        const height=(stage===0?.28:stage===1?.40:.36)*(form==='parasol'?.76:form==='bonnet'?1.19:1);
        const p={...q,y,scale,h,bend,stage,r,id,form,hero,stalk,stem,heading,tilt,spread,capX:q.x+dx,capZ:q.z+dz,stalkX:q.x+dx*.5,stalkZ:q.z+dz*.5,baseRadius:scale*(stem*1.28+.016),bottom:y+capY-.09*scale-envelopeY,top:y+capY+(height+.048)*scale+envelopeY};
        if(!fitsMushroom(p,b))continue;
        const nearest=mushroomPlacements.filter(q=>q.id===id).reduce((d,q)=>Math.min(d,Math.hypot(p.capX-q.capX,p.capZ-q.capZ)-p.r-q.r),1);
        // Offset the hero from the middle. Other tall heads anchor the lobes;
        // medium heads gather around them but still leave little soil seams.
        const edge=bedRadiusAt(b,p.x,p.z),target=hero?Math.hypot(p.x-b.x+.28,p.z-b.z+.18):0;
        const rank=hero?-target:stage===0? -Math.abs(nearest-.095)-.18*Math.abs(edge-.43):
          -Math.abs(nearest+.071)-.13*Math.abs(edge-.56)+.036*Math.cos(j*2.39996+slot);
        if(rank>score){best=p;score=rank;}
      }
      if(best)addMushroom(best,i++);
      if(++work%9===0)yield;
    }
  }
  for(const patch of fungalUnderplant)if(mushroomPlacements.some(p=>Math.hypot(p.x-patch.x,p.z-patch.z)<p.baseRadius+.23))scene.remove(...patch.meshes);
  fungi.root.userData.mushrooms=mushroomPlacements;
  for(const [id,count,intensity,reach] of [['fungi',3,.42,1.42],['rear-velvet',1,.26,1.13],['chair-velvet',1,.22,.98],['rear-palace-velvet',1,.27,1.20]]){
    addSpacedSpills(fungi,mushroomSources.filter(s=>s.id===id&&s.lift>.37).sort((a,b)=>b.lift-a.lift).map(s=>s.h),V(.14,-.28,.08),{count,spacing:.88,intensity:intensity*.78,reach,tint:'#b899d9'});
  }

  // Bell plants grow as spaced branching sprays, with fine pedicels, sepals,
  // paired leaves and hanging flowers rather than disconnected orange bulbs.
  for(const [bedIndex,count] of [[3,25],[4,23],[5,7],[8,12],[12,6],[14,10],[16,14]]){
    yield;
    const b=bedPlans[bedIndex],fenceBed=b.id==='bells-fence',behind=bedIndex>=12&&!fenceBed;
    const rand=bedIndex>=12?(a,b)=>a+(b-a)*soilRandom():sceneRand;
    for(let i=0;i<count;i++){
      const a=i*2.39996,r=Math.sqrt((i+.6)/count)*.7,h=rand(1.3,2.15);
      // Fill the long, fenced-side pocket with staggered sprays, not an
      // expanded scatter over the outside violet border or the neighboring bed.
      const lane=i%2===0?-.18:.18,along=-1.03+Math.floor(i/2)*.34+(i%2?.085:0);
      const {x,z}=fenceBed?{x:b.x+lane*Math.cos(b.rotation)-along*Math.sin(b.rotation),z:b.z+lane*Math.sin(b.rotation)+along*Math.cos(b.rotation)}:
        {x:b.x+Math.cos(a)*b.rx*r,z:b.z+Math.sin(a)*b.rz*r};
      if(!allowed(bedPlans[bedIndex],x,z,(bedIndex===8||fenceBed)?.15:behind?.13:.45)||bedIndex===14&&!fitsGardenPocket(x,z,.44))continue;groundPlants.push({id:'bell',x,z,r:fenceBed?.34:behind?.44:.55,bed:b.id});
      const p=plant(ember,x,bedHeight(bedPlans[bedIndex],x,z)-.02,z,rand(.72,1.03)*(fenceBed?.59:behind?.62:1),(ember.plants.length%32)*.04,behind?i*2.39996:rand(0,TAU)),g=p.g;
      if(fenceBed)g.rotation.y=b.rotation*-1+i%2*Math.PI+.3*Math.sin(i*2.4);
      ember.bounce(x,z,1.23,.169*p.g.scale.x);
      taper(g,ember.material(stemMat),[V(),V(.05,h*.4,0),V(-.08,h*.78,.02),V(.02,h,0)],.055,.018,16);
      for(let k=0;k<3;k++){
        const side=k%2?1:-1,base=V(0,h*(.35+k*.2),0),tip=base.clone().add(V(side*(.42+k*.08),.32,-.08+k*.09));
        taper(g,ember.material(stemMat),[base,base.clone().lerp(tip,.6).add(V(0,.12,0)),tip,tip.clone().add(V(.02,-.12,0))],.027,.012,11);
        for(const s of [-1,1])veinedLeaf(g,ember,base,base.clone().add(V(side*.3,.15,s*.28)),.09);
        const hRoot=head(p,tip.clone().add(V(.02,-.12,0)),V(0,k*1.2,.1*side));
        const n=ember.plants.length;
        if(k===2&&!fenceBed&&(behind||i%4===0))bellSources.push({h:hRoot,behind});
        hRoot.userData.accent=[(n+k*3)%6===0?1:0,((n*7+k*9)%23)*.059,6.4+((n*7+k*11)%44)*.23,.5+.40*Math.sin(n*2.4+k)];
        for(let k=0;k<5;k++){const a=k/5*TAU;leaf(hRoot,V(),V(Math.cos(a)*.14,-.13,Math.sin(a)*.14),.038,ember.material(stemMat));}
        const bellPos=[],bellUV=[],bellIdx=[];for(let row=0;row<=8;row++){const t=row/8;for(let c=0;c<=20;c++){const a=c/20*TAU,r=.045+.12*Math.sin(t*Math.PI*.7)+t**5*.045*Math.cos(a*5);bellPos.push(Math.cos(a)*r,-t*.39,Math.sin(a)*r);bellUV.push(c/20,t);if(row<8&&c<20){const n=row*21+c;bellIdx.push(n,n+21,n+1,n+1,n+21,n+22);}}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(bellPos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(bellUV,2));geo.setIndex(bellIdx);geo.computeVertexNormals();mesh(geo,ember.material(orange),hRoot);
        const rim=[];for(let k=0;k<=40;k++){const a=k/40*TAU,r=.045+.12*Math.sin(Math.PI*.7)+.045*Math.cos(a*5);rim.push(V(Math.cos(a)*r,-.391,Math.sin(a)*r));}line(hRoot,ember.material(bellRim),rim,.007,40);
        for(let k=0;k<5;k++){const a=k/5*TAU,vein=[];for(let j=1;j<=8;j++){const t=j/8,r=.047+.12*Math.sin(t*Math.PI*.7)+t**5*.045;vein.push(V(Math.cos(a)*r,-t*.39,Math.sin(a)*r));}line(hRoot,ember.material(bellVein),vein,.004,9);}
        for(let k=0;k<3;k++){const a=k/3*TAU;rod(hRoot,ember.material(orangeCore),[0,-.15,0],[Math.sin(a)*.04,-.43,Math.cos(a)*.04],.008);ball(hRoot,ember.material(orangeCore),Math.sin(a)*.04,-.43,Math.cos(a)*.04,.025);}mark(hRoot);
      }
    }
  }
  addSpacedSpills(ember,bellSources.filter(s=>!s.behind).map(s=>s.h),V(.10,-.53,.14),{count:3,spacing:2.5,intensity:.39,reach:1.58,tint:'#e7b782'});
  addSpacedSpills(ember,bellSources.filter(s=>s.behind).map(s=>s.h),V(.10,-.53,.14),{count:1,spacing:1,intensity:.25,reach:1.3,tint:'#d9a369'});

  // A low, non-luminous fringe lends depth without competing with the tall beds.
  const companionRoot=new THREE.Group();companionRoot.name='Woodland flower hems';scene.add(companionRoot);
  const companion=createStorybookBlooms({mat,mesh,ball,line,leaf,V}),companions=[];
  for(const [index,b] of bedPlans.entries()){
    const count=Math.ceil(Math.PI*(b.rx+b.rz)*2.7);
    for(let i=0;i<count;i++){
      const a=(i+.20*Math.sin(i*3.7))/count*TAU;
      if(Math.sin(a*3+index*2.2)<-.42)continue;
      const {x,z}=bedPoint(b,a,.76+.065*Math.cos(i*2.3)),s=.49+.19*(.5+.5*Math.sin(i*2.39996+index)),r=s*.22;
      if(!allowed(b,x,z,r)||bedRadiusAt(b,x,z,-r)>.975||groundPlants.some(p=>p.bed===b.id&&Math.hypot(x-p.x,z-p.z)<(p.baseRadius??p.r*.54)+r)||
        companions.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r+.05))continue;
      companion(companionRoot,x,z,s,Math.floor((i+index)/3)%3,a,bedHeight(b,x,z)-.012);
      companions.push({x,z,r,bed:b.id});
    }
  }

  // Woody skeletons are static. Only epiphytic leaves and luminous pendants
  // carry botanical attributes, anchored at their own short branch tips.
  const heartFlowers=createHeartFlowers({zone:canopy,plant,head,mark,mat,mesh,line,V});
  const treeSkeletons=[];
  const bark=mat('#60505c',{vertexColors:true,roughness:1,bumpScale:.052});
  const twigBark=mat('#615259',{roughness:1,bumpScale:.028});
  const barkRidge=mat('#806b70',{roughness:1}),lichen=mat('#6c7971',{roughness:1});
  const treeLeaves=[mat('#4a5f51',{emissive:'#627c68',emissiveIntensity:.07}),mat('#637365',{emissive:'#6b8a7b',emissiveIntensity:.07}),mat('#746858',{emissive:'#8c7270',emissiveIntensity:.06})];
  const leafRib=mat('#81907a',{emissive:'#7c927e',emissiveIntensity:.065});
  function sculptWood(parent,points,r,end,segments,phase){
    const trunk=taper(parent,bark,points,r,end,segments),curve=new THREE.CatmullRomCurve3(points),a=trunk.geometry.attributes.position,color=[];
    for(let i=0;i<=segments;i++){
      const t=i/segments,center=curve.getPointAt(t);
      for(let j=0;j<=6;j++){
        const k=i*7+j,w=1+.12*Math.sin((j%6)*TAU/3+phase+t*6)+.07*Math.cos(t*23+j%6);
        a.setXYZ(k,center.x+(a.getX(k)-center.x)*w,center.y+(a.getY(k)-center.y)*w,center.z+(a.getZ(k)-center.z)*w);
        const v=.84+.16*Math.sin((j%6)*2.3+phase+t*9);color.push(v,v*.97,v*.93);
      }
    }
    trunk.geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,3));trunk.geometry.computeVertexNormals();return curve;
  }
  for(const [treeIndex,[x,z,height]] of treePlans.entries()){
    yield;
    const h=height*(treeIndex===3?1.30:1.19);
    const g=new THREE.Group();g.name=`Fixed tree ${treeIndex+1}`;g.position.set(x,.1,z);scene.add(g);treeSkeletons.push(g);
    const drift=treeIndex%2?.38:-.31;
    canopy.bounce(x,z,1.65,.23);
    const trunk=sculptWood(g,[V(),V(drift*.3,h*.35,0),V(drift,h*.7,.1),V(drift+.18,h,.12),V(drift+.33,h+.15,.08)],treeIndex===3?.29:.25,.014,24,treeIndex);
    for(let j=0;j<5;j++){
      const a=j*2.39996+treeIndex,r=.37+(j%3)*.11;
      taper(g,twigBark,[V(0,.53,0),V(Math.cos(a)*.19,.16,Math.sin(a)*.19),V(Math.cos(a)*r,-.04,Math.sin(a)*r)],.078,.012,8);
    }
    for(let j=0;j<6;j++){
      const a=j*2.39996,t=.095+j*.107,p=trunk.getPointAt(t).add(V(Math.cos(a)*.153,0,Math.sin(a)*.153));
      const fleck=ball(g,j%3===0?lichen:barkRidge,p.x,p.y,p.z,.043,.086+(j%3)*.019,.031);fleck.rotation.z=.28*Math.sin(a);
    }
    const reach=treeIndex===3?1.47:1.12;
    let litBough=false;
    // Shingled clusters of dusky leaves fill the crown tip without hiding the pendants.
    for(let j=0;j<4;j++){
      const a=1.3+j*2.39996+treeIndex,base=trunk.getPointAt(.77+j*.058);
      const end=base.clone().add(V(Math.cos(a)*(.7-j*.09),.26+j*.065,Math.sin(a)*(.56-j*.055)));
      const shoot=new THREE.CatmullRomCurve3([base,base.clone().lerp(end,.52).add(V(0,.10,0)),end]);
      taper(g,twigBark,shoot.points,.026,.005,8);
      for(let k=0;k<6;k++){
        const start=shoot.getPoint(.24+k*.124),theta=a+(k%2?1:-1)*1.06,span=.37-.022*k;
        const blade=leaf(g,start,start.clone().add(V(Math.cos(theta)*span,.12,Math.sin(theta)*span)),.074,treeLeaves[(treeIndex+j+k)%3]);
        blade.name='Heartbeat crown leaf';blade.castShadow=false;
      }
    }
    for(let k=0;k<10;k++){
      const theta=k*2.39996,base=V(drift*.5,h*(.37+k*.047),.04);
      const lead=treeIndex===3&&(k===1||k===2);
      const tip=base.clone().add(V(Math.cos(theta)*reach,.55+(k%3)*.2,Math.sin(theta)*reach*.65));
      if(lead){tip.y-=k===1?.51:.67;tip.x-=.22;tip.z+=.13;}
      const join=trunk.getPointAt((base.y-.04)/(h+.15));
      const bough=sculptWood(g,[join,base.clone().lerp(tip,.29).add(V(0,.06,0)),base.clone().lerp(tip,.70).add(V(0,.13,.05*Math.sin(theta))),tip],.098,.021,12,theta);
      // Irregular forks and a few cool, matte leaf sprays. Open gaps keep the
      // pendants readable and preserve the existing silhouettes in both crops.
      const sprout=bough.getPointAt(.68),a0=theta+(k%2?.63:-.71);
      const twigEnd=sprout.clone().add(V(Math.cos(a0)*(.47+(k%3)*.11),.30+(k%4)*.10,Math.sin(a0)*.43));
      const sprig=new THREE.CatmullRomCurve3([sprout,sprout.clone().lerp(twigEnd,.48).add(V(0,.08,0)),twigEnd]);
      taper(g,twigBark,sprig.points,.028,.006,8);
      for(let j=0;j<6+(k%2);j++){
        const t=.19+j*.115,p=sprig.getPoint(t),a=a0+(j%2?1:-1)*(1.08+.16*Math.sin(j+k)),size=.34+.18*(.5+.5*Math.sin(k*1.7+j*2.21));
        const end=p.clone().add(V(Math.cos(a)*size,.075+size*.29,Math.sin(a)*size));
        const blade=leaf(g,p,end,.060+size*.12,treeLeaves[(k+j+treeIndex)%3]);blade.castShadow=false;
        line(g,leafRib,[p,p.clone().lerp(end,.5).add(V(0,.096,0)),end],.0038,5).userData.quality='full';
      }
      if(k%3!==1){
        const base=bough.getPointAt(.47),a=theta+(k%2?-1.03:1.12);
        const end=base.clone().add(V(Math.cos(a)*.69,.32,Math.sin(a)*.58));
        const fork=new THREE.CatmullRomCurve3([base,base.clone().lerp(end,.49).add(V(0,.065,0)),end]);
        taper(g,twigBark,fork.points,.024,.004,7);
        for(let j=0;j<5;j++){
          const start=fork.getPoint(.22+j*.17),angle=a+(j%2?1:-1)*1.04,span=.44-j*.036;
          leaf(g,start,start.clone().add(V(Math.cos(angle)*span,.075+j*.009,Math.sin(angle)*span)),.076,treeLeaves[(j+k)%3]).castShadow=false;
        }
      }
      for(let j=0;j<3;j++){
        const a=theta+j*2.1,anchor=tip.clone().add(V(Math.cos(a)*.17,(j-1)*.12,Math.sin(a)*.17));
        taper(g,twigBark,[tip,tip.clone().lerp(anchor,.5).add(V(0,.035,0)),anchor],.018,.007,6);
        // Preserve seeded variation of the surrounding garden even on bare twigs.
        const phase=rand(0,TAU),length=.2+rand(0,.24);
        const main=j===(k*2+treeIndex)%3, flowering=(k+2*treeIndex)%9!==8||treeIndex===3;
        const companion=j===(k*2+treeIndex+1)%3&&(k+treeIndex)%4!==3;
        if((main&&flowering)||companion){
          const bloom=heartFlowers.add(anchor.clone().add(g.position),{tree:treeIndex,branch:k,length:main?length:length*.64,phase,main,size:lead?1.16:1.35});
          if(main){
            const world=bloom.getWorldPosition(V());canopy.bounce(world.x,world.z,1.28,.065);
            if(!litBough&&!lead){canopy.spill(bloom,V(.075,-.33,.16),.22,1.30,'#f0a8ba');litBough=true;}
          }
        }else if((k+j+treeIndex)%3!==0){
          heartFlowers.add(anchor.clone().add(g.position),{tree:treeIndex,branch:k,length:length*.48,phase,bud:true,size:1.18});
        }
      }
    }
    // Root collar and a low planted ring give every tree a deliberate base.
    for(let i=0;i<18;i++){const a=i/18*TAU;ball(scene,M.moss2,x+Math.cos(a)*.62,.13,z+Math.sin(a)*.5,.15,.09,.12);}
  }

  yield;
  const scarletSkeleton=createScarletTree({scene,zone:scarlet,plant,head,mark,taper,M,mat,mesh,ball,line,leaf,rand,V});

  scarlet.bounce(scarletSkeleton.position.x,scarletSkeleton.position.z,2.10,.43);
  for(const [x,z,energy] of [[.68,.28,.15],[-.65,.35,.15],[.4,-.62,.12]])scarlet.bounce(scarletSkeleton.position.x+x,scarletSkeleton.position.z+z,1.22,energy);

  const silverLeaf=mat('#5d7c70',{emissive:'#9acdb9',emissiveIntensity:.055,side:THREE.DoubleSide}),silverVein=mat('#83968d',{emissive:'#b9e7d3',emissiveIntensity:.13}),silverSpine=mat('#9eafa8',{emissive:'#c3e7dc',emissiveIntensity:.48}),silverTip=mat('#b4c9bf',{emissive:'#c2e6d9',emissiveIntensity:.85});
  const fernBed=bedPlans.find(b=>b.id==='fern-front');
  const fernExtra=[[-3.42,8.70],[-3.09,9.03],[-2.76,9.36],[-2.32,9.58],[-1.99,9.91],[-2.43,10.24],[-1.77,10.35],[-2.87,10.57],[6.54,8.14],[7.26,8.36],[6.76,8.87],[6.27,9.52]];
  for(let i=0;i<42+fernExtra.length;i++){
    if(i%8===0)yield;
    const a=i*2.39996,extra=i>=42,q=extra?{x:fernExtra[i-42][0],z:fernExtra[i-42][1]}:bedPoint(fernBed,a,Math.sqrt((i+.4)/42)*.78);
    if(extra?(!fitsGardenPocket(q.x,q.z,.27)||inBed(q.x,q.z,.21)||groundPlants.some(p=>p.free&&Math.hypot(p.x-q.x,p.z-q.z)<p.r+.21)):!allowed(fernBed,q.x,q.z,.24))continue;
    const rand=extra?(a,b)=>a+(b-a)*soilRandom():sceneRand;
    const scale=extra?rand(.41,.49):rand(.8,1.15),y=extra?.106:bedHeight(fernBed,q.x,q.z)-.02;
    const p=extra?plant(ferns,q.x,y,q.z,scale,i*.055,a):plant(ferns,q.x,y,q.z,scale,i*.055);
    groundPlants.push({id:'fern',x:q.x,z:q.z,r:extra?.27:.38,free:extra,bed:extra?(q.x<0?'gate-fiddleheads':'reading-fiddleheads'):'fern-front'});
    ferns.bounce(q.x,q.z,.81,.16*p.g.scale.x);
    for(let f=0;f<5;f++){
      const angle=a+f*2.39996,h=rand(.55,.95),reach=rand(.38,.6),tip=V(Math.cos(angle)*reach,h,Math.sin(angle)*reach),frond=head(p,V());
      const curve=new THREE.CatmullRomCurve3([V(),V(Math.cos(angle)*reach*.3,h*.65,Math.sin(angle)*reach*.3),tip]);
      taper(frond,ferns.material(silverSpine),[V(),V(Math.cos(angle)*reach*.3,h*.65,Math.sin(angle)*reach*.3),tip],.018,.006,12);
      for(let k=1;k<=7;k++){
        const t=k/9,base=curve.getPoint(t),length=.19*Math.sin(t*Math.PI)+.035;
        for(const side of [-1,1]){const end=base.clone().add(V(-Math.sin(angle)*length*side,.055,Math.cos(angle)*length*side));leaf(frond,base,end,.034,ferns.material(silverLeaf));line(frond,ferns.material(silverVein),[base,end],.0045,3).userData.quality='full';}
      }
      mark(frond);
      const coil=head(p,tip),curl=[];coil.rotation.y=-angle;
      for(let k=0;k<=19;k++){const t=k/19,theta=t*TAU*1.2,r=.09*(1-t*.8);curl.push(V(r*Math.cos(theta),r*Math.sin(theta),0));}
      if(!extra&&i%7===0&&f===2){coil.userData.accent=[1,i*.031,8+i*.43,0];fernSources.push(coil);}
      line(coil,ferns.material(silverTip),curl,.010,20);mark(coil);
    }
  }
  addSpacedSpills(ferns,fernSources,V(.065,-.19,.09),{count:2,spacing:1.15,intensity:.31,reach:1.32});

  // A woody spiral armature supports paired narrow leaves and hanging pods.
  // The trunk stays fixed; only the short leafy shoots inherit the wind.
  const vineLeaf=mat('#4e6556'),vineEdge=mat('#97a784',{emissive:'#a4b78e',emissiveIntensity:.12}),pod=mat('#6b8a61',{emissive:'#d4e5ac',emissiveMap:podGlow,emissiveIntensity:.55}),podVein=mat('#84967b',{emissive:'#bdcea3',emissiveIntensity:.22});
  const spiralSkeletons=[];
  for(const [index,plan] of topiaryPlans.entries()){
    yield;
    const {x,z,h,width:r,shoots=64,narrow=1}=plan,g=new THREE.Group();g.position.set(x,.15,z);
    g.scale.set(narrow,1,narrow);g.name=plan.id;scene.add(g);spiralSkeletons.push(g);
    const pot=new THREE.CylinderGeometry(.4,.31,.43,12);
    mesh(plan.atDeckEdge?pot:wobble(pot,.018),mat('#51484b'),g,0,.21,0);
    mesh(new THREE.TorusGeometry(.4,.035,6,24),M.moss2,g,0,.43,0).rotation.x=Math.PI/2;
    if(plan.atDeckEdge){
      const glaze=mat('#736757',{roughness:.81});
      for(const [y,r] of [[.08,.33],[.34,.388]])mesh(new THREE.TorusGeometry(r,.018,6,30),glaze,g,0,y,0).rotation.x=Math.PI/2;
      mesh(new THREE.CylinderGeometry(.369,.369,.025,24),mat('#53443f'),g,0,.435,0);
    }
    taper(g,M.bark,[V(0,.4,0),V(.07,h*.5,.02),V(.03,h+.7,0)],.085,.022,16);
    spirals.bounce(x,z,1.46*narrow**.5,.40*narrow**.5);
    const points=[];for(let k=0;k<=100;k++){const t=k/100,a=t*TAU*2.35,rr=r*(1-t*.86);points.push(V(Math.cos(a)*rr,.55+t*h,Math.sin(a)*rr));}line(g,M.bark,points,.044,100);
    for(let k=0;k<shoots;k++){
      const t=k/shoots,a=t*TAU*2.35,base=points[Math.floor(t*100)],anchor=base.clone().add(V(Math.cos(a)*.07,.01,Math.sin(a)*.07));
      rod(g,M.bark,base.toArray(),anchor.toArray(),.013,.008,5);
      if(k%7===0)rod(g,M.bark,[0,base.y-.08,0],base.toArray(),.018,.009,5);
      const world=anchor.clone().multiply(g.scale).add(g.position);
      const p=plant(spirals,world.x,world.y,world.z,1,(k%18)*.065,plan.atDeckEdge?k*2.39996:undefined);
      p.g.scale.set(narrow,1,narrow);
      const shoot=head(p,V()),reach=.19+.035*Math.sin(k*1.7),tip=V(Math.cos(a)*reach,.08,Math.sin(a)*reach);
      rod(shoot,spirals.material(stemMat),[0,0,0],tip.toArray(),.011,.005,5);
      for(let tier=0;tier<3;tier++)for(const side of [-1,1]){
        const base=tip.clone().multiplyScalar(.17+tier*.29),span=(.17-tier*.025)*(1-.12*t),end=base.clone().add(V(-Math.sin(a)*span*side+Math.cos(a)*.07,.07+tier*.025,Math.cos(a)*span*side+Math.sin(a)*.07));
        leaf(shoot,base,end,.060-tier*.008,spirals.material(vineLeaf));line(shoot,spirals.material(vineEdge),[base,end],.0035,4).userData.quality='full';
      }
      if(k%5===0){const curl=[];for(let j=0;j<=15;j++){const u=j/15,theta=u*TAU*.95,rr=.055*(1-u*.8);curl.push(tip.clone().add(V(Math.cos(a)*(.045+rr*Math.cos(theta)),.04+rr*Math.sin(theta),Math.sin(a)*(.045+rr*Math.cos(theta)))));}line(shoot,spirals.material(vineEdge),curl,.006,16);}
      if(k%2===0){const end=tip.clone().add(V(.02,-.15,0));line(shoot,spirals.material(stemMat),[tip,end],.008,4);ball(shoot,spirals.material(pod),end.x,end.y-.045,end.z,.055,.11,.055);for(let j=0;j<4;j++){const a=j/4*TAU;line(shoot,spirals.material(podVein),[end.clone().add(V(0,.03,0)),end.clone().add(V(Math.cos(a)*.052,-.05,Math.sin(a)*.052)),end.clone().add(V(0,-.14,0))],.005,5).userData.quality='full';}}
      shoot.userData.accent=[index===1&&k>=18&&k<=34?1:0,k*.064,10+k*.13,.35+.60*(.5+.5*Math.cos(k*2.39996+index))];
      mark(shoot);
    }
    // A short collar of overlapping foliage roots the living spiral in its pot.
    for(let k=0;k<9;k++){
      const a=k*2.39996;leaf(g,V(Math.cos(a)*.12,.43,Math.sin(a)*.12),V(Math.cos(a)*.36,.60+(k%3)*.07,Math.sin(a)*.36),.09,vineLeaf);
    }
  }
  for(const [id,slot] of [['spiral-west',22],['spiral-east',22],['spiral-palace-steps',14]]){
    const index=topiaryPlans.findIndex(p=>p.id===id),plan=topiaryPlans[index];
    const offset=topiaryPlans.slice(0,index).reduce((sum,p)=>sum+(p.shoots??64),0);
    const shoot=spirals.plants[offset+slot].emitters[0],a=slot/(plan.shoots??64)*TAU*2.35;
    spirals.spill(shoot,V(Math.cos(a)*.20,-.16,Math.sin(a)*.20),plan.atDeckEdge?.23:.29,plan.atDeckEdge?1.05:1.33,'#c4d5a3');
  }

  yield;
  const basin=mesh(new THREE.CylinderGeometry(4.8,4.85,.27,72),mat('#14252c'),scene,0,.17,2.5);basin.scale.z=pond.rz/pond.rx;
  for(let i=0;i<80;i++){const a=i/80*TAU;const stone=mesh(wobble(new THREE.BoxGeometry(.39,.22,.28),.025),i%3===0?M.stone:M.stone2,scene,Math.cos(a)*4.86,.34,2.5+Math.sin(a)*3.58);stone.rotation.y=-a+Math.PI/2;}
  const fountainPositions=[[-1.5,4.78,.72],[1.5,4.78,.67]];
  const pondWater=createPondWater({scene,fountainPositions,rand,random,bounce}),waterUniforms=pondWater.uniforms;
  dynamicRoots.push(pondWater.water,pondWater.floating);
  const mirrorFlowers=createMirrorFlowers({zone:lilies,plant,head,mark,mat,mesh,box,ball,V});
  bounce.bake();
  // Retain the original floating-leaf random draw schedule so fixed fountain
  // and scenery seeds are unchanged. Actual planting uses the mirror flowers.
  const floatingExclusions=[];
  for(let row=0;row<7;row++)for(let col=0;col<12;col++){
    if((col+row)%2===0)continue;
    const z=[-.15,.5,1.15,3.7,4.3,4.9,5.45][row]+rand(-.07,.07),x=-3.85+col*.7+(row%2)*.2+rand(-.07,.07);
    if((x/4.25)**2+((z-2.5)/3.03)**2>1||fountainPositions.some(([fx,fz,s])=>Math.hypot(x-fx,z-fz)<s*1.08+.42))continue;
    floatingExclusions.push([x,z]);
  }
  for(const _ of floatingExclusions)for(let draw=0;draw<4;draw++)random();
  pondWater.decorate(floatingExclusions,mirrorClusters.flat());

  const bridge=createBridge({scene,M,mat,mesh,box,ball,line,rod,leaf,wobble,rand,V});

  // Smooth ribbed shells with a real open top, carved features, inset cut edges
  // and separate fitted lids. Both fountains stand clear of the bridge in plan.
  const swing=furniturePlans.find(p=>p.id==='swing');
  for(const [index,[x,z,size]] of fountainPositions.entries()){
    const id=index?'east':'west';
    // The carved face points along local +Z. Turn the body and fitted lid together.
    const rotation=id==='east'?Math.atan2(swing.x-x,swing.z-z):.27;
    const pumpkin=createPumpkin({scene,id,x,z,size,rotation,mat,mesh,ball,line,taper,leaf,V});
    const {lid,hydraulics}=pumpkin,motion=createFountainMotion({scene,lid,x,z,hydraulics,rand,random});
    dynamicRoots.push(lid,motion.group);
    fountains.push({id,on:true,level:1,x,z,size,motion,...pumpkin});
  }

  // Record one set of botanical pivots per source mesh; the batch writer
  // expands them directly into the final buffers, not into transient clones.
  yield;
  scene.updateMatrixWorld(true);
  const vertexConstants=new WeakMap(),zero=[0,0,0,0],pivot=V(),up=V();
  for(const z of zones)for(const p of z.plants){
    if(++work%48===0)yield;
    p.g.traverse(o=>{
      if(!o.isMesh)return;
      const h=o.userData.flowerHead,center=h?pivot.setFromMatrixPosition(h.matrixWorld):p.base;
      const axis=up.set(0,1,0);if(h)axis.transformDirection(h.matrixWorld);
      const constants={aPlant:[p.base.x,p.base.y,p.base.z,p.phase],aHead:[center.x,center.y,center.z,h?1:0],aAxis:[axis.x,axis.y,axis.z,p.delay]};
      if(z===lilies||z===canopy){
        const cue=h?.userData.flowerCue;constants.aCue=cue?[cue.x,cue.y,cue.z,cue.w]:zero;
      }
      if(z.type!==1&&z.type!==3&&z.type!==4)constants.aAccent=h?.userData.accent??p.g.userData.accent??zero;
      vertexConstants.set(o,constants);
    });
  }
  function setZone(id,on,animate=true,delay=0){const z=zones.find(z=>z.id===id);if(!z)return;const wasOn=z.on;if(on)z.uniforms.uWoken.value=1;z.on=on;z.sleep=null;if(!on&&animate){z.replay=null;z.sleep={age:0,opening:z.opening,level:z.level};}else if(on&&animate&&wasOn&&z.age>3.4){z.replay={age:0,from:z.age,delay};}else{z.replay=null;if(on){z.age=animate?-delay:10;if(animate)z.level=0;}}if(!animate){z.age=10;z.level=on?1:0;z.opening=on?1:0;}}
  // UI transitions run on their own clock; the pond and fountain only advance with motion.
  let waterInitialized=false,cueAge=null;
  const stopFlowerExchange=()=>{cueAge=null;};
  const startFlowerExchange=()=>{cueAge=0;};
  // Manual accents use zone age rather than the paused simulation clock.
  // 7.5 s covers the longest per-flower delay plus its one-shot gesture.
  const hasPendingWake=animate=>zones.some(z=>z.sleep||z.replay||
    Math.abs(z.level-(z.on?1:0))>1e-7||Math.abs(z.opening-(z.on?1:0))>1e-7||
    (animate&&z.on&&z.uniforms.uWoken.value&&z.age<7.5));
  const stillFlowers=flowerExchange(flowerExchangeDuration);
  const currentFlowerCue=()=>cueAge===null?stillFlowers:flowerExchange(cueAge);
  function update(delta,time,animate=true,motionDelta=delta){
    delta=THREE.MathUtils.clamp(Number.isFinite(delta)?delta:0,0,.2);
    for(const z of zones){
      z.age+=delta;if(z.replay){z.replay.age+=delta;z.age=z.replay.from;if(z.replay.age>=1.65){z.age=-z.replay.delay;z.replay=null;}}
      if(z.sleep){z.sleep.age+=delta;const e=smooth(0,2.65,z.sleep.age);z.opening=z.sleep.opening*(1-e);z.level=z.sleep.level*(1-smooth(.15,2.8,z.sleep.age));if(z.sleep.age>=2.8)z.sleep=null;}
      else{z.opening=THREE.MathUtils.damp(z.opening,z.on&&!z.replay?1:0,z.replay?2.1:4.5,delta);const duration=z.type===3?2.4:1.8;z.level=THREE.MathUtils.damp(z.level,z.on&&!z.replay?smooth(0,duration,z.age):0,z.replay?3.2:z.on?5:1.6,delta);}
      z.uniforms.uAge.value=animate?z.age:10;z.uniforms.uOpen.value=z.opening;z.uniforms.uWind.value=animate&&windEnabled?windStrength*z.opening:0;z.uniforms.uTime.value=time;z.uniforms.uGesture.value=animate?1:0;
      for(const {m,base} of z.materials)m.emissiveIntensity=base*z.level;
      for(const {l,base} of z.lights)l.intensity=base*z.level;
    }
    bounce.update();
    if(!animate)stopFlowerExchange();
    if(cueAge!==null&&motionDelta>0){cueAge+=Math.min(motionDelta,.2);if(cueAge>=flowerExchangeDuration)stopFlowerExchange();}
    const cue=currentFlowerCue();
    mirrorFlowers.setGlance(lilies.on?cue.glance:0);
    heartFlowers.setHearts(canopy.on?cue.hearts:stillFlowers.hearts);
    if(motionDelta>0||!waterInitialized){
      pondWater.update(time);
      for(let k=0;k<fountains.length;k++){
        const f=fountains[k],state=f.motion.update(motionDelta,time,f.on,flow);
        f.level=state.pressure;waterUniforms.uFountains.value.setComponent(k,f.level);
      }
      waterInitialized=true;
    }
  }
  return {vertexConstants,bounce,startFlowerExchange,stopFlowerExchange,dynamicRoots,beds,pond,zones,fountains,treeSkeletons,scarletSkeleton,spiralSkeletons,groundPlants,soilSurfaces,companions,update,setZone,setFountain:(id,on)=>{const f=fountains.find(f=>f.id===id);if(f)f.on=on;},wakeAll:(animate=true)=>zones.forEach((z,i)=>setZone(z.id,true,animate,i*.14)),
    setBridgeLightLevel:bridge.setLightLevel,
    setPumpkinLightLevel:level=>fountains.forEach(f=>f.setLight(level)),
    luminousLevel:()=>zones.reduce((n,z)=>n+z.level,0)/zones.length,
    setWaterLight:levels=>{pondWater.setLight(levels);fountains.forEach(f=>f.motion.setLight(waterUniforms.uIllumination.value));},
    hasPendingWake,get flowerCueAge(){return cueAge;},invalidateReflection:pondWater.invalidateReflection,
    setReflectionQuality:pondWater.setQuality,
    setReflectionEnabled:pondWater.setEnabled,
    waterSnapshot:pondWater.snapshot,waterPlantings:pondWater.plantings,bedEdging,
    setFlow:value=>flow=THREE.MathUtils.clamp(value,.2,1),setWind:(enabled,strength=windStrength)=>{windEnabled=enabled;windStrength=THREE.MathUtils.clamp(strength,0,1);},
    containsPond:(x,z,margin=0)=>(x/(pond.rx+margin))**2+((z-pond.z)/(pond.rz+margin))**2<1,
    counts:{trumpets:blue.plants.length,mushrooms:fungi.plants.length,embers:ember.plants.length,lilies:lilies.plants.length,canopy:canopy.plants.length,ferns:ferns.plants.length,spirals:spirals.plants.length,scarlet:scarlet.plants.length},
    clearance:Math.min(...fountains.map(({z,footprint})=>z-2.5-.97-footprint)),
    snapshot:()=>({spills:Object.fromEntries(zones.flatMap(z=>{
      const local=z.lights.filter(entry=>entry.source);
      return local.length?[[z.id,local.map(({l})=>+l.intensity.toFixed(3))]]:[];
    })),levels:zones.map(z=>+z.level.toFixed(2)),active:zones.map(z=>z.on&&z.age<3.4),sway:zones.map(z=>+(z.uniforms.uWind.value*z.opening).toFixed(2)),jets:fountains.map(f=>+f.level.toFixed(2)),flowerExchange:{time:cueAge===null?null:+cueAge.toFixed(2),glance:+lilies.uniforms.uGlance.value.toFixed(3),pinch:canopy.uniforms.uPinch.value.toArray().map(n=>+n.toFixed(3)),hearts:canopy.on?currentFlowerCue().hearts.map(h=>+h.light.toFixed(3)):[0,0]}})};
}
