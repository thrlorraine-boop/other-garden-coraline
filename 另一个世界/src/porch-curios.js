import * as THREE from 'three';
import {porchCurioPlans,inHouse,inBed,isPath,inRestArea} from './layout.js';

// Four low, resident-themed still lifes fill the soil beside the front steps.
// Tactile stone, aged brass and painted wood keep these in the miniature world.
export function createPorchCurios({scene,mat,mesh,box,ball,line,rod,leaf,V,facade}){
  const root=new THREE.Group();root.name='Four doorstep keepsakes';scene.add(root);
  const stone=mat('#8b887e'),moss=mat('#536049'),soil=mat('#66564a'),cream=mat('#c6b9a3'),copper=mat('#b79b72',{metalness:.18,roughness:.83}),wood=mat('#80655c'),plum=mat('#86617a'),red=mat('#9b6566'),thread=mat('#9ba5ac'),black=mat('#45464c'),leafMat=mat('#5d6f60');
  const TAU=Math.PI*2,placements=[];
  function torus(g,m,r,t,x,y,z,horizontal=false){const o=mesh(new THREE.TorusGeometry(r,t,6,28),m,g,x,y,z);if(horizontal)o.rotation.x=Math.PI/2;return o;}
  function button(g,x,y,z,r,standing=false){
    const shape=new THREE.Shape();shape.absarc(0,0,r,0,TAU,false);
    for(const a of [-1,1])for(const b of [-1,1]){const hole=new THREE.Path();hole.absarc(a*r*.28,b*r*.28,r*.12,0,TAU,true);shape.holes.push(hole);}
    const disk=mesh(new THREE.ExtrudeGeometry(shape,{depth:.032,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,curveSegments:20}),copper,g,x,y,z);if(!standing)disk.rotation.x=-Math.PI/2;
    torus(g,wood,r*.82,.012,x,y+(standing?0:.035),z+(standing?.038:0),!standing);
  }
  function key(g,x,y,z){
    torus(g,copper,.075,.016,x-.12,y,z,true);rod(g,copper,[x-.05,y,z],[x+.24,y,z],.013,.013,6);
    for(const xx of [x+.15,x+.23])box(g,copper,xx,y,z+.045,.028,.028,.085);
  }
  const basalt=mat('#24212e',{roughness:.52,metalness:.12}),polished=mat('#383541',{roughness:.44,metalness:.20}),earLining=mat('#5c495a');
  const iris=mat('#d5bc76',{roughness:.35,emissive:'#cbab6c',emissiveIntensity:.12}),eyeEdge=mat('#242127',{roughness:.6});
  const pupil=mat('#100e19',{roughness:.34}),whisker=mat('#9f9299',{roughness:.62}),engraving=mat('#5c5360',{roughness:.8});
  function catEar(g,side){
    const shape=new THREE.Shape();
    shape.moveTo(-.068,0);shape.quadraticCurveTo(-.076,.057,-.047,.153);
    shape.quadraticCurveTo(-.030,.189,-.004,.150);shape.quadraticCurveTo(.042,.094,.064,.012);shape.closePath();
    const ear=mesh(new THREE.ExtrudeGeometry(shape,{depth:.046,bevelEnabled:true,bevelThickness:.017,bevelSize:.014,bevelSegments:2,curveSegments:8}),basalt,g,side*.102,.051,-.033);
    ear.rotation.set(-.08,side*.14,-side*.15);
    const inner=mesh(new THREE.ShapeGeometry(shape,9),earLining,ear,.001,.017,.061);inner.scale.set(.64,.67,1);
    const crease=line(ear,engraving,[V(-.037,.034,.062),V(-.029,.064,.063),V(-.029,.107,.062)],.003,6);
    crease.name='Carved inner ear';
  }
  for(const [index,p] of porchCurioPlans.entries()){
    const g=new THREE.Group();g.name=p.id;g.position.set(p.x,.15,p.z);g.rotation.y=p.rotation;g.scale.set(p.scale*1.12,p.scale*1.35,p.scale*1.12);root.add(g);
    const pad=mesh(new THREE.CylinderGeometry(.39,.42,.065,17),soil,g,0,-.012,0);pad.scale.z=.82;
    for(let k=0;k<11;k++){const a=k/11*TAU,rad=.32+(k%3)*.012;ball(g,k%3?moss:stone,Math.cos(a)*rad,.015,Math.sin(a)*rad*.82,.10,.035,.065);}
    for(let k=0;k<4;k++){const a=k*2.4;leaf(g,V(Math.cos(a)*.26,.02,Math.sin(a)*.23),V(Math.cos(a)*.39,.11+(k%2)*.05,Math.sin(a)*.32),.045,leafMat);}
    if(index===0){
      // A theatre trunk and two little masks recall Spink and Forcible.
      box(g,wood,0,.16,0,.53,.29,.36);box(g,plum,0,.32,0,.55,.065,.39);
      for(const x of [-.19,.19]){box(g,copper,x,.17,.189,.032,.27,.016);box(g,copper,x,.17,-.189,.032,.27,.016);}
      box(g,copper,0,.26,.208,.065,.065,.025);line(g,copper,[V(-.07,.22,.21),V(-.07,.18,.23),V(.07,.18,.23),V(.07,.22,.21)],.012,7);
      for(const [side,smile] of [[-1,1],[1,-1]]){
        const face=new THREE.Group();face.position.set(side*.13,.49,.015);face.rotation.z=-side*.14;g.add(face);
        ball(face,cream,0,0,0,.10,.125,.041);
        for(const x of [-.037,.037])ball(face,black,x,.025,.041,.014,.013,.009);
        line(face,wood,[V(-.045,-.024,.042),V(0,-.025-smile*.025,.047),V(.045,-.024,.042)],.007,7);
      }
      key(g,.04,.036,.28);
    }else if(index===1){
      // The Other Mother's sewing motifs become a tiny repurposed planter.
      mesh(new THREE.CylinderGeometry(.15,.15,.34,16),wood,g,-.10,.22,-.05);
      for(const y of [.055,.39])mesh(new THREE.CylinderGeometry(.22,.22,.045,18),copper,g,-.10,y,-.05);
      for(let k=0;k<11;k++)torus(g,thread,.155,.010,-.10,.08+k*.027,-.05,true);
      for(let k=0;k<5;k++){const a=k*2.4;leaf(g,V(-.10,.41,-.05),V(-.10+Math.cos(a)*.23,.60+(k%2)*.08,-.05+Math.sin(a)*.18),.055,leafMat);}
      button(g,.18,.20,.12,.17,true);button(g,-.15,.03,.24,.085);key(g,.03,.032,-.25);
      line(g,cream,[V(-.12,.065,.12),V(-.22,.04,.24),V(-.03,.04,.29),V(.10,.04,.23)],.008,16);
    }else if(index===2){
      const plinth=mesh(new THREE.CylinderGeometry(.322,.345,.095,12),stone,g,0,.067,0);plinth.scale.z=.79;
      const bevel=mesh(new THREE.CylinderGeometry(.301,.326,.045,12),polished,g,0,.129,0);bevel.scale.z=.79;
      const trim=torus(g,copper,.310,.007,0,.107,0,true);trim.scale.y=.79;trim.name='Bronze fillet on cat plinth';
      const plate=box(g,polished,0,.073,.256,.132,.037,.012);plate.rotation.x=.19;
      for(const side of [-1,1])ball(g,copper,side*.054,.075,.264,.006,.006,.003);
      line(g,copper,[V(-.024,.069,.265),V(0,.086,.265),V(.024,.069,.265)],.003,6);
      const cat=new THREE.Group();cat.name='Sculpted black cat';cat.position.y=.149;cat.rotation.y=-.50;cat.scale.set(1.10,1.16,1.10);g.add(cat);
      const rump=ball(cat,basalt,0,.16,-.066,.153,.169,.157);rump.rotation.x=-.17;
      const chest=ball(cat,basalt,0,.292,.014,.117,.211,.106);chest.rotation.x=.16;
      ball(cat,polished,0,.337,.069,.095,.132,.076);
      // Light catches a few shallow incisions instead of a uniform glossy patch.
      for(const side of [-1,1])for(let k=0;k<3;k++){
        const shift=k*.011;
        const groove=line(cat,engraving,[V(side*(.026+shift),.409-k*.013,.116),V(side*(.032+shift),.376-k*.012,.136),V(side*(.016+shift),.345-k*.014,.145)],.0018,6);
        groove.name='Carved breast fur';
      }
      for(const side of [-1,1]){
        ball(cat,basalt,.105*side,.098,-.052,.079,.094,.111);
        const leg=ball(cat,basalt,.052*side,.155,.086,.046,.145,.058);leg.rotation.x=.20;
        ball(cat,polished,.054*side,.026,.153,.044,.031,.063);
        for(const dx of [-.016,0,.016])line(cat,engraving,[V(.054*side+dx,.049,.187),V(.054*side+dx,.037,.207)],.0028,4).name='Carved paw toes';
      }
      const face=new THREE.Group();face.position.set(-.004,.465,.061);face.rotation.set(-.08,.16,-.075);cat.add(face);
      ball(face,basalt,0,0,0,.139,.103,.113);
      ball(face,polished,0,-.057,.055,.090,.053,.066);
      for(const side of [-1,1]){
        catEar(face,side);
        const eye=new THREE.Group();eye.name='Inset amber cat eye';eye.position.set(.073*side,.014,.099);eye.rotation.z=side*.21;face.add(eye);
        ball(eye,eyeEdge,0,0,0,.044,.021,.015);
        ball(eye,iris,0,0,.012,.032,.014,.007);
        ball(eye,pupil,-.002,-.001,.018,.006,.013,.003);
        ball(eye,cream,-.008,.005,.020,.0045,.0038,.003);
        line(face,polished,[V(side*.038,.037,.092),V(side*.073,.054,.090),V(side*.110,.040,.077)],.006,8);
        for(let k=0;k<3;k++)ball(face,engraving,side*(.043+k*.017),-.045-k*.004,.136-k*.005,.0032,.0032,.0024);
        ball(face,basalt,.034*side,-.045,.104,.046,.035,.033);
        for(let k=0;k<3;k++)line(face,whisker,[V(side*.045,-.042-k*.012,.128),V(side*.107,-.042-k*.009,.139),V(side*(.161+k*.009),-.022-k*.028,.130)],.0022,6);
      }
      const nose=mesh(new THREE.ConeGeometry(.024,.029,5),earLining,face,0,-.034,.145);nose.scale.z=.61;nose.rotation.z=Math.PI;
      for(const side of [-1,1])line(face,eyeEdge,[V(0,-.045,.151),V(side*.006,-.067,.147),V(side*.038,-.067,.133)],.0027,6).name='Carved muzzle seam';
      const curve=new THREE.CatmullRomCurve3([V(-.073,.09,-.12),V(-.21,.071,-.06),V(-.245,.12,.029),V(-.224,.24,.05),V(-.169,.303,.018),V(-.134,.282,.002)]);
      const tail=new THREE.TubeGeometry(curve,24,.040,9,false),positions=tail.attributes.position;
      for(let j=0;j<=24;j++){
        const t=j/24,c=curve.getPointAt(t),width=1-.77*t*t;
        for(let k=0;k<=9;k++){const i=j*10+k;positions.setXYZ(i,c.x+(positions.getX(i)-c.x)*width,c.y+(positions.getY(i)-c.y)*width,c.z+(positions.getZ(i)-c.z)*width);}
      }
      tail.computeVertexNormals();mesh(tail,basalt,cat).name='Tapered curled cat tail';ball(cat,basalt,-.134,.282,.002,.010,.010,.010);
    }else{
      // A miniature mouse circus wagon: faded stripes, little wheels and hoop.
      box(g,wood,0,.19,0,.46,.25,.30);
      for(let k=0;k<7;k++)box(g,k%2?cream:red,-.20+k*.066,.20,.157,.065,.23,.018);
      for(const x of [-.18,.18])for(const z of [-.185,.185]){const wheel=mesh(new THREE.CylinderGeometry(.073,.073,.033,12),black,g,x,.085,z);wheel.rotation.x=Math.PI/2;ball(g,copper,x,.085,z+Math.sign(z)*.02,.024,.024,.01);}
      const roof=mesh(new THREE.ConeGeometry(.35,.26,8),plum,g,0,.44,0);roof.scale.z=.72;roof.rotation.y=Math.PI/8;
      torus(g,copper,.12,.012,.06,.70,.015);rod(g,copper,[.06,.41,.015],[.06,.58,.015],.010,.010,5);
      for(const [x,z] of [[-.18,.23],[.17,.25]]){
        ball(g,cream,x,.07,z,.055,.04,.08);ball(g,cream,x,.10,z+.045,.037,.032,.04);
        for(const side of [-1,1])ball(g,plum,x+side*.027,.132,z+.038,.024,.024,.012);
        line(g,wood,[V(x,.05,z-.06),V(x+.05,.04,z-.13),V(x+.10,.04,z-.13)],.006,6);
      }
    }
    if(index>0){
      // A tiny enclosed candle lights the still life from a visible source.
      // It follows the wall-lantern group, including its gradual fade to black.
      const candle=new THREE.Group();candle.position.set(index===2?.275:.25,index===2?.22:.15,index===2?-.092:-.14);g.add(candle);
      const pane=mat('#d4b98c',{emissive:'#ffc386',emissiveIntensity:1.7,roughness:.7});
      const globe=mesh(new THREE.CylinderGeometry(.045,.045,.15,6),pane,candle,0,.06,0);globe.castShadow=false;
      for(let k=0;k<4;k++){const a=k/4*TAU;rod(candle,copper,[Math.cos(a)*.055,-.03,Math.sin(a)*.055],[Math.cos(a)*.055,.15,Math.sin(a)*.055],.007,.007,4);}
      mesh(new THREE.ConeGeometry(.085,.08,6),black,candle,0,.18,0);mesh(new THREE.CylinderGeometry(.065,.065,.025,8),copper,candle,0,-.035,0);
      const lamp=new THREE.PointLight('#ffc58b',index===2?.94:1.05,1.7,2);lamp.position.set(0,.10,.015);candle.add(lamp);facade?.addAccent(lamp,pane,index===1?.55:0);
    }
    placements.push({...p,object:g});
  }
  const snapshot=()=>({groups:placements.map(p=>p.id),issues:placements.filter(p=>isPath(p.x,p.z,p.r)||inHouse(p.x,p.z,p.r)||inBed(p.x,p.z,p.r)||inRestArea(p.x,p.z,p.r)).map(p=>p.id)});
  return {root,placements,snapshot};
}
