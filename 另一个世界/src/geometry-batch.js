import {BufferAttribute,BufferGeometry,Matrix3} from 'three';

// Bake directly into the final buffers. Even a mixed batch stays indexed:
// non-indexed sources contribute sequential indices, never duplicate vertices.
export function bakeBatch(entries,material){
  let vertexCount=0,indexCount=0,indexed=false;
  for(const {geometry,indices} of entries){
    const count=geometry.attributes.position.count,index=indices??geometry.index?.array;
    vertexCount+=count;indexCount+=index?.length??count;indexed||=!!index;
  }
  const index=indexed?new (vertexCount>65536?Uint32Array:Uint16Array)(indexCount):null;
  const names=new Set();
  for(const {geometry,constants} of entries){
    for(const name of Object.keys(geometry.attributes))if(name!=='color'||material.vertexColors)names.add(name);
    if(constants)for(const name of Object.keys(constants))names.add(name);
  }
  // Missing colors previously defaulted to white; missing UVs to zero.
  if(material.vertexColors)names.add('color');
  const data=Array.from(names,name=>{
    const source=entries.find(({geometry,constants})=>geometry.attributes[name]||constants?.[name]);
    const size=source?.geometry.attributes[name]?.itemSize??source?.constants?.[name]?.length??3;
    return {name,size,array:new Float32Array(vertexCount*size)};
  });
  const normalMatrix=new Matrix3();
  let offset=0,start=0;
  for(const {geometry,transform,indices,constants} of entries){
    const count=geometry.attributes.position.count,indexSource=indices??geometry.index?.array;
    const m=transform.elements,n=normalMatrix.getNormalMatrix(transform).elements;
    for(const {name,size,array} of data){
      const d=offset*size,constant=constants?.[name],attribute=geometry.attributes[name],src=attribute?.array;
      if(constant){
        for(let i=d;i<d+count*size;i+=size)array.set(constant,i);
      }else if(!src){
        if(name==='color')array.fill(1,d,d+count*size);
      }else if(name==='position'){
        for(let i=0,j=d;i<src.length;i+=3,j+=3){
          const x=src[i],y=src[i+1],z=src[i+2];
          array[j]=m[0]*x+m[4]*y+m[8]*z+m[12];
          array[j+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
          array[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
        }
      }else if(name==='normal'){
        for(let i=0,j=d;i<src.length;i+=3,j+=3){
          const x=src[i],y=src[i+1],z=src[i+2],nx=n[0]*x+n[3]*y+n[6]*z,ny=n[1]*x+n[4]*y+n[7]*z,nz=n[2]*x+n[5]*y+n[8]*z;
          const scale=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
          array[j]=nx*scale;array[j+1]=ny*scale;array[j+2]=nz*scale;
        }
      }else if(attribute.normalized){
        for(let i=0;i<count;i++)for(let j=0;j<size;j++)array[d+i*size+j]=attribute.getComponent(i,j);
      }else array.set(src,d);
    }
    if(index){
      if(indexSource)for(let i=0;i<indexSource.length;i++)index[start++]=offset+indexSource[i];
      else for(let i=0;i<count;i++)index[start++]=offset+i;
    }
    offset+=count;
  }
  const result=new BufferGeometry();
  if(index)result.setIndex(new BufferAttribute(index,1));
  for(const {name,size,array} of data)result.setAttribute(name,new BufferAttribute(array,size));
  result.computeBoundingSphere();
  return result;
}
