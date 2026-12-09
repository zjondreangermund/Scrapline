import * as T from 'three';
// Frame rendered vehicle parts, rather than the empty corners around the whole
// rotated assembly or hidden factory/customization variants.
export function workshopPoints(object){
 const points=[];if(!object)return points;object.updateWorldMatrix(true,true);
 object.traverseVisible(node=>{if(!node.isMesh||!node.geometry)return;const materials=Array.isArray(node.material)?node.material:[node.material];if(!materials.some(m=>m?.visible!==false&&(!m?.transparent||m.opacity>.01)))return;if(node.isInstancedMesh)node.computeBoundingBox();else if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();const box=node.isInstancedMesh?node.boundingBox:node.geometry.boundingBox;if(!box||box.isEmpty())return;for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])for(const z of[box.min.z,box.max.z])points.push(new T.Vector3(x,y,z).applyMatrix4(node.matrixWorld));});return points;
}
export function workshopBounds(object){return new T.Box3().setFromPoints(workshopPoints(object));}
