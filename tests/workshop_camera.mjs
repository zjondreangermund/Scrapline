import assert from 'node:assert/strict';
import * as THREE from 'three';
import {workshopZoom,fitZoom} from '../web/workshopCamera.js';
import {requestLandscape} from '../web/landscape.js';
const camera=new THREE.PerspectiveCamera(44,390/460,.03,180);camera.position.set(8,1.8,6);camera.lookAt(0,.7,0);const corners=[];for(const x of [-.9,.9])for(const y of [0,1.5])for(const z of [-2.1,2.1])corners.push(new THREE.Vector3(x,y,z));
assert.equal(workshopZoom(800,480,1),800/480);assert.equal(workshopZoom(800,480,1,1.2),1.2);
for(const [w,h] of [[390,460],[520,320],[320,240]]){camera.aspect=w/h;camera.zoom=workshopZoom(800,h,1,fitZoom(camera,corners));camera.updateProjectionMatrix();for(const p of corners){const q=p.clone().project(camera);assert.ok(Math.abs(q.x)<=.901&&Math.abs(q.y)<=.901,'car clipped');}}
let locked='',full=false;const doc={documentElement:{requestFullscreen:async()=>{full=true;}}};assert.equal(await requestLandscape(doc,{matches:true},{orientation:{lock:async mode=>{locked=mode;}}},{gesture:true}),true);assert.ok(full);assert.equal(locked,'landscape');assert.equal(await requestLandscape(doc,{matches:false},{orientation:{lock:async()=>{throw Error('unsupported')}}}),false);
console.log('WORKSHOP_CAMERA_OK same pixel scale where possible, complete car fit, landscape fallback');