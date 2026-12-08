import {restoreBMWFactorySurfaces} from './bmwFactorySurfaces.js';
import {restoreBodyBumpers} from './bodyBumpers.js';
import {clearLivery} from './liveryProjection.js';

// Resource cleanup is shared by garage switching, stale loads and friend races.
// It must not depend on race configuration or change a vehicle's saved build.
export function disposeCar(model){
  restoreBMWFactorySurfaces(model);
  clearLivery(model,{geometry:true});restoreBodyBumpers(model,{dispose:true});
  const geometries=new Set(),materials=new Set(),textures=new Set(),images=new Set();
  model.traverse(object=>{
    if(object.name==='ScraplineRacer')object.userData.driverCancelled=true;
    if(!object.isMesh)return;
    geometries.add(object.geometry);
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      if(!material)continue;
      materials.add(material);
      for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
    }
  });
  geometries.forEach(geometry=>geometry.dispose());
  materials.forEach(material=>material.dispose());
  textures.forEach(texture=>{texture.dispose();if(texture.source?.data)images.add(texture.source.data);});
  images.forEach(image=>image.close?.());
}
