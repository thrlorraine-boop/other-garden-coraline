import * as THREE from 'three';
import {bridgeHeight} from './layout.js';

// Ornament stays outside the walkway: trailing leaves, woven planters and
// aged button charms give the bridge the feel of a miniature prop.
export function decorateBridge({bridge,M,mat,mesh,box,ball,line,rod,leaf,V}){
  const root=new THREE.Group();root.name='Ivy and button bridge ornaments';bridge.add(root);
  const ivy=mat('#526b60'),tips=mat('#7d8b73'),copper=mat('#a08a6b',{metalness:.23,roughness:.82}),basket=mat('#68544d'),pale=mat('#b9acb7');
  const records=[];
  for(const side of [-1,1]){
    const z=side*.98,points=[];
    for(let k=0;k<=70;k++){const x=-4.8+k*9.6/70;points.push(V(x,bridgeHeight(x)+.77+.06*Math.sin(x*2.5),z));}line(root,M.bark,points,.018,70);
    for(let k=0;k<38;k++){
      const x=-4.75+k*9.5/37,y=bridgeHeight(x)+.77+.06*Math.sin(x*2.5);
      for(const s of [-1,1]){const end=V(x+s*.10,y-.12-(k%3)*.018,z+side*(.07+(k%2)*.02));leaf(root,V(x,y,z),end,.052,k%5===0?tips:ivy);}
    }
    // Low woven baskets hang on the outer face, keeping the deck clear.
    for(const x of [-3.65,3.65]){
      const y=bridgeHeight(x)+.50,g=new THREE.Group();g.position.set(x,y,side*1.05);root.add(g);records.push({x,z:side*1.05,r:.23});
      mesh(new THREE.CylinderGeometry(.24,.15,.26,10,1,true),basket,g,0,-.13,side*.06);
      for(const yy of [-.04,-.13,-.24]){const r=.15+(yy+.26)/.26*.09,hoop=mesh(new THREE.TorusGeometry(r,.014,4,22),copper,g,0,yy,side*.06);hoop.rotation.x=Math.PI/2;}
      for(const s of [-1,1])line(g,copper,[V(s*.17,-.05,side*.04),V(s*.18,.23,-side*.04),V(s*.17,.40,-side*.10)],.011,8);
      for(let k=0;k<7;k++){const a=k*2.39996,end=V(Math.cos(a)*.26,-.04+(k%3)*.055,side*.10+Math.sin(a)*.15);leaf(g,V(0,-.03,side*.06),end,.065,ivy);if(k%2===0)for(let j=0;j<5;j++){const t=j/5*Math.PI*2;ball(g,pale,end.x+Math.cos(t)*.04,end.y+.03,end.z+Math.sin(t)*.04,.04,.017,.027);}}
    }
    for(const x of [-2.55,0,2.55]){
      const y=bridgeHeight(x)+.62;
      mesh(new THREE.TorusGeometry(.095,.015,5,22),copper,root,x,y,z+.015*side);
      for(const dx of [-.027,.027])for(const dy of [-.027,.027])ball(root,M.iron,x+dx,y+dy,z+.025*side,.012,.012,.008);
      rod(root,copper,[x,y+.10,z],[x,bridgeHeight(x)+.91,z],.009);
    }
  }
  // Amber caged lanterns with mismatched sewing charms. The photometric
  // source sits just inside each rail so the metal cage does not mask the deck.
  const brass=mat('#8c7052',{metalness:.37,roughness:.63}),enamel=mat('#70575a',{roughness:.67});
  const glass=mat('#653a22',{emissive:'#ffc185',emissiveIntensity:1.9,bumpMap:null,roughness:.44});
  const litColor=new THREE.Color('#c58856'),unlitColor=glass.color.clone();
  const fixtures=[],lights=[],intensity=2.25;
  for(const [i,[x,side]] of [[-4.40,1],[-1.43,-1],[1.43,1],[4.40,-1]].entries()){
    const y=bridgeHeight(x)+.48,z=side*1.07,g=new THREE.Group();g.position.set(x,y,z);root.add(g);
    fixtures.push({x,z,r:.215});
    line(root,brass,[V(x,bridgeHeight(x)+.95,side*.84),V(x,bridgeHeight(x)+.98,z),V(x,bridgeHeight(x)+.82,z),V(x,y+.24,z)],.027,12);
    mesh(new THREE.CylinderGeometry(.084,.141,.28,6),glass,g);
    mesh(new THREE.CylinderGeometry(.046,.171,.11,6),brass,g,0,.194,0);
    mesh(new THREE.CylinderGeometry(.141,.093,.059,6),brass,g,0,-.159,0);
    const rim=mesh(new THREE.TorusGeometry(.138,.012,4,18),enamel,g,0,-.119,0);rim.rotation.x=Math.PI/2;
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
      rod(g,brass,[s*.088,.137,c*.088],[s*.145,-.141,c*.145],.01,.009,5);
    }
    rod(g,brass,[0,-.166,0],[0,-.21,0],.012);
    if(i%2===0){const crescent=mesh(new THREE.TorusGeometry(.045,.009,5,14,Math.PI*1.46),brass,g,0,-.251,0);crescent.rotation.z=.58;}
    else ball(g,enamel,0,-.244,0,.033,.042,.018);
    const light=new THREE.PointLight('#ffd0a0',intensity,3.15,1.65);light.name='Low amber bridge wash';light.position.set(x,y+.12,side*.54);bridge.add(light);lights.push(light);
  }
  root.setLightLevel=level=>{glass.color.copy(unlitColor).lerp(litColor,level);glass.emissiveIntensity=1.9*level;for(const l of lights)l.intensity=intensity*level;};
  root.setLightLevel(1);
  root.userData.fixtures=fixtures;
  root.userData.planters=records;
  root.userData.clearWalkway=[...records,...fixtures].every(p=>Math.abs(p.z)-p.r>.79);
  return root;
}
