import * as THREE from 'three';
import {createFacadeOrnament} from './facade-ornament.js';
import {defaultAtmosphere} from './defaults.js';

// Visible fixtures give the front walls their own motivated, local warm light.
export function createFacadeDecor({roots,M,mat,mesh,box,ball,line,rod,leaf,V}){
  const iron=mat('#34333a',{metalness:.3,roughness:.8}),brass=mat('#a18b66',{metalness:.28,roughness:.7});
  const ivy=mat('#526650'),flower=mat('#b3a58b'),glass=mat('#eac798',{emissive:'#ffb16a',emissiveIntensity:1.8,roughness:.6});
  const lights=[],fixtures=[],accents=[];
  const ornaments=createFacadeOrnament({roots,mat,mesh,box,ball,line,rod,leaf,V});
  const ornamentState=ornaments.snapshot();
  const placements=[{front:1.84,x:2.04,y:4.35,power:14.5},{front:1.72,x:1.68,y:3.88,power:12.5},{front:1.68,x:1.40,y:4.18,power:11.5}];
  for(const [i,root] of roots.entries()){
    const plan=placements[i];
    for(const side of [-1,1]){
      const g=new THREE.Group();g.name='Moth wing wall lantern';g.position.set(side*plan.x,plan.y,plan.front);root.add(g);fixtures.push(g);
      const plate=mesh(new THREE.SphereGeometry(1,12,8),iron,g,0,0,.03);plate.scale.set(.10,.21,.045);
      line(g,brass,[V(0,-.10,.07),V(0,-.05,.22),V(0,.12,.38),V(0,.28,.36)],.024,12);
      const globe=mesh(new THREE.SphereGeometry(1,14,10),glass,g,0,.08,.38);globe.scale.set(.115,.18,.115);globe.castShadow=false;
      for(const y of [-.09,.25]){const rim=mesh(new THREE.TorusGeometry(.11,.017,5,16),brass,g,0,y,.38);rim.rotation.x=Math.PI/2;}
      mesh(new THREE.ConeGeometry(.17,.15,8),iron,g,0,.32,.38);
      for(let k=0;k<4;k++){const a=k/4*Math.PI*2;line(g,iron,[V(Math.cos(a)*.09,-.1,.38+Math.sin(a)*.09),V(Math.cos(a)*.13,.08,.38+Math.sin(a)*.13),V(Math.cos(a)*.09,.25,.38+Math.sin(a)*.09)],.012,8);}
      for(const wing of [-1,1])line(g,brass,[V(0,.40,.02),V(wing*.16,.54,.03),V(wing*.22,.45,.04),V(wing*.12,.33,.04),V(0,.40,.02)],.012,12);
      if(i>0){
        // Theatre fans and circus stars make the two smaller facades readable.
        if(i===1)for(let ray=0;ray<5;ray++){const a=Math.PI*.18+ray*Math.PI*.16;line(g,brass,[V(0,.38,.05),V(Math.cos(a)*.27,.38+Math.sin(a)*.26,.06),V(Math.cos(a)*.31,.38+Math.sin(a)*.30,.06)],.013,6);}
        else for(let ray=0;ray<8;ray++){const a=ray/8*Math.PI*2;rod(g,brass,[Math.cos(a)*.16,.43+Math.sin(a)*.16,.07],[Math.cos(a)*.24,.43+Math.sin(a)*.24,.07],.012,.004,4);}
      }
      const lamp=new THREE.SpotLight('#ffc68c',plan.power*(root.scale.x**2),4.5,1.18,.95,2);
      lamp.position.set(side*plan.x,plan.y+.06,plan.front+.65);lamp.target.position.set(side*plan.x*.8,plan.y+(i===0?.62:-.65),plan.front-.04);
      const isPalace=i===0,size=isPalace?768:256;
      lamp.castShadow=side>0;lamp.shadow.mapSize.set(size,size);
      lamp.shadow.camera.near=isPalace?.24:.08;lamp.shadow.normalBias=isPalace?.007:.012;lamp.shadow.bias=isPalace?-.00012:-.0002;
      lamp.userData.isFacadeLight=true;lamp.userData.canCastShadow=side>0;
      root.add(lamp,lamp.target);lights.push({lamp,base:lamp.intensity});
      // Ivy and paired little leaves climb the narrow strips outside shutters.
      const baseY=i===0?4.9:2.9,maxY=i===0?6.4:i===1?4.3:4.45,x=side*(plan.x+.14);
      line(root,iron,[V(x,baseY,plan.front+.06),V(x-side*.06,(baseY+maxY)/2,plan.front+.08),V(x-side*.18,maxY,plan.front+.06)],.014,12);
      for(let k=0;k<7;k++){const y=THREE.MathUtils.lerp(baseY,maxY,k/7),bend=Math.sin(k*2.3)*.09;leaf(root,V(x+bend,y,plan.front+.09),V(x+bend-side*.15,y+.15,plan.front+.17),.06,ivy);}
    }
    // Hand-painted flower boxes and fine stems break up the lowest wall band.
    const width=i===0?.7:i===1?.64:.56,windowX=i===0?[-1.38,1.28]:i===1?[-1.2,1.15]:[-.95,.95],y=i===2?.91:.81;
    for(const x of windowX){
      box(root,iron,x,y,plan.front+.18,width+.13,.18,.28);box(root,brass,x,y+.095,plan.front+.19,width+.18,.025,.32);
      for(let k=0;k<5;k++){const xx=x+(k-2)*width/5;rod(root,ivy,[xx,y+.1,plan.front+.18],[xx+.02,y+.28+(k%2)*.08,plan.front+.24],.009,.004,4);for(const s of [-1,1])leaf(root,V(xx,y+.15,plan.front+.21),V(xx+s*.09,y+.25,plan.front+.29),.04,ivy);ball(root,flower,xx,y+.31+(k%2)*.08,plan.front+.24,.045,.027,.04);}
    }
    // A small moon, theatre fan or star medallion sits in the blank gable.
    const emblem=new THREE.Group();emblem.position.set(i===0?.15:i===1?-.25:0,i===0?6.45:i===1?4.52:3.95,plan.front+.09);root.add(emblem);
    mesh(new THREE.TorusGeometry(.16,.016,5,24),brass,emblem);
    for(let k=0;k<(i===1?5:8);k++){const a=k/(i===1?5:8)*Math.PI*2;rod(emblem,brass,[Math.cos(a)*.19,Math.sin(a)*.19,0],[Math.cos(a)*.25,Math.sin(a)*.25,0],.009,.004,4);}
    if(i>0){
      const y=i===1?4.32:4.23,z=plan.front+.14,span=i===1?.82:.64;
      for(const side of [-1,1]){
        const curl=[];for(let k=0;k<=28;k++){const t=k/28,a=t*Math.PI*2.1,r=.12*(1-t*.8);curl.push(V(side*(span*(1-t)+r*Math.sin(a)),y+.10*Math.sin(t*Math.PI)+r*Math.cos(a),z));}
        line(root,brass,curl,.014,28);
        for(let k=0;k<3;k++){const x=side*(.3+k*.18);leaf(root,V(x,y+.05,z),V(x+side*.08,y+.18,z+.015),.035,ivy);}
      }
      if(i===2){
        // A pair of little circus mice face a stitched button above the sign.
        for(const side of [-1,1]){const x=side*.34;ball(root,brass,x,3.72,z,.08,.055,.023);for(const dx of [-.035,.035])ball(root,brass,x+dx,3.79,z,.032,.035,.018);line(root,brass,[V(x+side*.07,3.71,z),V(x+side*.18,3.73,z),V(x+side*.21,3.82,z)],.009,8);}
        const button=mesh(new THREE.TorusGeometry(.10,.018,5,20),brass,root,0,3.8,z);for(const s of [-1,1])rod(root,brass,[-.04,3.8+s*.04,z],[.04,3.8-s*.04,z],.007);
      }
    }
  }
  // A real hanging porch lantern gives the central doorway a visible warm source.
  const porchLamp=new THREE.Group();porchLamp.name='Palace doorway pendant';porchLamp.position.set(0,2.35,2.43);roots[0].add(porchLamp);fixtures.push(porchLamp);
  rod(porchLamp,iron,[0,.12,0],[0,.38,0],.015);
  mesh(new THREE.ConeGeometry(.17,.14,6),iron,porchLamp,0,.16,0);
  const pane=mesh(new THREE.CylinderGeometry(.105,.085,.26,6),glass,porchLamp,0,-.04,0);pane.castShadow=false;
  for(let k=0;k<6;k++){const a=k/6*Math.PI*2;rod(porchLamp,brass,[Math.cos(a)*.10,-.19,Math.sin(a)*.10],[Math.cos(a)*.12,.10,Math.sin(a)*.12],.01);}
  mesh(new THREE.ConeGeometry(.13,.12,6),brass,porchLamp,0,-.23,0).rotation.z=Math.PI;
  const palace=roots[0];
  const porchLight=new THREE.PointLight('#ffd3a2',5.0,3.45,2);porchLight.position.set(0,2.20,2.54);palace.add(porchLight);lights.push({lamp:porchLight,base:porchLight.intensity});
  const stepLight=new THREE.SpotLight('#eac096',9.2,4.1,.61,.82,2);stepLight.name='Palace stair light';
  stepLight.position.set(0,2.12,2.83);stepLight.target.position.set(0,.20,4.08);palace.add(stepLight,stepLight.target);
  lights.push({lamp:stepLight,base:stepLight.intensity,doorstepBoost:.12});
  let level=1,strength=defaultAtmosphere.facadeStrength;
  const cold=new THREE.Color('#28252a'),warm=new THREE.Color('#ebbd7e');
  let doorstepFocus=0;
  function apply(){const value=level*strength;glass.emissiveIntensity=2.4*value;glass.color.copy(cold).lerp(warm,value);for(const {lamp,base,doorstepBoost=0} of lights)lamp.intensity=base*value*(1+doorstepBoost*doorstepFocus);for(const material of accents){material.emissiveIntensity=1.7*value;material.color.copy(cold).lerp(warm,value);}}
  apply();
  return {lights,fixtures,placements,ornaments,addAccent:(lamp,material,doorstepBoost=0)=>{lights.push({lamp,base:lamp.intensity,doorstepBoost});accents.push(material);apply();},setLevel:(v,focus=0)=>{level=v;doorstepFocus=focus;apply();},setStrength:v=>{strength=THREE.MathUtils.clamp(v,0,1);apply();},snapshot:()=>({fixtures:fixtures.length,accents:accents.length,ornaments:ornamentState,level:+level.toFixed(3),strength,light:lights.reduce((n,x)=>n+x.lamp.intensity,0),perHouse:roots.map(root=>({name:root.name,lamps:lights.filter(x=>x.lamp.parent===root).length,light:+lights.filter(x=>x.lamp.parent===root).reduce((n,x)=>n+x.lamp.intensity,0).toFixed(2)}))})};
}
