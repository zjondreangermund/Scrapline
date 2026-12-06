import assert from 'node:assert/strict';
import fs from 'node:fs';import {createHash} from 'node:crypto';
import {BIKES,bikeProfile} from '../web/track-test/world-bike-catalog.js';
import {bikeLayerMix} from '../web/track-test/world-bike-mix.js';
const provenance=JSON.parse(fs.readFileSync('web/track-test/motorcycles/world-audio-provenance.json'));
for(const bike of BIKES){const audio=bikeProfile(bike).audio;assert.ok(audio.layers.length>=3);assert.ok(!audio.steady);
 let previous=0;for(const l of audio.layers){assert.ok(l.baseRpm>previous);previous=l.baseRpm;const name=l.url.split('/').at(-1),bytes=fs.readFileSync('web/track-test/'+l.url.slice(2)),p=provenance.find(v=>v.file===name);assert.ok(p,name);assert.equal(createHash('sha256').update(bytes).digest('hex'),p.sha256);let peak=0,energy=0;for(let i=44;i<bytes.length;i+=2){const v=bytes.readInt16LE(i)/32768;peak=Math.max(peak,Math.abs(v));energy+=v*v;}assert.ok(peak<.91&&energy>1,name);if(audio.recordingStatus==='generated-preview')assert.match(p.type,/NOT an authentic/);else assert.equal(p.license,'CC0');}
 for(let rpm=1300;rpm<=bike.limit;rpm+=75){const mix=bikeLayerMix(rpm,.8,audio.layers);assert.ok(mix.every(v=>v.rate>=.45&&v.rate<=2.5&&Number.isFinite(v.weight)));assert.ok(mix.filter(v=>v.weight>0).length<=2);assert.ok(mix.some(v=>v.weight>.2));}
 // The blend is continuous on both sides of each native sample RPM.
 for(const l of audio.layers){const a=bikeLayerMix(l.baseRpm-.01,.6,audio.layers),b=bikeLayerMix(l.baseRpm+.01,.6,audio.layers);assert.ok(a.every((x,i)=>Math.abs(x.weight-b[i].weight)<.001));}
}
assert.match(bikeProfile(BIKES.find(b=>b.id==='bmw-s1000rr')).audio.label,/S1000R Sport.*exact RR recording pending/);
console.log('WORLD_BIKE_RANGES_OK ten multi-RPM banks, safe levels/hashes, continuous blends, honest source identities');
