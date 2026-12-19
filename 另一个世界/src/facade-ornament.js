import * as THREE from 'three';

// Original carved set pieces borrow the residents' visual themes. All relief
// stays on the wood between windows, leaving the glowing glazing unobstructed.
export function createFacadeOrnament({roots,mat,mesh,box,ball,line,rod,leaf,V}){
  const chalk=mat('#c7b6a4'),paint=mat('#a798ac'),rosewood=mat('#a37f8d'),copper=mat('#9c815f',{metalness:.25,roughness:.8}),dark=mat('#51424e'),velvet=mat('#80505d'),sage=mat('#687c70');
  const groups=[];
  function flourish(parent,x,y,z,size=.25){
    for(const side of [-1,1]){const p=[];for(let i=0;i<=24;i++){const t=i/24,a=t*Math.PI*2.1,r=size*(1-t*.88);p.push(V(x+side*(size+Math.cos(a)*r),y+Math.sin(a)*r,z));}line(parent,copper,p,.012,24);}
  }
  function star(parent,x,y,z,r=.13,material=copper){
    const shape=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,rr=i%2?r*.42:r;i?shape.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):shape.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}shape.closePath();mesh(new THREE.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:false}),material,parent,0,0,z);
  }
  for(const [i,house] of roots.entries()){
    const g=new THREE.Group();g.name=['Carved palace woodwork','Velvet theatre wall ornaments','Painted mouse circus wall ornaments'][i];house.add(g);groups.push(g);
    const front=[1.84,1.72,1.68][i],half=[2.35,1.9,1.625][i];
    // Old corner blocks, pegged boards, a copper rain pipe and its curled shoe.
    for(const side of [-1,1])for(let k=0;k<(i===0?17:10);k++){
      const y=.62+k*.32;box(g,k%3?paint:chalk,side*(half-.035),y,front-.005,.17,.15,.08);
      if(k%2===0)ball(g,copper,side*(half-.035),y,front+.047,.013,.013,.009);
    }
    const pipeX=-half-.06,top=i===0?6.6:i===1?4.2:4.5;
    line(g,copper,[V(pipeX-.06,top,front-.1),V(pipeX,top-.3,front+.02),V(pipeX,.76,front+.02),V(pipeX+.12,.46,front+.25)],.025,24);
    for(let y=1;y<top;y+=1.25)box(g,dark,pipeX,y,front+.045,.105,.05,.075);
    if(i===0){
      // Lace-like bargeboards with hanging teardrops and a carved sunburst.
      for(const side of [-1,1]){
        const start=V(side*2.43,6.55,front+.08),end=V(.18,9.02,front+.08);
        line(g,chalk,[start,start.clone().lerp(end,.5),end],.055,20);
        for(let k=0;k<11;k++){const q=start.clone().lerp(end,(k+.4)/11);ball(g,paint,q.x,q.y-.065,q.z+.025,.075,.11,.035);rod(g,copper,[q.x,q.y-.04,q.z+.055],[q.x,q.y-.16,q.z+.055],.008);}
      }
      for(let k=0;k<9;k++){const x=-.8+k*.22,top=8.52-Math.abs(x-.1)*.5;rod(g,chalk,[x,7.93,front+.09],[x,top,front+.09],.018);ball(g,copper,x,top,front+.1,.028);}
      for(const [x,y] of [[0,3.95],[0,5.92],[-.8,6.75],[.98,6.75]]){
        ball(g,rosewood,x,y,front+.055,.24,.19,.025);const diamond=box(g,paint,x,y,front+.082,.19,.19,.025);diamond.rotation.z=Math.PI/4;
        leaf(g,V(x,y-.13,front+.11),V(x,y+.13,front+.12),.058,copper);flourish(g,x,y,front+.105,.11);
      }
      for(const y of [2.65,4.58])for(const side of [-1,1])for(let k=0;k<4;k++){
        const x=side*(.62+k*.38);line(g,chalk,[V(x-.11,y,front+.08),V(x,y-.11,front+.15),V(x+.11,y,front+.08)],.018,9);
      }
    }else if(i===1){
      // A scalloped theatre pelmet, carved fan and ribbons around the masks.
      for(let k=0;k<15;k++){const x=-1.72+k*.245;ball(g,velvet,x,4.22,front+.08,.15,.09,.035);ball(g,copper,x,4.14,front+.10,.021,.028,.018);}
      for(const side of [-1,1]){
        line(g,chalk,[V(side*1.88,4.24,front+.06),V(side*.78,5.48,front+.07),V(-.25,6.13,front+.06)],.044,18);
        line(g,velvet,[V(side*.65,3.73,front+.18),V(side*.8,3.52,front+.20),V(side*.64,3.32,front+.18)],.035,10);
        ball(g,copper,side*.67,3.38,front+.22,.045,.04,.02);
      }
      for(let k=0;k<9;k++){const a=.18*Math.PI+k*.08*Math.PI;rod(g,copper,[-.25,5.58,front+.10],[-.25+Math.cos(a)*.43,5.58+Math.sin(a)*.33,front+.10],.012,.006,5);}
      flourish(g,-.25,4.58,front+.12,.23);
      for(const side of [-1,1])for(const y of [1.1,1.65,2.2]){const x=side*.58;leaf(g,V(x,y,front+.09),V(x+side*.10,y+.23,front+.11),.055,sage);}
    }else{
      // Painted diamonds on the blank frieze, a ringmaster's star and mice.
      for(let k=0;k<9;k++){const x=-1.36+k*.34,diamond=box(g,k%2?velvet:paint,x,2.48,front+.05,.19,.25,.035);diamond.rotation.z=.13;ball(g,copper,x,2.48,front+.09,.025,.03,.01);}
      for(const [x,y] of [[0,4.23],[-.48,3.65],[.48,3.65],[-1.33,3.68],[1.33,3.68]])star(g,x,y,front+.13,.12,x===0?chalk:copper);
      for(const side of [-1,1]){
        const x=side*.37,y=2.78;ball(g,dark,x,y,front+.11,.105,.055,.025);ball(g,dark,x+side*.09,y+.04,front+.11,.048,.045,.025);ball(g,paint,x+side*.07,y+.10,front+.12,.027,.03,.02);
        line(g,copper,[V(x-side*.1,y,front+.11),V(x-side*.22,y+.04,front+.11),V(x-side*.22,y+.13,front+.11)],.009,9);
      }
      for(let k=0;k<8;k++){const a=k/8*Math.PI*2;flourish(g,Math.sin(a)*1.8,6.53,Math.cos(a)*1.8,.10);}
    }
  }
  return {groups,snapshot:()=>groups.map(g=>{let pieces=0;g.traverse(o=>{if(o.isMesh)pieces++;});return {theme:g.name,pieces};})};
}
