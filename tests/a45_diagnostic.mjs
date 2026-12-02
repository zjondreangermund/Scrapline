import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const b=gunzipSync(readFileSync('game/assets/mercedes_a45_2018.glb.gz'));const {scene:car}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');car.updateMatrixWorld(true);
const fmt=v=>v.toArray().map(x=>+x.toFixed(3));
car.traverse(o=>{if(!o.isMesh&&!/^Tire/.test(o.name))return;const box=new T.Box3().setFromObject(o,true);const m=o.material;console.log('A45_MODEL',o.name,'parent',o.parent.name,'center',fmt(box.getCenter(new T.Vector3())),'size',fmt(box.getSize(new T.Vector3())),'mat',m?.name,m?.color?.getHexString(),!!m?.map,'triangles',o.geometry?.index?.count/3||o.geometry?.attributes.position.count/3);});
