import assert from 'node:assert/strict';
import {ENGINE_SWAPS,ENGINE_PARTS,engineSetup,engineSwap,engineMultiplier,vehicleMass,availableSwaps,partDescription,buildEffects} from '../web/track-test/customs/engineUpgrades.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {ENGINE_SWAPS as publicSwaps,engineSetup as publicSetup} from '../web/engineUpgrades.js';
const cars=new Set(VEHICLE_CATALOG.map(c=>c.id));
assert.equal(Object.keys(ENGINE_SWAPS).length,16);
for(const [id,engine] of Object.entries(ENGINE_SWAPS)){
 assert.ok(cars.has(engine.donor),id);assert.ok(engine.massKg>100&&engine.massKg<400);
 for(const car of engine.cars){assert.ok(cars.has(car),car);assert.equal(engineSetup({swap:id},car).swap,id);assert.equal(engineSwap(car,{swap:id}),engine);}
}
for(const car of cars){const mass=vehicleMass(car);assert.ok(mass.massKg>=800&&mass.massKg<=2700,car);assert.equal(mass.deltaKg,0);}
const leaper=vehicleMass('golf-mk1',{swap:'toyota-2jz'});assert.equal(leaper.massKg,1085);assert.equal(leaper.deltaKg,185);
assert.ok(vehicleMass('toyota-ae86',{swap:'toyota-2jz'}).massKg<vehicleMass('bmw-e39',{swap:'toyota-2jz'}).massKg);
assert.ok(availableSwaps('bmw-e36').length>=4);assert.equal(availableSwaps('audi-r8-gt-2011').length,0);
for(const value of ['__proto__','constructor',{},'no-such-engine'])assert.equal(engineSetup({swap:value}).swap,undefined);
assert.equal(engineSetup({swap:'nissan-vr38'},'golf-mk1').swap,undefined);
assert.equal(vehicleMass('golf-mk1',{swap:'nissan-vr38'}).deltaKg,0);
assert.equal(engineSetup({massKg:1,power:9999}).massKg,undefined);
const descriptions=[];for(const [key,part] of Object.entries(ENGINE_PARTS))for(const [id,label] of part.options){const d=partDescription(key,id);assert.ok(d.length>30,key+'/'+id);assert.doesNotMatch(label,/level\s*\d|stage\s*\d/i);descriptions.push(d);}
assert.equal(new Set(descriptions).size,descriptions.length);
assert.equal(engineMultiplier({cooling:'race',rods:'race',bearings:'race'}),1,'support parts do not create power');
assert.ok(buildEffects({cooling:'race'}).heat<buildEffects({cooling:'sport'}).heat);
assert.ok(buildEffects({camshafts:'race'}).low<buildEffects({camshafts:'sport'}).low);
assert.ok(buildEffects({camshafts:'race'}).high>buildEffects({camshafts:'sport'}).high);
assert.ok(buildEffects({rods:'race'}).durability>buildEffects({rods:'sport'}).durability);
assert.equal(buildEffects({internals:'race',rods:'race',pistons:'race'}).durability,buildEffects({internals:'race'}).durability,'legacy package does not double-stack internals');
assert.deepEqual(publicSwaps,ENGINE_SWAPS);assert.equal(publicSetup({swap:'bmw-s54'},'bmw-e36').swap,'bmw-s54');assert.equal(publicSetup({swap:'bmw-s54'},'audi-r8-gt-2011').swap,undefined);
console.log('PRIVATE_POWERTRAIN_OK 16 engines; '+new Set(Object.values(ENGINE_SWAPS).flatMap(s=>s.cars)).size+' recipients; 48 unique descriptions; estimated masses; bounded inputs; legacy IDs; public and private catalogue parity');
