export const BUMPER_FITS=Object.freeze({
 'bmw-e36':{front:{minZ:1.60,maxY:.52},rear:{maxZ:-1.40,maxY:.65}},
 'bmw-e39':{rear:{maxZ:-1.45,maxY:.56}},
 'bmw-m3-e92':{front:{minZ:1.40,maxY:.76}},
 'honda-ek9-1998':{front:{minZ:1.35,maxY:.64}},
 'honda-fk8-2018':{front:{minZ:1.53,maxY:.70}}
});
export const replacementBumperOptions=Object.freeze([['touring','Touring replacement bumper'],['circuit','Circuit replacement bumper']]);
export const hasBumperFit=(id,slot)=>!!BUMPER_FITS[id]?.[slot];
