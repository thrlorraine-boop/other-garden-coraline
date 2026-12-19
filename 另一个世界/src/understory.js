import * as THREE from 'three';
import {createStorybookBlooms} from './storybook-blooms.js';
import {inBed, fitsGardenPocket,pathCurves,pathDistance,lampPlans,furniturePlans,topiaryPlans,scarletTreePlan, isPath,inHouse,inPorchCurio,entrancePlans} from './layout.js';

// Quiet, nonluminous ground details connect the brighter display beds. A
// dedicated seed keeps their placement stable when other scene pieces change.
export function createUnderstory({scene,M,mat,mesh,box,ball,line,rod,leaf,V,garden,pathFlowers=[]}){
  let seed=61221;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},range=(a,b)=>a+(b-a)*random();
  const root=new THREE.Group();root.name='Sewn woodland understory';scene.add(root);
  const moss=mat('#53624e'),stem=mat('#53644e'),sage=mat('#72836b'),dark=mat('#38544b'),blue=mat('#697e94'),ivory=mat('#c4b99a'),wood=mat('#76604e'),copper=mat('#a18a68',{metalness:.2,roughness:.84});
  const patchRoots=new Map();
  const patches=[],props=[],sewnDetails=[],verge=[],flowerDrifts=[],TAU=Math.PI*2;
  const fixed=[...furniturePlans,...topiaryPlans,scarletTreePlan,...lampPlans.map(p=>({...p,r:p.style==='path'?.25:.32}))];
  const gap=(items,x,z,r,extra=0)=>!items.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r+extra);
  const clear=(x,z,r=.38)=>fitsGardenPocket(x,z,r)&&!inBed(x,z,r+.07)&&
    gap(fixed,x,z,r,.08)&&gap(pathFlowers,x,z,r,.045)&&gap(garden.groundPlants,x,z,r,.06)&&gap(garden.bedEdging,x,z,r,.035);
  // Reserve rhythmically broken strips of small plants outside the path curb.
  // Both the surrounding woodland and the older path flora can see these disks.
  for(const [route,curve] of pathCurves.entries()){
    const n=Math.ceil(curve.getLength()/.39);
    for(let j=0;j<n;j++)for(const side of [-1,1]){
      const t=(j+.5)/n;
      if(Math.sin(t*17+side*2+route)<-.59||random()<.13)continue;
      const p=curve.getPointAt(t),d=curve.getTangentAt(t),a=random()*TAU,r=range(.15,.23),off=.83+r+range(.035,.27);
      const x=p.x-d.z*side*off,z=p.z+d.x*side*off;
      if(pathDistance(x,z)<.84+r||!clear(x,z,r)||!gap(verge,x,z,r,.09))continue;
      verge.push({x,z,r});
      const type=(route+j+side)%3,base=V(x,.126,z),dyed=type===1?blue:type===2?ivory:sage;
      for(let k=0;k<4;k++){
        const angle=a+k*2.39996,len=r*range(.50,.79),tip=V(x+Math.cos(angle)*len,.25+range(-.04,.12),z+Math.sin(angle)*len);
        leaf(root,base,tip,r*.20,k%3?dark:sage);
        if(k===1||type===1&&k===3){
          const h=tip.clone().lerp(base,.35);h.y+=.09;
          line(root,stem,[base,tip.clone().lerp(base,.6),h],.006,6);
          for(let m=0;m<4;m++){const theta=m*TAU/4;ball(root,dyed,h.x+Math.cos(theta)*.027,h.y,h.z+Math.sin(theta)*.027,.022,.014,.022);}
          ball(root,wood,h.x,h.y+.012,h.z,.014,.012,.014);
        }
      }
    }
  }
  // Loose scalloped drifts of sorrel, meadow leaves and tiny blue flowers.
  for(let ix=-16;ix<=16;ix++)for(let iz=-14;iz<=14;iz++){
    const x=ix*.75+range(-.18,.18),z=iz*.73+range(-.18,.18);
    if(!clear(x,z,.40)||!gap(verge,x,z,.40,.01)||Math.sin(x*.8)+Math.cos(z*.67)<-1.3)continue;
    const type=patches.length%4,q={x,z,r:.40,type},patch=new THREE.Group();root.add(patch);patches.push(q);patchRoots.set(q,patch);
    ball(patch,moss,x,.13,z,range(.20,.29),.055,range(.20,.28));
    for(let k=0;k<(type===0?5:4);k++){
      const a=k*2.39996+random(),reach=range(.14,.29),end=V(x+Math.cos(a)*reach,.22+range(.02,.10),z+Math.sin(a)*reach);
      if(type===0){
        rod(patch,stem,[x,.14,z],end.toArray(),.006,.003,4);
        for(let j=0;j<3;j++){const t=a+j/3*TAU;leaf(patch,end,end.clone().add(V(Math.cos(t)*.10,-.025,Math.sin(t)*.10)),.055,dark);}
      }else{
        const base=V(x,.145,z);leaf(patch,base,end,.052,type===2?sage:dark);
        if(type===1&&k<3){
          const y=end.y+.04;rod(patch,stem,end.toArray(),[end.x,y,end.z],.004);
          for(let j=0;j<5;j++){const t=j/5*TAU;ball(patch,blue,end.x+Math.cos(t)*.038,y,end.z+Math.sin(t)*.038,.037,.013,.022);}
          ball(patch,ivory,end.x,y+.012,end.z,.017,.013,.017);
        }
      }
    }
    if(type===3){
      // Exposed fine roots and a split seed husk add relief to the bare earth.
      const a=random()*TAU;
      for(const s of [-1,1])line(patch,wood,[V(x,.16,z),V(x+Math.cos(a+s*.3)*.14,.17,z+Math.sin(a+s*.3)*.14),V(x+Math.cos(a+s*.5)*.30,.15,z+Math.sin(a+s*.5)*.30)],.015,8);
      const husk=ball(patch,wood,x+.11,.18,z-.08,.075,.033,.11);husk.rotation.y=a;
    }
  }
  function button(g,x,y,z,r=.14){
    const shape=new THREE.Shape();shape.absarc(0,0,r,0,TAU,false);
    for(const hx of [-1,1])for(const hy of [-1,1]){const hole=new THREE.Path();hole.absarc(hx*r*.28,hy*r*.28,r*.13,0,TAU,true);shape.holes.push(hole);}
    const disk=mesh(new THREE.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1,curveSegments:18}),copper,g,x,y,z);disk.rotation.x=-Math.PI/2;
    const rim=mesh(new THREE.TorusGeometry(r*.83,.009,4,24),wood,g,x,y+.03,z);rim.rotation.x=-Math.PI/2;
  }
  const anchors=[[-2.6,7.9],[.6,7.5],[-2,-.8],[3.5,-.8],[-1.7,-9.7],[9.6,8.1],[-10.9,7.2],[2.3,10.2]];
  for(const [index,[ax,az]] of anchors.entries()){
    const choices=patches.filter(p=>clear(p.x,p.z,.56)&&gap(verge,p.x,p.z,.50,.05)&&!props.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<1.3)).sort((a,b)=>Math.hypot(a.x-ax,a.z-az)-Math.hypot(b.x-ax,b.z-az));
    const p=choices[0];if(!p||Math.hypot(p.x-ax,p.z-az)>3)continue;
    const g=new THREE.Group();g.position.set(p.x,.16,p.z);g.rotation.y=index*1.7;root.add(g);props.push({x:p.x,z:p.z,r:.5,type:index%3});
    if(index%3===0){
      // Weathered button stones allude to the Other Mother's sewing cabinet.
      button(g,-.12,.045,.03,.18);button(g,.19,.035,-.13,.11);
      for(let k=0;k<5;k++){const a=k*2.4;leaf(g,V(0,0,0),V(Math.cos(a)*.36,.12,Math.sin(a)*.36),.07,dark);}
    }else if(index%3===1){
      // A small wooden thread spool, repurposed as a planter.
      mesh(new THREE.CylinderGeometry(.16,.16,.25,14),wood,g,0,.15,0);
      for(const y of [.035,.285])mesh(new THREE.CylinderGeometry(.23,.23,.05,14),copper,g,0,y,0);
      for(let k=0;k<6;k++){const ring=mesh(new THREE.TorusGeometry(.164,.008,4,20),ivory,g,0,.065+k*.034,0);ring.rotation.x=Math.PI/2;}
      for(let k=0;k<5;k++){const a=k*2.4;leaf(g,V(0,.30,0),V(Math.cos(a)*.27,.43,Math.sin(a)*.27),.065,sage);}
    }else{
      // A little forgotten brass key lies beside a mossy miniature mushroom ring.
      const key=new THREE.Group();key.rotation.y=.5;g.add(key);
      const bow=mesh(new THREE.TorusGeometry(.09,.018,5,20),copper,key,-.15,.035,0);bow.rotation.x=-Math.PI/2;
      rod(key,copper,[-.06,.035,0],[.25,.035,0],.016);for(const x of [.15,.23])box(key,copper,x,.035,.05,.035,.035,.09);
      for(let k=0;k<7;k++){const a=k/7*TAU,r=.34,h=.10+(k%3)*.045,x=Math.cos(a)*r,z=Math.sin(a)*r;rod(g,ivory,[x,0,z],[x,h,z],.015);const cap=mesh(new THREE.SphereGeometry(.07,9,5,0,TAU,0,Math.PI*.58),wood,g,x,h,z);cap.scale.y=.6;}
    }
  }
  // Weathered patchwork is tucked into clear pockets rather than paved across
  // the garden. The seams and thread are ordinary materials, never emissive.
  const slate=mat('#646674'),mauve=mat('#77606e'),lichen=mat('#839075'),thread=mat('#bd9979');
  const slateGeo=new THREE.IcosahedronGeometry(1,1);
  for(const [index,[ax,az]] of [[-6.4,9.6],[-3.1,9.7],[4.55,10.15],[6.1,6.65],[10.55,2.5],[7.3,-1.3],[2.65,-.85],[-2.7,-1.5],[-7.8,-2.1]].entries()){
    const r=.44;
    for(let i=0;i<96;i++){
      const a=i*2.39996,reach=Math.sqrt(i/96)*1.8,x=ax+Math.cos(a)*reach,z=az+Math.sin(a)*reach;
      if(!clear(x,z,r)||!gap([...props,...verge,...sewnDetails],x,z,r,.11))continue;
      const g=new THREE.Group();g.position.set(x,.116,z);g.rotation.y=index*1.93;root.add(g);sewnDetails.push({x,z,r});
      for(const [k,[dx,dz,w,l]] of [[-.19,.03,.16,.21],[.105,.035,.115,.19],[.22,-.142,.11,.08]].entries()){
        const tile=mesh(slateGeo,k===1?mauve:slate,g,dx,.055,dz);tile.scale.set(w,.056,l);tile.rotation.y=k*.23;
        for(let j=0;j<4;j++){
          const t=j*.071-.107;
          line(g,thread,[V(dx-w*.34,.103,dz+t*.74),V(dx-w*.15,.108,dz+t*.74+.014)],.005,2);
        }
      }
      button(g,.26,.024,.14,.068);
      for(let k=0;k<6;k++){const a=k*2.4;ball(g,lichen,Math.cos(a)*.32,.028,Math.sin(a)*.31,.055,.023,.037);}
      break;
    }
  }
  // Spread the same flower vocabulary off the path, with a second stem only
  // where a larger pocket allows it; grass and moss are the understory again.
  const bloom=createStorybookBlooms({mat,mesh,ball,line,leaf,V});
  const driftAnchors=[[-6.7,8.1],[-4.0,10.0],[-2.4,9.37],[1.85,8.3],[3.4,7.32],[6.2,7.42],[8.6,8.7],[-4.1,5.15],[-6.9,4.75],[5.5,4.25],[6.4,-.55],[4.95,-2.75],[-2.7,-1.36],[-6.32,-1.68],[-10.4,-1.55],[-7.4,-7.56],[3.53,-8.88],[8.05,-6.52],[3.93,-2.80],[-2.95,-3.42],[-7.9,.01],[8.3,3.36],[10.25,6.7],[11.84,-2.56],[10.0,-6.28],[-10.8,5.2],[-8.1,8.4],[.50,7.25],[1.6,10.1],[-3.1,-8.35],[.4,-9.1]];
  const occupied=[...props,...sewnDetails,...verge];
  function place(x,z,r,form,phase){
    if(!clear(x,z,r)||!gap(occupied,x,z,r,.066)||!gap(flowerDrifts,x,z,r,.10))return false;
    flowerDrifts.push({x,z,r,form});
    if(r>=.38){
      for(const [dx,dz,s,offset] of [[-.16,.06,1.12,0],[.12,-.13,.88,1.5],[.13,.14,.72,2.7]])
        bloom(root,x+dx*Math.cos(phase)-dz*Math.sin(phase),z+dx*Math.sin(phase)+dz*Math.cos(phase),s,offset>2?(form+1)%3:form,phase+offset);
    }
    else bloom(root,x,z,r/.23,form,phase);
    return true;
  }
  for(const [index,[ax,az]] of driftAnchors.entries()){
    let n=0;
    for(let j=0;j<155&&n<6;j++){
      const a=j*2.39996+index,reach=Math.sqrt(j/155)*1.68,r=n%4===0?.38:.22+.045*(.5+.5*Math.sin(j+index));
      if(place(ax+Math.cos(a)*reach,az+Math.sin(a)*reach,r,(index+n)%3,a))n++;
    }
  }
  // Plant in each house's local space so the drifts wrap its own stairs,
  // even where the porches rotate relative to one another.
  const doorstep=[],doorstepClear=(x,z,r)=>!isPath(x,z,r+.013)&&!inHouse(x,z,r+.02)&&!inPorchCurio(x,z,r+.025)&&
    !garden.containsPond(x,z,.26+r)&&!inBed(x,z,r)&&gap(fixed,x,z,r,.025)&&gap(pathFlowers,x,z,r,.025)&&
    gap([...verge,...flowerDrifts,...sewnDetails,...props],x,z,r,.025)&&gap(garden.groundPlants,x,z,r,.025)&&gap(garden.bedEdging,x,z,r,.025);
  const doorstepPlans={
    palace:{forms:[1,0,1,2],pockets:[[-2.08,4.19,.65,.42],[-2.43,4.00,.82,.38],[-2.26,4.96,1.0,.53],[-1.47,5.25,.51,.42],[2.73,4.01,.64,.60],[3.48,3.73,.51,.53]]},
    theatre:{forms:[2,1,2,0],pockets:[[-2.71,4.30,.92,.58],[-2.49,5.12,.96,.54],[1.76,4.23,.65,.48],[2.83,4.49,.85,.58],[1.91,5.55,1.0,.59]]},
    circus:{forms:[0,2,0,1],pockets:[[-2.36,4.73,.66,.38],[2.19,3.73,.47,.27],[1.72,5.24,.69,.47],[1.76,6.29,.44,.63],[2.88,3.44,.56,.58],[-2.94,4.56,.58,.64]]}
  };
  const mossTone=[mat('#536e5d'),mat('#5d7360'),mat('#496358')];
  const foliage=[mat('#526f5d'),mat('#779178'),mat('#3e655b')];
  const mossChip=new THREE.IcosahedronGeometry(1,1);
  const potBody=new THREE.LatheGeometry([[0,0],[.58,0],[.81,.15],[.95,.52],[.89,.79],[.96,.82],[1,1],[.77,1],[.74,.80]].map(p=>new THREE.Vector2(...p)),12);
  const potRing=new THREE.TorusGeometry(.925,.043,5,24);potRing.rotateX(-Math.PI/2);
  const glazed=[mat('#8b546d'),mat('#645b86'),mat('#3d8079')],trim=[mat('#d1ad9f'),mat('#baaccc'),mat('#d0a36d')];
  for(const [houseIndex,house] of entrancePlans.entries()){
    const theme=house.kind,{forms,pockets}=doorstepPlans[theme];
    const border=new THREE.Group();border.name=`Planted doorstep: ${theme}`;root.add(border);
    let planters=0;
    for(const [i,[ax,az,rx,rz]] of pockets.entries()){
      for(let k=0,n=0;k<120&&n<12;k++){
        const a=k*2.39996+i+houseIndex,t=Math.sqrt(k/120),p=house.world(ax+t*rx*Math.cos(a),az+t*rz*Math.sin(a));
        // Larger flowers define each patch; smaller plants pack into its edge.
        const form=forms[(i+n)%forms.length];
        const scale=(k<36?.91:k<70?.69:.45)+(k%4)*.055,r=.225*scale;
        if(!doorstepClear(p.x,p.z,r)||!gap(doorstep,p.x,p.z,r,.012))continue;
        const {x,z}=p,planter=n===0&&r>.188&&planters<2;
        doorstep.push({x,z,r,theme,form,planter});n++;
        if(planter){
          const height=theme==='palace'?.23:theme==='theatre'?.28:.20,rad=r*.93;
          const bowl=mesh(potBody,glazed[houseIndex],border,x,.132,z);bowl.scale.set(rad,height,rad);bowl.rotation.y=a;
          for(const t of [theme==='theatre'?.19:.37,.94]){
            const band=mesh(potRing,trim[houseIndex],border,x,.132+height*t,z);band.scale.setScalar(rad*(t<.5?.87:1.01));
          }
          ball(border,moss,x,.13+height*.93,z,rad*.76,.017,rad*.76);
          for(let j=0;j<3;j++){
            const u=a+j*TAU/3,off=rad*.36;
            bloom(border,x+Math.cos(u)*off,z+Math.sin(u)*off,scale*(j===0?.59:.41),j===1?forms[1]:form,u,.13+height*.91,theme);
          }
          planters++;
        }else{
          const cushion=mesh(mossChip,mossTone[(i+k)%3],border,x,.126,z);cushion.scale.set(r*.92,.04,r*.83);cushion.rotation.y=a;
          cushion.castShadow=false;
          bloom(border,x,z,scale,form,a,.143,theme);
        }
        for(let j=0;j<4;j++){
          const theta=j*2.39996+a,dx=Math.cos(theta),dz=Math.sin(theta),reach=r*(.56+j*.085);
          leaf(border,V(x+dx*r*.10,.127,z+dz*r*.10),V(x+dx*reach,.165+(j%3)*.073,z+dz*reach),r*(.11+j*.023),foliage[(i+j)%3]);
        }
      }
    }
  }
  // Clear stems out from under solid props; keep only the low moss cushion.
  const clearStems=items=>{for(const [p,g] of patchRoots)if(!gap(items,p.x,p.z,p.r,.015)&&g.children.length>1)g.remove(...g.children.slice(1));};
  clearStems([...sewnDetails,...props,...flowerDrifts,...doorstep]);
  return {root,patches,props,sewnDetails,verge,flowerDrifts,doorstep,snapshot:()=>({patches:patches.length,curios:props.length,sewnDetails:sewnDetails.length,verge:verge.length,flowerDrifts:flowerDrifts.length,doorstep:doorstep.length,houseFlowers:Object.fromEntries(entrancePlans.map(h=>[h.kind,doorstep.filter(p=>p.theme===h.kind).length])),housePlanters:doorstep.filter(p=>p.planter).length,
    issues:[...patches,...props,...sewnDetails,...verge,...flowerDrifts].filter(p=>!clear(p.x,p.z,p.r)).length+doorstep.filter(p=>!doorstepClear(p.x,p.z,p.r)).length})};
}
