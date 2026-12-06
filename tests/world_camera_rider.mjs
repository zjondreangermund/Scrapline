import assert from 'node:assert/strict';
import {worldView,orbitCameraPose} from '../web/track-test/world-camera.js';
const defaults=worldView();assert.equal(defaults.mode,'orbit');assert.equal(worldView(null).mode,'orbit');
for(const distance of [1.4,4,18])for(const pitch of [-.15,.18,1.35])for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
 const p=orbitCameraPose({distance,pitch,yaw});assert.deepEqual(p.look,[0,1.05,0]);assert.ok(Math.abs(Math.hypot(p.offset[0],p.offset[1]-1.05,p.offset[2])-distance)<1e-10);assert.ok(p.offset.every(Number.isFinite));
}
assert.equal(worldView({distance:Infinity,pitch:NaN}).distance,4);assert.equal(worldView({distance:0}).distance,1.4);assert.equal(worldView({distance:100}).distance,18);
console.log('WORLD_CAMERA_POSE_OK orbit remains centred through 360 degrees, close/far zoom and vertical angles');
