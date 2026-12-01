import assert from 'node:assert/strict';
import {statSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {UPLOADED_FLEET} from '../web/uploadedFleet.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {vehicleProfile} from '../web/vehicles.js';
import {newVehicle,advanceVehicle} from '../web/racePhysics.js';
import {selection,RaceSimulation} from '../multiplayer/RaceSimulation.js';
let bytes=0;assert.equal(VEHICLE_CATALOG[0].id,'golf-mk1');assert.equal(new Set(VEHICLE_CATALOG.map(c=>c.id)).size,VEHICLE_CATALOG.length);
for(const car of UPLOADED_FLEET){
 const p=vehicleProfile(car.id),file='.'+car.path+'.gz',size=statSync(file).size;bytes+=size;
 assert.ok(size<=6*1024*1024,car.id+' exceeds mobile download budget');assert.equal(gunzipSync(readFileSync(file)).toString('ascii',0,4),'glTF');
 assert.ok(car.author&&car.source.startsWith('https://')&&car.licenseUrl);assert.equal(car.nonCommercial,car.license==='CC BY-NC 4.0');assert.equal(selection({car:car.id}).car,car.id);
 const sim=new RaceSimulation(402.336);sim.add('host',{car:car.id});sim.add('friend',{car:'golf-mk1'});assert.equal(sim.players[0].config.car,car.id);assert.equal(p.drivetrain.gears.length-1,car.gears.length-1);if(car.id==='bmw-m3-e30')assert.equal(p.audio.synthesis.previewVoice,'bmw-grumpy');else if(car.id==='ford-raptor')assert.equal(p.audio.synthesis.previewVoice,'raptor-truck');else assert.match(p.audio.label,/Substitute/);assert.ok(p.audio.creditVehicle);
}
const raptor=vehicleProfile('ford-raptor');
for(const gear of [8,9,10]){const v=newVehicle(raptor.engine.power,raptor.drivetrain);v.started=true;v.gear=gear;v.speed=raptor.drivetrain.gears[gear]/3.6*.9;v.rpm=raptor.drivetrain.limiter*.9;for(let i=0;i<120;i++)advanceVehicle(v,1/120,1,false);assert.ok(Number.isFinite(v.speed)&&Number.isFinite(v.distance)&&Number.isFinite(v.rpm));}
assert.ok(bytes<=32*1024*1024,'Expanded fleet exceeds combined download budget');console.log('UPLOADED_FLEET_OK',UPLOADED_FLEET.length,'cars; gzip MB:',(bytes/1e6).toFixed(2));
