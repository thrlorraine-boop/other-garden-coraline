import * as THREE from 'three';
import {scarletTreePlan} from './layout.js';

export function createScarletTree({scene,zone,plant,head,mark,taper,M,mat,mesh,ball,line,leaf,rand,V}){
  const {x,z,h}=scarletTreePlan,root=new THREE.Group();root.position.set(x,.12,z);root.name='Scarlet lantern tree: twisted trunk';scene.add(root);
  const TAU=Math.PI*2,bark=mat('#614542'),ridge=mat('#926b5b'),base=mat('#584338');
  const trunk=[V(),V(-.13,h*.22,.08),V(-.20,h*.46,0),V(.19,h*.68,.08),V(.04,h*.88,.15),V(-.25,h*1.04,.21)];
  taper(root,bark,trunk,.206,.019,29);
  const spine=new THREE.CatmullRomCurve3(trunk);
  for(let k=0;k<6;k++){
    const a=k*2.39996,pts=[];
    for(let i=0;i<=9;i++){const t=i/10,p=spine.getPointAt(t),r=.193*(1-t)+.015;pts.push(p.add(V(Math.cos(a+1.9*t)*r,0,Math.sin(a+1.9*t)*r)));}
    line(root,k%2?base:ridge,pts,.010,12);
    const foot=V(Math.cos(a)*.66,.01,Math.sin(a)*.59);
    taper(root,bark,[V(0,.42,0),foot.clone().multiplyScalar(.52).add(V(0,.115,0)),foot],.076,.012,10);
  }
  const tint=['#652f42','#793b45','#8e4b50'];
  const leaves=tint.map((c,i)=>zone.material(mat(c,{vertexColors:true,emissive:['#bb566e','#c36769','#d37460'][i],emissiveIntensity:.41+i*.04,roughness:.82,side:THREE.DoubleSide})));
  const veins=zone.material(mat('#ca8074',{emissive:'#d7836d',emissiveIntensity:.55,roughness:.78}));
  const calyx=zone.material(mat('#611c33',{emissive:'#c54668',emissiveIntensity:.16,roughness:.82}));
  const seed=zone.material(mat('#d68165',{emissive:'#ff9c61',emissiveIntensity:1.28,roughness:.63}));
  const pith=zone.material(mat('#bd6755',{emissive:'#f35b58',emissiveIntensity:.40}));
  function blade(variant){
    const pos=[],uv=[],col=[],idx=[],rows=14,cols=6;
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const t=i/rows,u=j/cols*2-1,w=(.105+.017*variant)*Math.sin(t*Math.PI)**.82*(.69+.31*Math.sin(t*6*Math.PI+.22)**2);
      const arch=Math.sin(Math.PI*t),mid=.064*arch-.075*t*t;
      pos.push(u*w+.037*t*t*(variant-1),t*(.47+variant*.045),mid+.061*Math.abs(u)*arch-.017*u*arch);
      uv.push(j/cols,t);const tone=.70+.29*arch-.15*Math.abs(u);col.push(tone,tone*.85,tone*.87);
      if(i<rows&&j<cols){const n=i*(cols+1)+j;idx.push(n,n+1,n+cols+1,n+1,n+cols+2,n+cols+1);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  const blades=[0,1,2].map(blade),podGeo=new THREE.SphereGeometry(1,12,8),glints=[];
  for(let branch=0;branch<14;branch++){
    const u=branch/13,a=branch*2.39996,start=spine.getPointAt(.34+u*.59),reach=(1.14-.52*u)*(.83+.16*Math.sin(branch*2.1)**2);
    const tip=start.clone().add(V(Math.cos(a)*reach,.67-.24*u,Math.sin(a)*reach*.79));
    const elbow=start.clone().lerp(tip,.50).add(V(Math.cos(a)*.15,.015,Math.sin(a)*.12));
    taper(root,bark,[start,elbow,tip],.076-.036*u,.014,15);
    for(let twig=0;twig<4;twig++){
      const theta=a+(twig-1.5)*.97,anchor=elbow.clone().lerp(tip,.37+twig*.21),end=anchor.clone().add(V(Math.cos(theta)*(.35+twig*.055),.05+(twig%2)*.21,Math.sin(theta)*.32));
      taper(root,bark,[anchor,anchor.clone().lerp(end,.48).add(V(0,.088,0)),end],.023,.0055,8);
      const world=end.clone().add(root.position),p=plant(zone,world.x,world.y,world.z,1,branch*.065+twig*.04);
      const accented=(branch+twig*3)%11===2;
      p.g.userData.accent=[accented?1:0,(branch+twig)*.075,8.6+branch*.84,accented?.95:.23+(branch%5)*.044];
      for(let k=0;k<6;k++){
        const angle=theta+k*2.4,tilt=rand(.55,1.8),fan=head(p,V(Math.cos(angle)*.040,0,Math.sin(angle)*.04),V(tilt,angle,rand(-.3,.3))),i=(k+twig+branch)%3,s=rand(.85,1.16);
        const l=mesh(blades[i],leaves[i],fan);l.name='Folded copper-red lantern leaf';l.scale.setScalar(s);
        const axis=line(fan,veins,[V(0,0,.003),V(.004,.13,.049),V(.009,.29,.034),V(.017,.435,-.027)],.0056,9);axis.scale.setScalar(s);
        for(const side of [-1,1]){
          const vein=line(fan,veins,[V(.005,.115,.047),V(side*.052,.187,.060),V(side*.068,.235,.077)],.0028,5);
          vein.scale.setScalar(s);vein.userData.quality='full';
        }
        mark(fan);
      }
      if((branch+twig)%3!==1){
        const emitter=head(p,V(.021,-.19,.027),V(.15,theta,.14*Math.sin(theta)));
        line(p.g,pith,[V(),V(.054,-.105,.064),emitter.position],.011,6);
        const pod=mesh(podGeo,seed,emitter,0,-.071,0);pod.scale.set(.043,.099,.044);pod.name='Glowing scarlet seed lantern';
        for(let k=0;k<3;k++){
          const a=k*TAU/3,c=Math.cos(a),s=Math.sin(a);
          line(emitter,calyx,[V(0,.018,0),V(c*.039,-.051,s*.039),V(c*.042,-.097,s*.042),V(0,-.17,0)],.010,8);
        }
        mark(emitter);if(accented||twig===0&&branch===0)glints.push(emitter);
      }
      if(twig===0&&branch%3===0)leaf(root,tip,tip.clone().add(V(Math.cos(a)*.36,.26,Math.sin(a)*.26)),.13,ridge);
    }
  }
  for(let k=0;k<20;k++){const a=k*2.4;ball(scene,k%3?M.moss2:M.stone2,x+Math.cos(a)*.62,.14,z+Math.sin(a)*.55,.12,.065,.1);}
  for(const fan of [glints[0],glints[Math.floor(glints.length*.60)]])zone.spill(fan,V(.11,-.13,.14),.43,1.50,'#ff774e');
  return root;
}
