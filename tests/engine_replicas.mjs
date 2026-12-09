import assert from 'node:assert/strict';
import * as T from 'three';
import {REPLICA_CATALOG,normalizeReplica,replicaReady,cloneEngineReplica} from '../web/engineReplicas.js';
import {ENGINE_SWAPS,engineSetup} from '../web/engineUpgrades.js';
import {vehicleProfile} from '../web/vehicles.js';
import {readFileSync} from 'node:fs';
assert.equal(replicaReady(undefined),false);assert.equal(cloneEngineReplica('reference'),null);
assert.equal(ENGINE_SWAPS['toyota-2jz'].donor,'supra-mk4');
assert.equal(engineSetup({swap:'reference'},'golf-mk1').swap,undefined);
assert.equal(vehicleProfile('golf-mk1',{swap:'toyota-2jz'}).drivetrain.limiter,vehicleProfile('supra-mk4').drivetrain.limiter);
const source=new T.Group(),g=new T.BoxGeometry(2,1,4),m=new T.MeshStandardMaterial({name:'2jzfilter',color:0x883344});const mesh=new T.Mesh(g,m);mesh.position.set(7,2,-4);source.add(mesh);source.position.set(3,4,5);
const replica=normalizeReplica(source,REPLICA_CATALOG['toyota-2jz']);const bounds=new T.Box3().setFromObject(replica),extent=bounds.getSize(new T.Vector3());assert.ok(Math.abs(Math.max(extent.x,extent.y,extent.z)-REPLICA_CATALOG['toyota-2jz'].length)<1e-6);assert.ok(bounds.getCenter(new T.Vector3()).length()<1e-6);assert.equal(replica.children[0].userData.internalPart,'intake');assert.equal(replica.children[0].material.color.getHex(),0x883344);assert.ok(replica.children[0].geometry.attributes.uv);assert.notEqual(replica.children[0].geometry,g);
const importer=readFileSync('web/workshop-import.html','utf8');for(const spec of Object.values(REPLICA_CATALOG)){if(spec.modular)assert.ok(readFileSync('web/engine-assets/'+spec.file+'.gz').length>0);else assert.ok(importer.includes(spec.file));}
console.log('ENGINE_REPLICA_OK three catalogued assets, real mesh fitting, material preservation, validated 2JZ donor and local importer');
