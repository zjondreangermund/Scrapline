import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {MOTORSHOW_CATALOG} from './motorshowCatalog.js';
const $=id=>document.getElementById(id),stage=$('stage'),select=$('vehicle'),audio=$('audio'),localAudio=new Map();
$('inventory').textContent=MOTORSHOW_CATALOG.length+' vehicles · cars, motorcycles and ATVs';
function populate(){const previous=select.value;select.replaceChildren();for(const row of MOTORSHOW_CATALOG.filter(v=>$('category').value==='All'||v.kind===$('category').value))select.add(new Option(row.title,row.id));if([...select.options].some(o=>o.value===previous))select.value=previous;}
populate();
let renderer;try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{renderer=null;}
if(renderer){renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;stage.appendChild(renderer.domElement);}
const scene=new T.Scene();scene.background=new T.Color(0x202731);
let env=null;if(renderer){const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();}
const camera=new T.PerspectiveCamera(40,1,.05,80);
const controls=renderer?new OrbitControls(camera,renderer.domElement):null;if(controls){controls.enableDamping=true;controls.minDistance=1;controls.maxDistance=14;controls.maxPolarAngle=Math.PI/2-.02;controls.autoRotateSpeed=1.2;}else{$('rotate').disabled=true;$('reset-camera').disabled=true;}
scene.add(new T.HemisphereLight(0xe6efff,0x776755,1.5));const light=new T.DirectionalLight(0xffe5ca,2.8);light.position.set(3,5,4);scene.add(light);
const floor=new T.Mesh(new T.CircleGeometry(8,64),new T.MeshStandardMaterial({color:0x303943,roughness:.38,metalness:.28}));floor.rotation.x=-Math.PI/2;floor.position.y=-.008;scene.add(floor);
const ring=new T.Mesh(new T.RingGeometry(2.35,2.37,96),new T.MeshBasicMaterial({color:0xc6a566,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=-.004;scene.add(ring);
const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(renderer&&w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}};const observer=new ResizeObserver(resize);observer.observe(stage);resize();
const draco=new DRACOLoader().setDecoderPath('/vendor/three/examples/jsm/libs/draco/gltf/');draco.setWorkerLimit(1);
const loader=new GLTFLoader().setDRACOLoader(draco);
let current=null,serial=0,audioSerial=0,audioUrl=null,closed=false,request=null,modelHeight=1;
function dispose(obj){if(!obj)return;const geos=new Set(),mats=new Set(),textures=new Set();obj.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of [].concat(o.material||[])){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const x of geos)x.dispose();for(const x of mats)x.dispose();for(const x of textures){x.source?.data?.close?.();x.dispose();}}
function stopAudio(){audio.pause();audio.removeAttribute('src');audio.load();if(audioUrl){URL.revokeObjectURL(audioUrl);audioUrl=null;}}
function link(id,url){$(id).hidden=!url;if(url)$(id).href=url;else $(id).removeAttribute('href');}
async function setAudio(row){const token=++audioSerial;stopAudio();link('audio-source',null);audio.hidden=true;$('audioStatus').textContent='Checking recording…';const file=localAudio.get(row.id);let sound=row.audio;
 if(!sound&&row.kind==='Car'){const {VEHICLES}=await import('/vehicles.js');if(token!==audioSerial||closed)return;const a=VEHICLES[row.id]?.audio;sound=a?{url:a.steady?.url||a.url,label:a.label}:null;}
 if(token!==audioSerial||closed)return;
 if(file){audioUrl=URL.createObjectURL(file);audio.src=audioUrl;audio.hidden=false;$('audioStatus').textContent='Session recording · identity unverified';return;}
 if(sound?.url){audio.src=sound.url;audio.hidden=false;$('audioStatus').textContent=sound.label;link('audio-source',sound.source);}
 else $('audioStatus').textContent='Matching real recording still needed.';
}
function resetCamera(){if(!controls)return;controls.target.set(0,Math.max(.35,modelHeight*.48),0);camera.position.copy(controls.target).add(new T.Vector3(3.4,1.8,4.2));controls.update();}
async function load(){const token=++serial;request?.abort();request=new AbortController();const row=MOTORSHOW_CATALOG.find(v=>v.id===select.value);if(!row)return;
 $('vehicle-name').textContent=row.title;$('spec').textContent=row.spec;$('recording').value='';$('retry').hidden=true;
 $('credit-text').textContent=[row.author,row.license,row.kind!=='Car'?'Mobile textures; original geometry and materials retained':null].filter(Boolean).join(' · ');link('model-source',row.source);link('model-license',row.licenseUrl);
 if(current){scene.remove(current);dispose(current);current=null;}$('status').textContent='Loading '+row.title+'…';void setAudio(row);
 if(!renderer){$('status').textContent='3D preview needs WebGL. Vehicle details and recordings are available below.';return;}
 try{const response=await fetch(row.path,{signal:request.signal});if(!response.ok)throw Error('Model request failed');const data=await response.arrayBuffer();if(closed||token!==serial)return;const result=await loader.parseAsync(data,new URL('.',new URL(row.path,location.href)).href);const model=result.scene;
 if(closed||token!==serial){dispose(model);return;}model.updateMatrixWorld(true);let box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());const extent=Math.max(size.x,size.y,size.z);if(!Number.isFinite(extent)||extent<=0){dispose(model);throw Error('Invalid model bounds');}
 model.scale.multiplyScalar(3.8/extent);model.updateMatrixWorld(true);box=new T.Box3().setFromObject(model);const center=box.getCenter(new T.Vector3());model.position.sub(new T.Vector3(center.x,box.min.y,center.z));scene.add(model);current=model;modelHeight=box.max.y-box.min.y;resetCamera();$('status').textContent=row.title+' · ready';
 }catch(e){if(token===serial&&!closed&&e.name!=='AbortError'){$('status').textContent='Could not load '+row.title+'. Tap Retry.';$('retry').hidden=false;}}
}
select.addEventListener('change',()=>void load());$('category').addEventListener('change',()=>{populate();void load();});$('retry').addEventListener('click',()=>void load());
$('rotate').addEventListener('click',()=>{if(!controls)return;controls.autoRotate=!controls.autoRotate;$('rotate').setAttribute('aria-pressed',String(controls.autoRotate));});$('reset-camera').addEventListener('click',resetCamera);
$('recording').addEventListener('change',e=>{const file=e.target.files[0];if(file){localAudio.set(select.value,file);void setAudio(MOTORSHOW_CATALOG.find(v=>v.id===select.value));}});
audio.volume=.35;audio.addEventListener('error',()=>{if(audio.getAttribute('src'))$('audioStatus').textContent='Recording could not be played. Try another format.';});
let last=0;function animate(time){if(time-last<1000/30)return;last=time;controls.update();renderer.render(scene,camera);}renderer?.setAnimationLoop(animate);
document.addEventListener('visibilitychange',()=>{if(document.hidden){audio.pause();renderer?.setAnimationLoop(null);}else renderer?.setAnimationLoop(animate);});
window.addEventListener('pagehide',()=>{closed=true;serial++;audioSerial++;request?.abort();stopAudio();observer.disconnect();renderer?.setAnimationLoop(null);dispose(current);dispose(floor);dispose(ring);env?.dispose();draco.dispose();controls?.dispose();renderer?.dispose();},{once:true});void load();
