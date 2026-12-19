import * as THREE from 'three';

// Individual closed doors sit above the porch, with a real frame and inset
// panels. Their thresholds share the same levels as the stair and paving plan.
export function createEntrance({parent,plan,M,mat,mesh,box,ball,line,rod,V}){
  const g=new THREE.Group();g.name=`${plan.kind} carved front door`;g.position.set(0,.735,plan.front+.105);parent.add(g);
  const trim=mat('#c3b3a6'),shadow=mat('#242733'),copper=mat('#ac9166',{metalness:.38,roughness:.76});
  const paint=mat(plan.kind==='palace'?'#58777c':plan.kind==='theatre'?'#815569':'#667c67');
  const inset=mat(plan.kind==='palace'?'#3d5860':plan.kind==='theatre'?'#593c56':'#455c54');
  const hero=plan.kind==='palace';
  const glass=hero?mat('#d8b98b',{emissive:'#ffb669',emissiveIntensity:.92,roughness:.45}):mat('#8d9c95',{roughness:.38,metalness:.12});
  const w=plan.kind==='palace'?1.02:.94,h=1.81,r=w/2,spring=h-r;
  const arch=new THREE.Shape();arch.moveTo(-r,0);arch.lineTo(r,0);arch.lineTo(r,spring);arch.absarc(0,spring,r,0,Math.PI,false);arch.closePath();
  mesh(new THREE.ExtrudeGeometry(arch,{depth:.09,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1}),paint,g,0,0,.018);
  const frame=[];frame.push(V(-r-.075,0,.09),V(-r-.075,spring,.09));for(let k=0;k<=24;k++){const a=Math.PI-k/24*Math.PI;frame.push(V(Math.cos(a)*(r+.075),spring+Math.sin(a)*(r+.075),.09));}frame.push(V(r+.075,0,.09));line(g,trim,frame,.052,40);
  // Fine fanlight glass and leadwork above the wooden door rail.
  const fan=new THREE.Shape();fan.moveTo(-r+.075,spring);fan.absarc(0,spring,r-.075,Math.PI,0,true);fan.closePath();mesh(new THREE.ShapeGeometry(fan,20),glass,g,0,0,.125).name=hero?'Palace door fanlight':'Inset fanlight';
  box(g,copper,0,spring,.145,w-.08,.045,.025);
  for(let k=1;k<=5;k++){const a=k/6*Math.PI;rod(g,copper,[0,spring,.15],[Math.cos(a)*(r-.09),spring+Math.sin(a)*(r-.09),.15],.012,.008,5);}
  const panel=(x,y,pw,ph)=>{box(g,trim,x,y,.123,pw+.038,ph+.045,.028);box(g,inset,x,y,.143,pw,ph,.016);box(g,paint,x,y-.015,.154,pw-.055,ph-.075,.012);};
  if(plan.kind==='palace'){
    for(const x of [-.235,.235]){panel(x,.35,.33,.43);panel(x,.94,.33,.56);}
    box(g,copper,0,.65,.166,.022,1.27,.018);box(g,copper,-.21,.62,.184,.23,.035,.022);
    mesh(new THREE.TorusGeometry(.055,.011,5,18),copper,g,.22,.98,.195);ball(g,copper,.22,1.05,.183,.025,.03,.015);
  }else if(plan.kind==='theatre'){
    for(const x of [-.20,.20])panel(x,.65,.28,1.00);
    for(const side of [-1,1]){const p=[];for(let k=0;k<=20;k++){const t=k/20,a=t*Math.PI*2,r=.07*(1-t*.8);p.push(V(side*.20+Math.cos(a)*r,.86+Math.sin(a)*r,.18));}line(g,copper,p,.009,20);}
    box(g,copper,.29,.87,.183,.055,.18,.018);ball(g,copper,.29,.86,.222,.033,.033,.03);
  }else{
    panel(0,.68,.67,1.03);
    for(const y of [.38,.88]){const q=box(g,copper,0,y,.185,.17,.17,.02);q.rotation.z=Math.PI/4;}
    for(const y of [.27,1.12])box(g,copper,-.32,y,.185,.13,.027,.018);ball(g,copper,.29,.78,.21,.035);
  }
  for(const x of [-r-.1,r+.1])box(g,trim,x,.10,.065,.15,.20,.18);
  box(g,M.stone2,0,-.025,.13,w+.29,.07,.34);
  g.userData.threshold=.735;g.userData.front=plan.front;
  return g;
}

