import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const REPLICA_CATALOG=Object.freeze({
 'honda-b16a2':{file:'honda-b16a2.glb',title:'Honda B16A2 VTEC',length:1.05,rotateY:0,layout:'b16',modular:true,privateFile:true},
 'honda-b16b':{file:'honda-b16b.glb',title:'Honda B16B VTEC',length:1.05,rotateY:0,layout:'b16',modular:true,privateFile:true},
 'honda-b18c':{file:'honda-b18c.glb',title:'Honda B18C VTEC',length:1.05,rotateY:0,layout:'b18',modular:true,privateFile:true},
 'honda-k20':{file:'honda-k20.glb',title:'Honda K20A i-VTEC',length:1.05,rotateY:0,layout:'k20',modular:true,privateFile:true},
 'honda-k20c1':{file:'honda-k20c1.glb',title:'Honda K20C1 VTEC Turbo',length:1.05,rotateY:0,layout:'turbo-four',modular:true,privateFile:true},
 'honda-f20c':{file:'honda-f20c.glb',title:'Honda F20C VTEC',length:1.05,rotateY:0,layout:'inline-four',modular:true,privateFile:true},
 'bmw-s54':{file:'bmw-s54.glb',title:'BMW S54 inline-six · original modular game model',length:1.05,rotateY:0,layout:'inline-six',modular:true,privateFile:true},
 'bmw-s65':{file:'bmw-s65.glb',title:'BMW S65 V8 · original modular game model',length:1.05,rotateY:0,layout:'v8',modular:true,privateFile:true},
 'vw-20t':{file:'vw-20t.glb',title:'VW 2.0 TFSI turbo four',length:1.05,rotateY:0,layout:'turbo-four',modular:true,privateFile:true},
 'vw-32vr6':{file:'vw-32vr6.glb',title:'VW R32 3.2 VR6',length:1.05,rotateY:0,layout:'vr6',modular:true,privateFile:true},
 'toyota-2jz':{file:'toyota-2jz.glb',title:'Toyota 2JZ-GTE twin turbo',length:1.05,rotateY:0,layout:'turbo-six',modular:true,privateFile:true},
 'nissan-rb26':{file:'nissan-rb26.glb',title:'Nissan RB26DETT twin turbo',length:1.05,rotateY:0,layout:'turbo-six',modular:true,privateFile:true},
 'nissan-vr38':{file:'nissan-vr38.glb',title:'Nissan VR38DETT twin-turbo V6',length:1.05,rotateY:0,layout:'turbo-v6',modular:true,privateFile:true},
 'audi-25t':{file:'audi-25t.glb',title:'Audi 2.5 TFSI turbo five',length:1.05,rotateY:0,layout:'turbo-five',modular:true,privateFile:true},
 'mazda-13b':{file:'mazda-13b.glb',title:'Mazda 13B-REW twin-rotor turbo',length:1.05,rotateY:0,layout:'rotary',modular:true,privateFile:true},
 'chevrolet-v8':{file:'chevrolet-v8.glb',title:'Chevrolet 5.7 pushrod V8',length:1.05,rotateY:0,layout:'v8',modular:true,privateFile:true},
 'reference':{file:'engine-reference.glb',title:'Car Engine — unverified make',author:'Mehdi Shahsavan',source:'https://sketchfab.com/3d-models/car-engine-19-mb-2c4ddc62fe5f43bca2fe363ed26db087',length:1,rotateY:0,layout:'reference'}
});
let current=null,pending=Promise.resolve();
function release(root){root?.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}
export function normalizeReplica(source,spec){
 const pivot=new T.Group();source.rotation.y+=spec.rotateY;pivot.add(source);pivot.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(pivot,true),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 if(!Number.isFinite(size.length())||size.length()<.0001)throw Error('Invalid replica dimensions');
 const ratio=spec.length/Math.max(size.x,size.y,size.z);
 // Flatten the imported transforms into individual real mesh parts, retaining UVs and materials.
 const root=new T.Group();root.name='ReplicaExterior';root.userData.replica=true;root.userData.modularEngine=!!spec.modular;root.userData.layout=spec.layout;root.userData.engineName=spec.title;
 pivot.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);geo.translate(-center.x,-center.y,-center.z);geo.scale(ratio,ratio,ratio);const mat=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();
 let component=o.name;for(let node=o;node;node=node.parent)if(node.userData.component){component=node.userData.component;break;}const m=new T.Mesh(geo,mat);m.name=spec.modular?component:'Replica_'+(o.name||'mesh');m.userData={...o.userData};if(spec.modular&&m.name==='Flywheel'){geo.computeBoundingBox();const c=geo.boundingBox.getCenter(new T.Vector3());geo.translate(-c.x,-c.y,-c.z);m.position.copy(c);}const material=Array.isArray(mat)?mat[0]:mat;
 if(/2jzfilter/i.test(material.name)){m.name='ReplicaAirFilter';m.userData.internalPart='intake';}
 root.add(m);
 });
 return root;
}
async function loadOne(id){
 const spec=REPLICA_CATALOG[id];if(!spec)return false;
 if(current?.id===id)return true;
 let file;try{const response=await fetch(new URL(spec.privateFile?'./engine-assets/'+spec.file:'/assets/workshop/'+spec.file,import.meta.url));if(response.ok&&!response.headers.get('content-type')?.includes('text/html'))file=await response.blob();}catch{}
 if(!file)return false;
 const gltf=await new GLTFLoader().parseAsync(await file.arrayBuffer(),'');
 const root=normalizeReplica(gltf.scene,spec);release(gltf.scene);
 // Keep one template only; copies use independent geometry and materials.
 release(current?.root);current={id,root};return true;
}
// Serialize peer requests so each awaiting caller can clone its own engine before
// the single cached template is replaced by the next requested architecture.
export function loadEngineReplica(id){const work=pending.then(()=>loadOne(id));pending=work.catch(()=>{});return work;}
export function replicaReady(id){return !!current&&typeof id==='string'&&current.id===id;}
export function cloneEngineReplica(id){
 if(!replicaReady(id))return null;const root=current.root.clone(true);
 root.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();}});
 return root;
}
