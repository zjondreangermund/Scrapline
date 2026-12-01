import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SkidMarks,tyreMarkStyle,MARK_Y} from '../web/skidMarks.js';
const track=new THREE.Group(),car=new THREE.Group();track.add(car);
const wheels=[-1,1].map(x=>{const w=new THREE.Group();w.position.set(x,.3,-1);w.userData.radius=.3;car.add(w);return w;});
const rear=new THREE.Group();rear.position.set(1,.3,1);car.add(rear);
const marks=new SkidMarks(track,32);
const v={handbrake:true,tyreSpinLeft:.1,smokeLevel:1,power:1};
assert.equal(tyreMarkStyle(v,'warmup').kind,'burnout');
assert.ok(tyreMarkStyle({...v,smokeLevel:2},'warmup').opacity>tyreMarkStyle(v,'warmup').opacity);
marks.update(car,wheels,v,'warmup');assert.equal(marks.count,2);
marks.update(car,wheels,v,'warmup');assert.equal(marks.count,2,'stationary AWD does not create unlimited geometry');
car.position.z=-.5;car.position.x=.35;car.rotation.y=.14;marks.update(car,wheels,v,'warmup');assert.equal(marks.count,4);
const coords=marks.geometry.attributes.position.array;
assert.ok(Math.abs(coords[2*12+1]-MARK_Y)<1e-6);
assert.ok(Math.abs(coords[2*12+6]-coords[2*12])>.04,'stripe follows sideways motion');
assert.equal(marks.active.has(rear),false);
marks.breakPaths();car.position.set(0,0,0);car.rotation.y=0;marks.update(car,wheels,v,'countdown');assert.equal(marks.count,4);
for(const launchKind of ['perfect','late','spin','bog']){
 const s=tyreMarkStyle({started:true,gear:1,launchKind,tyreSpinLeft:.1},'running');
 assert.equal(s?.kind,launchKind==='bog'?undefined:launchKind);
}
assert.equal(tyreMarkStyle({started:true,gear:2,shiftQuality:'perfect',tyreSpinLeft:.1},'running').kind,'chirp');
assert.equal(tyreMarkStyle({started:true,gear:2,shiftQuality:'early',tyreSpinLeft:.1},'running'),null);
marks.update(car,wheels,{started:true,gear:1,launchKind:'perfect',tyreSpinLeft:.1},'running');assert.equal(marks.count,6);
marks.update(car,wheels,{started:true,gear:1,launchKind:'perfect',tyreSpinLeft:0},'running');assert.equal(marks.count,6);
marks.breakPaths();assert.equal(marks.count,6,'restart preserves marks');
for(let i=0;i<50;i++){car.position.z=-i*.3;marks.update(car,wheels,v,'warmup');}
assert.equal(marks.count,32);assert.equal(marks.geometry.drawRange.count,32*6);
marks.clear();assert.equal(marks.count,0);assert.equal(marks.geometry.drawRange.count,0);
marks.dispose();assert.equal(track.getObjectByName('PersistentTyreMarks'),undefined);
console.log('PERSISTENT_TYRE_MARKS_OK driven wheels, sideways path, launch styles, stationary contact, restart retention, bounded geometry and garage reset');

const one=new SkidMarks(track,32);car.position.set(0,0,0);car.rotation.y=0;
one.update(car,wheels,{...v,gripMode:'open',gripSide:-1},'warmup');assert.equal(one.count,1);assert.ok(one.active.has(wheels[0]));assert.equal(one.active.has(wheels[1]),false);
one.breakPaths();one.update(car,wheels,{...v,gripMode:'lsd',gripSide:-1},'warmup');assert.equal(one.count,3);assert.ok(one.active.has(wheels[1]));one.dispose();
console.log('DIFFERENTIAL_MARKS_OK one-wheel open diff and twin LSD tracks');
