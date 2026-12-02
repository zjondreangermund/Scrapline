import * as THREE from "three";
import {toCreasedNormals} from "three/addons/utils/BufferGeometryUtils.js";
// Keep authored maps, colour, alpha, normals and UVs. Avoid making every surface
// read as chrome under a shared showroom environment.
export function tunePreparedFinish(model){
  const replacements=new Map(), smoothed=new Map();
  model.traverse(o=>{
    if(!o.isMesh)return;
    const convert=mat=>{
      if(!mat||!/^e92_paint(?:\.\d+)?$/i.test(mat.name))return mat;
      if(!replacements.has(mat)){
        const paint=new THREE.MeshPhysicalMaterial();THREE.MeshStandardMaterial.prototype.copy.call(paint,mat);paint.name='BodyPaintSecondary';replacements.set(mat,paint);
      }
      return replacements.get(mat);
    };
    o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);
    const mats=Array.isArray(o.material)?o.material:[o.material];
    // Repair faceted body lighting once at load, preserving panel creases and UVs.
    if(mats.some(m=>/bodypaint|carpaint/i.test(m?.name||''))&&o.geometry?.attributes.position&&!o.geometry.userData.preparedBodySmoothed){
      const original=o.geometry;
      if(!smoothed.has(original))smoothed.set(original,toCreasedNormals(original,Math.PI/4));
      o.geometry=smoothed.get(original);o.geometry.userData.preparedBodySmoothed=true;
      for(const m of mats)if(m)m.flatShading=false;
    }
  });
  replacements.forEach((replacement,original)=>original.dispose());
  const materials=new Set();
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat)materials.add(mat);});
  for(const mat of materials){
    const name=mat.name.toLowerCase();
    if(/bodypaint|carpaint/.test(name)){
      mat.roughness=Math.max(.34,mat.roughness||0);mat.metalness=Math.min(.2,mat.metalness||0);mat.envMapIntensity=.55;
      if('clearcoat' in mat){mat.clearcoat=.32;mat.clearcoatRoughness=.22;}
    }else if(/tyre|tire|rubber|gasket|weatherstrip/.test(name)){
      mat.roughness=.94;mat.metalness=0;mat.envMapIntensity=.08;
      if('clearcoat' in mat)mat.clearcoat=0;
    }else if(/glass|window/.test(name)){
      mat.roughness=Math.max(.16,mat.roughness||0);mat.metalness=Math.min(.08,mat.metalness||0);mat.envMapIntensity=.35;
    }else if(/carbon|(?:^|_)cf(?:_|\.|$)/.test(name)){
      mat.roughness=Math.max(.5,mat.roughness||0);mat.metalness=Math.min(.15,mat.metalness||0);mat.envMapIntensity=.4;
      if('clearcoat' in mat){mat.clearcoat=Math.min(.2,mat.clearcoat);mat.clearcoatRoughness=.3;}
    }else if(/alloy|wheel|chrome|brake|disc|caliper/.test(name)){
      mat.roughness=Math.max(.38,mat.roughness||0);mat.envMapIntensity=.5;
    }else if(/leather|plastic|carpet|fabric|seat|stitch|inta|dashboard/.test(name)){
      mat.roughness=Math.max(.7,mat.roughness||0);mat.metalness=Math.min(.08,mat.metalness||0);mat.envMapIntensity=.2;
      if('clearcoat' in mat)mat.clearcoat=0;
    }else{
      mat.roughness=Math.max(.4,mat.roughness||0);mat.envMapIntensity=.5;
    }
    mat.needsUpdate=true;
  }
}
