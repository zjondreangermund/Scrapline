import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {setTimeout as delay} from 'node:timers/promises';
import {JSDOM} from 'jsdom';
import {createCanvas,loadImage,Image,ImageData} from '@napi-rs/canvas';
import {indexedDB} from 'fake-indexeddb';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as T from 'three';
import {AirbrushStudio} from '../web/airbrushStudio.js';
import {clearLivery} from '../web/liveryProjection.js';
const dom=new JSDOM(readFileSync('web/index.html','utf8'),{url:'http://localhost',pretendToBeVisual:true}),w=dom.window;
Object.assign(globalThis,{document:w.document,Image,ImageData,indexedDB,requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
Image.prototype.decode=function(){return this.complete?Promise.resolve():new Promise((resolve,reject)=>{this.onload=resolve;this.onerror=reject;});};
const backing=new WeakMap();function canvas(el){let c=backing.get(el);if(!c){c=createCanvas(el.width,el.height);backing.set(el,c);}if(c.width!==el.width)c.width=el.width;if(c.height!==el.height)c.height=el.height;return c;}
w.HTMLCanvasElement.prototype.getContext=function(type){const ctx=canvas(this).getContext(type);if(!ctx.wrapped){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(image,...args)=>draw(image instanceof w.HTMLCanvasElement?canvas(image):image,...args);ctx.wrapped=true;}return ctx;};w.HTMLCanvasElement.prototype.toDataURL=function(...args){return canvas(this).toDataURL(...args);};
globalThis.createImageBitmap=async blob=>{const i=await loadImage(Buffer.from(await blob.arrayBuffer()));i.close=()=>{};return i;};
const factory=createCanvas(120,80),ctx=factory.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,120,80);ctx.fillStyle='#e52b49';ctx.fillRect(25,15,70,50);
const studio=new AirbrushStudio({getCar:()=>null,getControls:()=>null,getCamera:()=>null,getViewport:()=>null,isGarage:()=>true,onDirty:()=>{}});
await studio.open(true);
for(const [type,ext] of [['image/jpeg','jpg'],['image/png','png'],['image/webp','webp']]){const data=factory.toBuffer(type);await studio.upload(new File([data],'flame.'+ext,{type}));assert.equal(studio.design.layers.length,['jpg','png','webp'].indexOf(ext)+1);assert.ok(studio.design.assets[studio.layer.asset].startsWith('data:image/webp'));}
assert.equal(studio.baselines.get(studio.layer.asset).getContext('2d').getImageData(5,100,1,1).data[3],255,'restore baseline lost original cutout pixels');
const $=id=>document.getElementById('airbrush-'+id);$('panel').value='hatch';$('panel').dispatchEvent(new w.Event('change'));assert.equal(studio.layer.panel,'hatch');$('mirror').click();assert.equal(studio.layer.mirror,true);$('duplicate').click();assert.equal(studio.design.layers.length,4);$('delete').click();assert.equal(studio.design.layers.length,3);$('undo').click();await delay(100);assert.equal(studio.design.layers.length,4);$('redo').click();await delay(100);assert.equal(studio.design.layers.length,3);
await studio.save();const before=JSON.stringify(studio.design);studio.design.layers=[];await studio.open(true);assert.equal(JSON.stringify(studio.design),before,'reopened studio lost saved image/layers');
await assert.rejects(studio.upload(new File(['<svg/>'],'bad.png',{type:'image/png'})),/valid JPG/);
// Real projected canvases/materials: same implementation used by live car.
globalThis.self=globalThis;const bitmap=globalThis.createImageBitmap;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});const b=gunzipSync(readFileSync('game/assets/golf_mk1_black_snow.glb.gz')),car=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;Object.assign(car.userData,car.getObjectByName('GolfMk1BlackSnow').userData);globalThis.createImageBitmap=bitmap;studio.getCar=()=>car;await studio.attach(car);
let decals=[];car.traverse(o=>{if(o.userData.isLivery)decals.push(o);});assert.ok(decals.length>0);for(const d of decals){assert.ok(d.material.map.image.width<=2048&&d.material.map.image.height<=2048);assert.equal(d.material.depthWrite,false);assert.equal(d.material.name,'AirbrushFinish');}const count=decals.length;studio.render();decals=[];car.traverse(o=>{if(o.userData.isLivery)decals.push(o);});assert.equal(decals.length,count,'repeated render leaked decal draws');assert.ok(decals.some(d=>d.material.map.image.getContext('2d').getImageData(0,0,d.material.map.image.width,d.material.map.image.height).data.some((v,i)=>i%4===3&&v>0)),'projected artwork is fully transparent');
const clone=car.clone(true);assert.ok(clone.getObjectByName('Airbrush_hatch'));await studio.resetToStock();assert.equal(studio.design.layers.length,0);assert.equal(await studio.shareForRace(),null);assert.equal((await studio.storage.load('golf-mk1')).layers.length,0);assert.ok(studio.undo.length);clearLivery(car,{geometry:true});let remaining=0;car.traverse(o=>remaining+=!!o.userData.isLivery);assert.equal(remaining,0);clearTimeout(studio.saveTimer);studio.close();clearTimeout(studio.saveTimer);await delay(50);dom.window.close();console.log('LIVERY_STUDIO_OK real JPG/PNG/WebP decode, processing/compression, layers, duplicate/delete/undo/redo, saved reopening, real Golf texture compositing, race clone and resource cleanup');
