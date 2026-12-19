import {ShaderChunk} from 'three';

// This scene's point lights are local, unshadowed accents. Keep them in a
// uniform loop so the driver needn't compile a separate BRDF for each candle.
// Spot and directional shadow sampler indexing stays on Three's stock path.
export function useCompactPointLights(scene){
  let hasPointShadows=false;
  scene.traverse(o=>{if(o.isPointLight&&o.castShadow)hasPointShadows=true;});
  if(hasPointShadows)return;
  const source=ShaderChunk.lights_fragment_begin;
  const start=source.indexOf('#if ( NUM_POINT_LIGHTS > 0 )'),end=source.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )');
  if(start<0||end<=start)return;
  const compact=source.slice(start,end)
    .replace(/^[ \t]*#pragma unroll_loop_(?:start|end)[ \t]*$/gm,'')
    .replace(/^[ \t]*#if[^\n]*NUM_POINT_LIGHT_SHADOWS[^\n]*\n[\s\S]*?^[ \t]*#endif[^\n]*\n/gm,'')
    .replace('RE_Direct( directLight,','if ( directLight.visible ) RE_Direct( directLight,');
  // If a future Three update changes the chunk, leave it alone.
  if(compact.includes('UNROLLED_LOOP_INDEX')||!compact.includes('getPointLightInfo'))return;
  ShaderChunk.lights_fragment_begin=source.slice(0,start)+compact+source.slice(end);
}
