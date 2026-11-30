import * as T from 'three';
export const START_LINE_Z=4;
// The leading bumper, rather than the model origin or contact shadow, stages
// on the timing stripe. Each car keeps its own measured geometry offset.
export function stageFrontBumper(car,body){
 car.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(body);
 car.userData.frontOffset=Number.isFinite(bounds.min.z)?car.position.z-bounds.min.z:0;
 placeOnStrip(car,0);return car.userData.frontOffset;
}
export function placeOnStrip(car,distance){car.position.z=START_LINE_Z+(car.userData?.frontOffset||0)-distance;}
