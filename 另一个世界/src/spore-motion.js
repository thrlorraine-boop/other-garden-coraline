// Polynomial and sinusoidal terms describe both GPU motion and the audit
// sampler. [amplitude, age power, frequency, phase multiplier, phase offset].
// A zero frequency and phase multiplier produces a plain polynomial term.
const term=(a,p=0,f=0,m=0,o=0)=>[a,p,f,m,o];
export const sporeMotions=[
  {name:'Moon-silk pollen',axes:[
    [term(1.15,1,0,1),term(.17,1,6,1)],
    [term(.28,1),term(.16,1,7,1)],
    [term(1.03,1,0,1,Math.PI/2),term(.13,1,5,1)] ]},
  {name:'Velvet spore clusters',axes:[
    [term(.70,.7,1.65,1)],
    [term(.49,1),term(.13,1,4,1)],
    [term(.61,.7,1.65,1,Math.PI/2)] ]},
  {name:'Cracked amber cinders',axes:[
    [term(.27,1,8,1)],
    [term(2.9,1),term(-.95,2)],
    [term(.29,1,6,1,Math.PI/2)] ]},
  {name:'Broken pearl ripples',axes:[
    [term(.72,1,4,1,Math.PI/2)],
    [term(-.027),term(.065,0,Math.PI)],
    [term(.72,1,4,1)] ]},
  {name:'Folded heart petals',axes:[
    [term(.18,1,5,1),term(.32,1)],
    [term(-.24,1),term(-1.34,2)],
    [term(.21,1,5,1,Math.PI/2)] ]},
  {name:'Silver parachute seeds',axes:[
    [term(1.86,1),term(.14,1,7,1)],
    [term(.32,1),term(.25,1,6,1)],
    [term(.52,1,4,1),term(.14,1,0,1)] ]},
  {name:'Spiralling stitch sparks',axes:[
    [term(.16,0,9,1,Math.PI/2),term(.39,1,9,1,Math.PI/2)],
    [term(.21,0,5,1),term(.18,1)],
    [term(.16,0,9,1),term(.39,1,9,1)] ]},
  {name:'Crimson veined leaflets',axes:[
    [term(.75,1,0,1),term(.20,1,7,1)],
    [term(-.30,1),term(-1.17,2)],
    [term(.71,1,0,1,Math.PI/2),term(.18,1,6,1)] ]}
];
export function sporeOffset(type,age,phase){return sporeMotions[type].axes.map(axis=>axis.reduce((sum,[a,p,f,m,o])=>sum+a*Math.pow(age,p)*(f||m||o?Math.sin(age*f+phase*m+o):1),0));}
const gl=n=>Number.isInteger(n)?`${n}.`:String(n);
export const sporeMotionGLSL=sporeMotions.map((spec,i)=>`${i?'else ':''}if(species==${i}){offset=vec3(${spec.axes.map(axis=>axis.map(([a,p,f,m,o])=>`(${gl(a)}*${p===0?'1.':p===1?'age':`pow(age,${gl(p)})`}${f||m||o?`*sin(age*${gl(f)}+phase*${gl(m)}+${gl(o)})`:''})`).join('+')).join(',')});}`).join('\n');
