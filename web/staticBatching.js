import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Static scenery only: never call this on an imported car, bonnet or wheel rig.
export function batchStaticScenery(root) {
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert(), buckets=new Map();
  root.traverse(object=>{
    if(!object.isMesh||object.isInstancedMesh||object.isSkinnedMesh||!object.visible||
      Array.isArray(object.material)||object.material.transparent||object.morphTargetInfluences)return;
    if(!object.geometry.index||!object.geometry.attributes.normal)return;
    const layout=Object.keys(object.geometry.attributes).sort().join(',');
    const key=object.material.uuid+':'+layout;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(object);
  });
  let removed=0;
  for(const objects of buckets.values()) {
    if(objects.length<2)continue;
    const geometries=objects.map(object=>object.geometry.clone().applyMatrix4(
      new THREE.Matrix4().multiplyMatrices(inverse,object.matrixWorld)));
    const geometry=mergeGeometries(geometries,false);
    geometries.forEach(g=>g.dispose());
    if(!geometry)continue;
    const mesh=new THREE.Mesh(geometry,objects[0].material);
    mesh.name='StaticSceneryBatch';mesh.receiveShadow=true;root.add(mesh);
    objects.forEach(object=>object.removeFromParent());
    removed+=objects.length-1;
  }
  return removed;
}
