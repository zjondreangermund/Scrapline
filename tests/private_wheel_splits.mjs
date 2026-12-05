import assert from 'node:assert/strict';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {splitMesh} from '../web/track-test/world-bikes.js';
import {wheelAxis,spinWheel} from '../web/carDetails.js';
const root=new T.Group(),left=new T.TorusGeometry(.35,.08,8,24).rotateY(Math.PI/2).translate(-1,.5,0),right=left.clone().translate(2,0,0),geometry=mergeGeometries([left,right]);
// Normalized integer attributes must retain their raw values when compacted.
const colors=new Uint8Array(geometry.attributes.position.count*3).fill(173);geometry.setAttribute('color',new T.BufferAttribute(colors,3,true));
const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial());root.add(mesh);root.updateWorldMatrix(true,true);const parts=splitMesh(mesh,root,p=>p.x<0?'left':'right');
assert.equal([...parts.values()].reduce((n,m)=>n+m.geometry.index.count,0),geometry.index.count);
for(const [side,part] of parts){const box=new T.Box3().setFromObject(part,true),center=box.getCenter(new T.Vector3());assert.ok(Math.abs(center.x-(side==='left'?-1:1))<1e-6);assert.ok(box.getSize(new T.Vector3()).x<.17);assert.ok(part.geometry.attributes.color.normalized);assert.ok([...part.geometry.attributes.color.array].every(v=>v===173));const axis=wheelAxis(part,center,0);assert.ok(Math.abs(axis.x)>.999);}
const hub=new T.Group();hub.position.set(1,.5,0);root.add(hub);root.updateWorldMatrix(true,true);hub.attach(parts.get('right'));hub.userData.spinAxis=[-1,0,0];hub.userData.radius=.43;const before=new T.Box3().setFromObject(hub,true).getCenter(new T.Vector3());spinWheel(hub,1.7);root.updateWorldMatrix(true,true);assert.ok(before.distanceTo(new T.Box3().setFromObject(hub,true).getCenter(new T.Vector3()))<1e-6);
console.log('PRIVATE_WHEEL_SPLITS_OK independent indexed bounds/axles, unchanged triangles, normalized attributes and centred spinning geometry');
