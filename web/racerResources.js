// Racer geometry/materials must not be treated as vehicle customization parts.
// The ancestor test also works with nested meshes from an imported GLB.
export function isRacerResource(object){
 for(let node=object;node;node=node.parent){
  if(node.name==='ScraplineRacer'||node.userData?.racerResource===true)return true;
 }
 return false;
}
