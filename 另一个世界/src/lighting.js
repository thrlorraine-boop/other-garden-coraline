import * as THREE from 'three';
import {defaultAtmosphere} from './defaults.js';

// Finite easing keeps the glass and its cast light on one curve, including
// reversals midway through a fade. Lighting changes remain usable while paused.
export function lightFade(duration=2.2,initial=1,offDuration=duration){
  let from=initial,to=initial,age=duration,value=initial,span=duration;
  return {set(on){const next=on?1:0;if(next===to)return;from=value;to=next;age=0;span=on?duration:offDuration;},update(dt){age=Math.min(span,age+Math.max(0,dt));const t=age/span,e=t*t*t*(t*(t*6-15)+10);value=from+(to-from)*e;return value;},get value(){return value;},get target(){return to;},get fading(){return age<span;}};
}

export function createNightLighting({scene,renderer,facade,windowMaterial,palaceGlazing=[],palaceMoonTrim=[],windowHaze,windows,lanternMaterial,lanterns,moon,moonCraters,halo,spores,ghosts,coldLights,garden}){
  const groups={moon:lightFade(2.6,1,1.6),windows:lightFade(2.5,1,1.5),facade:lightFade(2.2,1,1.4),lanterns:lightFade(2.1,1,1.26),pumpkins:lightFade(2.4),spores:lightFade(1.8),ghosts:lightFade(2.8,1,2.3)};
  const fades=Object.values(groups);
  const baseWindows=windows.map(l=>l.intensity),windowCold=new THREE.Color('#171a28'),windowWarm=new THREE.Color('#d99b59'),lampCold=new THREE.Color('#1c202b'),lampWarm=new THREE.Color('#e9ad62');
  const palaceWarm=new THREE.Color('#ebbd79');
  const haloFull=new THREE.Color('#ffffff'),haloEclipse=new THREE.Color('#7cd6c0');
  let moonStrength=defaultAtmosphere.moonStrength,haze=defaultAtmosphere.haze;
  renderer.toneMappingExposure=1.22;
  function update(dt,doorstep=0){
    for(const f of fades)f.update(dt);
    const moonOn=groups.moon.value,m=moonOn*moonStrength,w=groups.windows.value,l=groups.lanterns.value,p=groups.pumpkins.value;
    coldLights.forEach(({light,base})=>light.intensity=base*m);
    // A restrained cool return on the most exposed roof edges follows moonlight.
    for(const [i,trim] of palaceMoonTrim.entries())trim.emissiveIntensity=(i===0?.055:.075)*m;
    windowMaterial.emissiveIntensity=2.28*w*(1-.24*doorstep);windowMaterial.color.copy(windowCold).lerp(windowWarm,w);
    for(const [i,glass] of palaceGlazing.entries()){
      glass.emissiveIntensity=(i===0?3.06:.92)*w*(1-.27*doorstep);
      glass.color.copy(windowCold).lerp(palaceWarm,w);
    }
    windowHaze?.setLevel(w*(1-.32*doorstep));facade?.setLevel(groups.facade.value,doorstep);
    windows.forEach((light,i)=>light.intensity=baseWindows[i]*w);
    lanternMaterial.emissiveIntensity=2.7*l;lanternMaterial.color.copy(lampCold).lerp(lampWarm,l);
    lanterns.forEach(lamp=>{lamp.bulb.intensity=lamp.base*l;});
    const eclipseFromStrength=1-THREE.MathUtils.smoothstep(moonStrength,.18,.72);
    const eclipse=Math.max(eclipseFromStrength,(1-moonOn)*.75);
    const moonVis=THREE.MathUtils.smoothstep(moonStrength,0,.14)*(moonOn**2.2);
    moon.emissiveIntensity=.75*m;moonCraters.emissiveIntensity=.3*m;
    if(moon.uniforms){
      moon.uniforms.uStrength.value=moonStrength;
      moon.uniforms.uMoonOn.value=moonOn;
      moon.uniforms.uEclipse.value=eclipse;
      moon.uniforms.uVisibility.value=moonVis;
    }
    halo.material.opacity=(.28+.42*moonStrength)*moonVis;
    if(halo.material.color)halo.material.color.copy(haloFull).lerp(haloEclipse,eclipse*.82);
    garden.setBridgeLightLevel(l);
    garden.setPumpkinLightLevel(p);
    const magic=garden.luminousLevel();
    garden.setWaterLight({moon:m,magic,lamps:l,windows:w,pumpkins:p});
    spores.setLighting(groups.spores.value);
    ghosts?.setLighting(groups.ghosts.value);
    // Fog follows the available light, rather than lifting unlit geometry.
    scene.fog.density=.003+haze*.024;scene.fog.color.setRGB(.008+.009*m,.007+.008*m,.019+.02*m);
    return {moon:+m.toFixed(3),windows:+w.toFixed(3),lanterns:+l.toFixed(3),pumpkins:+p.toFixed(3),spores:+groups.spores.value.toFixed(3),facade:+groups.facade.value.toFixed(3),ghosts:+groups.ghosts.value.toFixed(3)};
  }
  return {groups,update,fading:()=>fades.some(f=>f.fading),set:(id,on)=>groups[id]?.set(on),setMoonStrength:v=>moonStrength=THREE.MathUtils.clamp(v,0,1),setHaze:v=>haze=THREE.MathUtils.clamp(v,0,1)};
}
