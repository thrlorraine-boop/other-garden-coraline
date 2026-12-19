import * as THREE from 'three';
import {swingApproach,swingBeds,furniturePlans,islandPlan,lampPlans,topiaryPlans,scarletTreePlan,treePlans,isPath,inBed} from './layout.js';

// The seat and both rope bridles share the exact beam axis; the vine stays on the frame.
export function createSwingNook({scene,mat,mesh,box,ball,line,leaf,V,bounce,containsPond,neighbors=[]}){
  const root=new THREE.Group();root.name='The flowering swing nook';scene.add(root);
  const brass=mat('#776754',{roughness:.68,metalness:.30}),thread=mat('#9f859c',{roughness:.96});
  const indigo=mat('#4a4d72',{roughness:.94}),velvet=mat('#524266',{roughness:1});
  const clay=bounce.receive(mat('#586a62',{roughness:.94})),soil=mat('#40342d'),rind=mat('#886251');
  const leafy=bounce.receive(mat('#506755',{roughness:.91,side:THREE.DoubleSide}));
  const torus=(p,m,x,y,z,r,t)=>mesh(new THREE.TorusGeometry(r,t,6,18),m,p,x,y,z);
  const shaft=(p,m,x,y,z,rt,rb,h,n=12)=>mesh(new THREE.CylinderGeometry(rt,rb,h,n),m,p,x,y,z);
  // Faded violet milk paint, rubbed pale edges and violet-brown exposed end grain.
  const wood=bounce.receive(mat('#53506a',{roughness:.93,bumpScale:.030})),worn=bounce.receive(mat('#797087',{roughness:.92,bumpScale:.033}));
  const endWood=mat('#39323f',{roughness:.97}),grain=mat('#696075',{roughness:.95});
  const rope=mat('#807581',{roughness:.99}),ropeTwist=mat('#a698a8',{roughness:.99});
  const buttonGlaze=mat('#201b29',{roughness:.52,bumpScale:.004}),buttonLip=mat('#585067',{roughness:.71}),buttonHoles=mat('#100d19');
  const stem=mat('#55534d'),vineLeaf=[leafy,bounce.receive(mat('#71775c',{side:THREE.DoubleSide})),bounce.receive(mat('#3a5658',{side:THREE.DoubleSide}))];
  const bloom=[bounce.receive(mat('#b388a7')),bounce.receive(mat('#d0c2b8')),bounce.receive(mat('#9d8eb4'))];
  const center=mat('#e9bf80'),petalGeo=new THREE.SphereGeometry(1,8,5);
  const plan=furniturePlans.find(p=>p.id==='swing');
  const swing=new THREE.Group();swing.name='Walnut garden swing';swing.position.set(plan.x,.17,plan.z);swing.rotation.y=plan.angle;root.add(swing);
  const frame=new THREE.Group();frame.name='Fixed timber A-frame';swing.add(frame);
  const pivot=new THREE.Group();pivot.name='Suspended seat and ropes';pivot.position.y=2.095;swing.add(pivot);
  const seat=new THREE.Group();seat.name='Open slatted wooden seat';seat.position.y=-1.55;pivot.add(seat);
  function timber(parent,material,a,b,width,depth){
    const mid=a.clone().lerp(b,.5),o=box(parent,material,mid.x,mid.y,mid.z,width,a.distanceTo(b),depth);
    o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return o;
  }
  function pin(p,x,y,z){const head=shaft(p,brass,x,y,z,.028,.028,.018,10);head.rotation.z=Math.PI/2;}
  box(frame,wood,0,2.16,0,2.14,.145,.16).name='Weathered violet overhead beam';
  line(frame,worn,[V(-1.04,2.227,0),V(-.57,2.25,0),V(0,2.272,0),V(.57,2.25,0),V(1.04,2.227,0)],.018,24);
  for(const side of [-1,1]){
    line(frame,grain,[V(side*.17,2.144,.085),V(side*.34,2.156,.085),V(side*.65,2.142,.085),V(side*.99,2.147,.085)],.008,14);
    line(frame,endWood,[V(side*.22,2.183,.083),V(side*.48,2.176,.083),V(side*.78,2.187,.083),V(side,2.179,.083)],.006,14);
  }
  for(const side of [-1,1]){
    const x=side*.91,head=V(x,2.12,0);
    for(const sign of [-1,1]){
      const foot=V(side*.97,.02,sign*.46);
      timber(frame,wood,foot.clone().add(V(0,.025,0)),head,.107,.12).name='Angled timber support';
      timber(frame,worn,foot.clone().add(V(side*.054,.09,0)),head.clone().add(V(side*.054,-.06,0)),.009,.064);
      box(frame,endWood,foot.x,.043,foot.z,.142,.086,.146);
      timber(frame,endWood,V(x,.29,sign*.37),V(side*.70,.86,sign*.245),.072,.071);
    }
    box(frame,wood,side*.957,.54,0,.081,.079,.82);
    pin(frame,side*.999,.54,-.29);pin(frame,side*.999,.54,.29);pin(frame,side*.972,2.086,0);
    const ring=torus(frame,brass,side*.61,2.087,0,.041,.010);ring.rotation.y=Math.PI/2;
    for(const z of [-.265,.265]){
      const a=V(side*.61,0,0),b=V(side*.677,-1.485,z),path=[];
      line(pivot,rope,[a,a.clone().lerp(b,.5),b],.023,11).name='Load-bearing hemp rope';
      for(let i=0;i<=120;i++){
        const f=i/120,u=f*2*Math.PI*20;
        path.push(a.clone().lerp(b,f).add(V(.024*Math.cos(u),0,.024*Math.sin(u))));
      }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),120,.0038,4,false),ropeTwist,pivot);
      const knot=torus(seat,rope,b.x,.060,z,.038,.019);knot.rotation.y=Math.PI/2;
    }
    box(seat,wood,side*.65,-.060,0,.098,.115,.666);
    timber(seat,wood,V(side*.631,-.015,-.286),V(side*.631,.59,-.384),.075,.079);
    timber(seat,worn,V(side*.631,-.030,.232),V(side*.631,.229,.233),.063,.063);
    box(seat,worn,side*.632,.240,-.019,.100,.061,.62);
  }
  for(let i=0;i<7;i++){
    const z=(i-3)*.085;
    box(seat,i%3===0?worn:wood,0,0,z,1.27,.057,.076).name='Seat slat';
  }
  for(let i=0;i<11;i++){
    const x=(i-5)*.108;
    timber(seat,i%3===0?worn:wood,V(x,.086,-.272),V(x,.54+.072*Math.cos(x*2.33),-.359),.078,.05).name='Backrest slat';
  }
  const rail=[V(-.66,.58,-.373),V(-.42,.634,-.376),V(0,.668,-.381),V(.42,.634,-.376),V(.66,.58,-.373)];
  line(seat,worn,rail,.046,19).name='Curved backrest crown';
  box(seat,wood,0,.096,-.291,1.30,.077,.065);
  const button=new THREE.Group();button.name='Sewn black button crest';button.position.set(0,.529,-.325);seat.add(button);
  const face=shaft(button,buttonGlaze,0,0,0,.106,.110,.052,32);face.rotation.x=Math.PI/2;
  torus(button,buttonLip,0,0,.026,.088,.007);
  for(const x of [-.026,.026])for(const y of [-.026,.026])ball(button,buttonHoles,x,y,.025,.014,.014,.008);
  for(const side of [-1,1]){
    line(button,thread,[V(-.027,-side*.027,.031),V(0,.003,.051),V(.027,side*.027,.031)],.006,8);
    line(seat,grain,[V(side*.108,.523,-.321),V(side*.19,.541,-.317),V(side*.25,.558,-.324),V(side*.34,.55,-.333)],.012,12);
  }
  for(let i=0;i<7;i++){
    const z=(i-3)*.085;
    const x=-.58+.032*(i%3);
    line(seat,i%2?grain:endWood,[V(x,.029,z-.014),V(x+.19,.029,z-.019),V(x+.43,.029,z-.01),V(x+.55,.029,z-.015)],.004,10);
  }

  const cushion=ball(seat,velvet,.34,.106,-.080,.267,.079,.203);cushion.name='Faded velvet cushion';cushion.rotation.y=-.26;
  const piping=Array.from({length:21},(_,i)=>{const a=i/20*Math.PI*2;return V(.34+.252*Math.cos(a),.116,-.08+.192*Math.sin(a));});
  line(seat,thread,piping,.009,32);
  for(const dx of [-.102,0,.102])ball(seat,brass,.34+dx,.176,-.092,.012,.007,.012);

  const climber=new THREE.Group();climber.name='Flowering vines on the fixed frame';frame.add(climber);
  let flowers=0;
  function posy(p,angle,r,color){
    const cluster=new THREE.Group();cluster.name='Five-petal climbing rose';cluster.position.copy(p);cluster.rotation.set(-.24,angle,.34*Math.sin(p.y*9));climber.add(cluster);
    for(let j=0;j<5;j++){
      const a=j/5*Math.PI*2;
      const petal=mesh(petalGeo,bloom[color],cluster,Math.cos(a)*r*.60,Math.sin(a)*r*.60,r*.14);
      petal.scale.set(r*.57,r*.37,r*.20);petal.rotation.z=a;
    }
    ball(cluster,center,0,0,r*.32,r*.27,r*.27,r*.21);flowers++;
  }
  function dress(curve,side,last,offset){
    const points=curve.getPoints(22);line(climber,stem,points,.022,32);
    for(let j=1;j<=last;j++){
      const t=offset+(1-offset)*j/(last+1),p=curve.getPoint(t),a=j*2.39996,reach=.077+(j%4)*.016;
      const tip=p.clone().add(V(Math.cos(a)*reach,(j%2?-.09:.047)-(t>.80?.07:0),Math.sin(a)*reach+.052));
      leaf(climber,p,tip,.035+j%3*.008,vineLeaf[j%3]).name='Climbing vine leaf';
      if(j%3===0||t>.78&&j%2===0){
        const bud=p.clone().add(V(Math.cos(a+.6)*.061,-.018,.11+.019*(j%3)));
        line(climber,stem,[p,p.clone().lerp(bud,.5).add(V(0,.018,0)),bud],.008,5);
        posy(bud,side*.43+.12*Math.sin(j),.051+(j%4)*.010,(Math.floor(j/3)+(side===1?1:0))%3);
      }
    }
  }
  for(const side of [-1,1]){
    const climberPath=Array.from({length:24},(_,i)=>{
      const t=i/23,a=t*Math.PI*(side===1?7:5)+side,z=.46*(1-t);
      return V(side*(.963-.052*t)+Math.sin(a)*.066,.025+2.16*t,z+Math.cos(a)*.091);
    });
    dress(new THREE.CatmullRomCurve3(climberPath),side,side===1?29:18,.04);
    const reach=side===1?.66:.38;
    const crown=[V(side*.932,2.16,.045),V(side*.85,2.248,.072),V(side*(.94-reach*.48),2.258,.093),V(side*(.94-reach*.77),2.221,.151),V(side*(.94-reach),2.051,.135)];
    dress(new THREE.CatmullRomCurve3(crown),side,side===1?13:8,0);
  }

  // Small curios at the frame edge, away from the swinging envelope.
  const curios=new THREE.Group();curios.name='Wind chime and little brass lantern';frame.add(curios);
  const chime=new THREE.Group();chime.name='Thimble wind chime';chime.position.set(.927,1.94,-.118);curios.add(chime);
  line(chime,thread,[V(0,.199,0),V(.009,.093,0),V(0,0,0)],.009,6);
  shaft(chime,brass,0,0,0,.032,.096,.051,12);
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5+.6,x=Math.cos(a)*.064,z=Math.sin(a)*.064,h=.128+i*.029;
    line(chime,thread,[V(x*.7,0,z*.7),V(x,-.06,z),V(x,-.14,z)],.004,5);
    shaft(chime,brass,x,-.14-h/2,z,.013,.017,h,8);
    ball(chime,indigo,x,-.145-h,z,.018,.018,.018);
  }
  const lantern=new THREE.Group();lantern.name='Unlit amber-glass keepsake lantern';lantern.position.set(.88,.025,.636);lantern.rotation.y=.32;curios.add(lantern);
  const amber=mat('#a1764e',{roughness:.55,metalness:.09,emissive:'#795233',emissiveIntensity:.13});
  box(lantern,endWood,0,.052,0,.196,.071,.178);box(lantern,amber,0,.173,0,.138,.190,.121);
  for(const x of [-.077,.077])for(const z of [-.069,.069])box(lantern,brass,x,.174,z,.023,.210,.024);
  shaft(lantern,brass,0,.298,0,.038,.124,.069,4).rotation.y=Math.PI*.25;
  torus(lantern,brass,0,.357,0,.039,.009);
  const pots=new THREE.Group();pots.name='Stitched pots beside the swing';root.add(pots);
  const [wide,tall]=['pot-b','pot-a'].map(id=>furniturePlans.find(p=>p.id===id));
  for(const [i,p] of [wide,tall].entries()){
    const g=new THREE.Group();g.position.set(p.x,.15,p.z);pots.add(g);
    const r=i?.25:.176,h=i?.44:.28;
    const profile=[[.01,0],[r*.77,0],[r*.90,.028],[r,h*.91],[r*1.05,h*.96],[r*1.04,h],[r*.88,h],[r*.86,h-.045],[.01,h-.045]];
    mesh(new THREE.LatheGeometry(profile.map(([a,b])=>new THREE.Vector2(a,b)),32),i?clay:rind,g);
    shaft(g,soil,0,h-.047,0,r*.86,r*.80,.012,24);
    for(let j=0;j<12;j++){
      const a=j/12*Math.PI*2;
      const stitch=box(g,i?brass:clay,Math.sin(a)*r*.96,h*.79,Math.cos(a)*r*.96,.026,.035,.008);stitch.rotation.y=a;
    }
    for(let j=0;j<(i?7:5);j++){
      const a=j*2.39996+i,t=.090+.02*(j%3),start=V(Math.cos(a)*t,h-.045,Math.sin(a)*t),end=start.clone().add(V(Math.cos(a)*(i?.147:.086),.16+(j%4)*.051,Math.sin(a)*(i?.145:.086)));
      leaf(g,start,end,.048+(j%3)*.01,leafy);
    }
    if(i){
      const spindle=new THREE.Group();spindle.name='Button-spool plant marker';g.add(spindle);spindle.position.set(.021,h-.05,0);spindle.rotation.z=-.21;
      shaft(spindle,brass,0,.243,0,.013,.015,.50);
      shaft(spindle,indigo,0,.40,0,.070,.070,.133);shaft(spindle,brass,0,.325,0,.085,.085,.020);shaft(spindle,brass,0,.478,0,.088,.088,.020);
      const wrap=[];for(let j=0;j<=64;j++){const u=j/64,a=u*Math.PI*16;wrap.push(V(.073*Math.cos(a),.337+u*.128,.073*Math.sin(a)));}
      line(spindle,thread,wrap,.005,65);
      const button=torus(spindle,brass,0,.529,.016,.056,.010);button.rotation.x=.18;
      line(spindle,thread,[V(-.031,.554,.020),V(.015,.531,.026),V(.032,.509,.020)],.004,6);
    }
  }
  const slate=bounce.receive(mat('#817b87')),purpleSlate=bounce.receive(mat('#796879'));
  const stepping=new THREE.Group();stepping.name='Mossy stepping-stone spur';root.add(stepping);
  const moss=[bounce.receive(mat('#425a45')),bounce.receive(mat('#586949')),bounce.receive(mat('#67775c'))];
  const leafInk=bounce.receive(mat('#4c495f',{side:THREE.DoubleSide})),pollen=mat('#ad8e4c');
  const chips=new THREE.IcosahedronGeometry(1,0),petal=new THREE.SphereGeometry(1,7,4);
  const mossCushion=(x,z,r,i)=>{
    const o=mesh(chips,moss[i%3],root,x,.131,z);o.scale.set(r,.046+r*.08,r*.84);o.rotation.y=i*2.39996;return o;
  };
  for(const [i,p] of swingApproach.entries()){
    const stone=mesh(new THREE.CylinderGeometry(p.r,p.r*.95,.042,6),i%3?slate:purpleSlate,stepping,p.x,.163+i*.004,p.z);
    stone.scale.z=.78;stone.rotation.y=.15+i*1.06;
    if(i%2===0)mossCushion(p.x+.05,p.z+.21,.10,i);
  }
  const placements=swingBeds.map((p,index)=>{
    for(let k=0;k<19;k++){
      const theta=k*2.39996+index,reach=Math.sqrt(k/19)*(p.r-.14);
      const x=p.x+Math.cos(theta)*reach,z=p.z+Math.sin(theta)*reach;
      mossCushion(x,z,.095+(k%3)*.022,k+index);
      if(k%2===0)for(let j=0;j<3;j++){
        const a=theta+j*Math.PI*2/3,l=mesh(petal,leafInk,root,x+Math.cos(a)*.039,.192,z+Math.sin(a)*.039);
        l.scale.set(.039,.012,.063);l.rotation.set(.23,-a+Math.PI/2,.09);
      }
    }
    return {...p,kind:'moss-and-starflowers'};
  });

  // A low, irregular ribbon of night flowers. Keep the footings, the arc
  // under the seat and the continuous flagstone approach free at all heights.
  const border=new THREE.Group();border.name='Swing nook nightflower border';root.add(border);
  const foliage=['#354c47','#4c6151','#51475e'].map(c=>bounce.receive(mat(c,{side:THREE.DoubleSide,roughness:.96})));
  const petals=[['#8f75a8','#c5abdc','#9379b0'],['#c5c1c6','#e1dccf','#adaac8'],['#a87194','#cb98b3','#ad769c']].map(([a,b,trace])=>[
    bounce.receive(mat(a,{roughness:.89,side:THREE.DoubleSide,emissive:trace,emissiveIntensity:.045})),
    bounce.receive(mat(b,{roughness:.85,side:THREE.DoubleSide,emissive:trace,emissiveIntensity:.115}))
  ]);
  const makings=[pollen,mat('#694b71'),mat('#9e7d87')];
  const narrowLeaf=new THREE.SphereGeometry(1,6,4);
  const protectedProps=[...furniturePlans.filter(p=>p!==plan),...topiaryPlans,scarletTreePlan,...lampPlans.map(p=>({...p,r:.24})),...treePlans.map(([x,z])=>({x,z,r:.49})),...neighbors];
  const c=Math.cos(plan.angle),s=Math.sin(plan.angle),fromSwing=(x,z)=>({x:c*(x-plan.x)-s*(z-plan.z),z:s*(x-plan.x)+c*(z-plan.z)});
  const margin=(x,z)=>{const p=fromSwing(x,z);return Math.hypot(Math.max(0,Math.abs(p.x)-1.075),Math.max(0,Math.abs(p.z)-.69));};
  const clear=(x,z,r)=>margin(x,z)>r+.045&&
    (x/(islandPlan.fenceX-r-.17))**2+(z/(islandPlan.fenceZ-r-.22))**2<1&&
    !isPath(x,z,r+.04)&&!inBed(x,z,r+.06)&&!containsPond(x,z,r+.12)&&
    !swingApproach.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r+.035)&&
    !protectedProps.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r+.06);
  const flowerPlacements=[];
  const noise=(i,j,salt=0)=>{const n=Math.sin(i*129.13+j*311.71+salt*15.29)*43758.5453;return n-Math.floor(n);};
  for(let j=0;j<15;j++)for(let i=0;i<21;i++){
    const x=.87+i*.258+(noise(i,j)-.5)*.15,z=7.15+j*.242+(noise(i,j,1)-.5)*.135;
    const p=fromSwing(x,z),size=.073+noise(i,j,2)*.021,r=size*1.25+.027;
    const drift=(p.x/3.24)**2+((p.z-.26)/2.22)**2;
    if(drift>1.06+noise(i,j,3)*.12||!clear(x,z,r)||flowerPlacements.some(p=>Math.hypot(x-p.x,z-p.z)<.174))continue;
    const hue=Math.sin(x*2.3-z*2.14)+.62*Math.cos(z*4.3),kind=hue>.66?1:hue<-.48?2:0;
    const low=margin(x,z)<.44||swingApproach.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.25);
    const h=(low?.18:.24)+noise(i,j,4)*(low?.10:.16),a=noise(i,j,5)*Math.PI*2;
    const base=V(x,.138,z),lift=V(x+.032*Math.cos(a),base.y+h,z+.032*Math.sin(a));
    line(border,foliage[kind], [base,base.clone().lerp(lift,.54),lift],.007,4);
    for(const side of [-1,1]){
      const d=a+side*1.3,m=mesh(narrowLeaf,foliage[kind],border,x+Math.cos(d)*.051,.186+h*(side<0?.27:.43),z+Math.sin(d)*.051);
      m.scale.set(.027,.011,.070);m.rotation.set(.30,-d+Math.PI/2,-.16);
    }
    const g=new THREE.Group();g.position.copy(lift);g.rotation.set(.19*Math.sin(a),a,.26*Math.cos(a));border.add(g);
    const petalCount=kind===2?6:5;
    for(let k=0;k<petalCount;k++){
      const b=k*Math.PI*2/petalCount,m=mesh(petal,petals[kind][(i+j+k)%3===0?1:0],g,Math.cos(b)*size*.60,.013,Math.sin(b)*size*.60);
      m.scale.set(size*(kind===1?.32:.43),size*.16,size*.69);m.rotation.set(-.27,-b+Math.PI/2,0);
    }
    const disk=mesh(petal,makings[kind],g,0,.022,0);disk.scale.set(size*.32,.010,size*.32);
    if(!low&&(i+j*2)%5===0){
      const q=V(x-.035*Math.cos(a),lift.y+.07,z-.035*Math.sin(a));line(border,foliage[kind],[base,base.clone().lerp(q,.60),q],.005,4);
      const bud=mesh(petal,petals[kind][0],border,q.x,q.y,q.z);bud.scale.set(.025,.037,.023);bud.rotation.z=.29;
    }
    flowerPlacements.push({x,z,r,kind,h});
  }
  function update(time,reduced=false){
    pivot.rotation.x=reduced?0:Math.sin(time*1.36)*.071+Math.sin(time*.54)*.010;
  }
  return {root,swing,frame,pivot,seat,climber,curios,pots,stepping,placements,border,flowerPlacements,update,
    footprint:[...swingApproach,...swingBeds,...flowerPlacements],snapshot:()=>({stones:swingApproach.length,beds:placements.length,flowers,groundFlowers:flowerPlacements.length,angle:+pivot.rotation.x.toFixed(4)})};
}
