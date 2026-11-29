// Vehicle-owned instrument and transmission configuration. Importers may set
// scene.userData.vehicleId; unknown profiles always fall back to a manual car.
export const VEHICLES={
  'golf-mk1':{id:'golf-mk1',name:'Golf Mk1',factoryGearbox:'manual',
    tach:{label:'GOLF MK1',maxRpm:8000,redline:6500},
    launch:{min:3400,max:4000,reaction:.45},shift:{min:6375,max:6525},
    speedometer:{maxKmh:240},engine:{power:1},
    traction:{drivenAxle:'front',shiftSquealPower:{2:.85,3:1.2}},
    audio:{mode:'dry-inline-four',baseRpm:3000,roar:.4,
      label:'Dry inline-four synthesis · recorded Mk1 audio pending'}},
  generic:{id:'generic',name:'Project car',factoryGearbox:'manual',
    tach:{label:'SPORT',maxRpm:8000,redline:6500},
    launch:{min:3400,max:4000,reaction:.45},shift:{min:6375,max:6525},audio:null}
};
export function vehicleProfile(id='golf-mk1'){return VEHICLES[id]||VEHICLES.generic;}
export function canAutoShift(profile,equippedGearbox){
  return ['dsg','automatic'].includes(profile.factoryGearbox)||equippedGearbox==='automatic-conversion';
}
export function readGearbox(profile,storage){
  try{return storage.getItem('scrapline-gearbox-'+profile.id)==='automatic-conversion'?'automatic-conversion':profile.factoryGearbox;}
  catch{return profile.factoryGearbox;}
}