export function createPorch({parent,plan,width,M,mat,mesh,box,ball,line,rod,V}){
  const g=new THREE.Group();g.name=`${plan.kind} aligned porch and stair`;parent.add(g);
  const stone=mat('#85818a'),edge=mat('#aca095'),wood=mat('#625363'),grain=mat('#493d4f');
  const hero=plan.kind==='palace',stairLip=hero?mat('#bcaa96',{roughness:.81}):edge;
  const top=.73,front=plan.porchEdge,back=plan.stairBack,postX=width/2-.08,base=(.223-.19)/(plan.scale||1);
  box(g,wood,0,top-.09,plan.porchCenter,width+.3,.18,1.64);
  // Continuous stacked risers prevent floating thin slabs and hidden steps.
  for(let k=0;k<4;k++){
    const near=back+plan.stairRun*(1-k/4),far=back-.055,height=base+(top-base)*(k+1)/4;
    box(g,stone,0,(height-.02)/2,(near+far)/2,plan.stairWidth+.12*(1-k/4),height+.02,near-far);
    box(g,stairLip,0,height-.014,near-.045,plan.stairWidth+.14*(1-k/4),hero?.037:.028,.11);
  }
  for(let k=0;k<Math.ceil((width+.2)/.19);k++){
    const x=-(width+.1)/2+k*.19;line(g,grain,[V(x,top+.006,plan.front+.12),V(x+.012,top+.006,front-.05)],.006,5);
  }
  if(hero){
    const runner=mat('#594956',{roughness:.98}),welt=mat('#967b75',{roughness:.96});
    box(g,runner,0,top+.010,(plan.front+front)/2,.76,.019,front-plan.front-.12).name='Palace porch runner';
    for(const side of [-1,1])box(g,welt,side*.36,top+.021,(plan.front+front)/2,.022,.009,front-plan.front-.15);
  }
  // Rails follow the stair pitch and leave a generous central opening.
  for(const s of [-1,1]){
    const x=s*(plan.stairWidth/2+.09);
    for(const [z,y] of [[back,.73],[plan.foot-.12,.25]]){rod(g,M.iron,[x,y,z],[x,y+.63,z],.026,.018,6);ball(g,M.gold,x,y+.64,z,.04,.045,.04);}
    line(g,M.iron,[V(x,.90+.51,back-.07),V(x,.88,plan.foot-.12)],.028,12);
    box(g,M.trim,s*postX,1.7,front-.18,.09,2.2,.09);
    for(let k=0;k<3;k++)ball(g,M.trim,s*postX,1+k*.65,front-.18,.08,.09,.08);
    line(g,M.trim,[V(s*postX,2.29,front-.18),V(s*(postX-.16),2.58,front-.18),V(s*(postX-.44),2.7,front-.18)],.033,12);
    for(let j=0;j<3;j++)rod(g,M.trim,[s*postX,.73,front-.61+j*.14],[s*postX,1.39,front-.61+j*.14],.018);
    box(g,M.trim,s*postX,1.43,front-.46,.07,.065,.5);
  }
  const awning=box(g,M.roof2,0,2.78,plan.porchCenter-.05,width+.6,.16,1.9);awning.rotation.x=.13;
  for(let i=0;i<18;i++)ball(g,M.trim,-width/2+i*width/17,2.68,front+.09,.075,.13,.05);
  box(g,M.trim,0,2.8,front+.1,width+.75,.12,.1);
  return g;
}
