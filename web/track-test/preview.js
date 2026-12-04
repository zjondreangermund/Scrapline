import {VenuePaddock} from '/venuePaddock.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {PreviewScene} from './scene.js';
import {VenueCrowd} from '/venueCrowd.js';
import {VENUES} from '/trackVenues.js';
import {VEHICLE_CATALOG} from '/vehicleCatalog.js';
import {enhanceMaterials} from '/world.js';
import {newVehicle,beginLaunch,advanceVehicle,shift} from '/racePhysics.js';
import {vehicleProfile} from '/vehicles.js';
import {enginePower} from '/engineUpgrades.js';
const $=id=>document.getElementById(id);
try{
 const scene=new T.Scene();scene.fog=new T.FogExp2('#91adbe',.0025);const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;document.body.prepend(renderer.domElement);
 const pmrem=new T.PMREMGenerator(renderer),env=new RoomEnvironment();scene.environment=pmrem.fromScene(env,.04).texture;env.dispose();pmrem.dispose();
 const camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.5,450),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxDistance=42;controls.minDistance=3;controls.maxPolarAngle=Math.PI*.49;
 const track=new PreviewScene(scene);track.atmosphere.mode='day';const crowd=new VenueCrowd(track.track),paddock=new VenuePaddock(track.track);let venueEpoch=0;
 for(const v of VENUES){const o=document.createElement('option');o.value=v.id;o.textContent=v.name;$('venue').append(o);}
 const carRoot=new T.Group();scene.add(carRoot);let car=null;
 const profile=vehicleProfile('golf-mk1');let vehicle=null,position=0,driving=false,side=false,inspection=false,previous=performance.now(),accumulator=0;
 function cameraAt(reset=false){const z=4-position;carRoot.position.set(-2.85,.06,z+2.2);const target=new T.Vector3(inspection?-36:-1,inspection?2.8:1,z);if(reset){controls.target.copy(target);camera.position.set(inspection?-19:side?11:7,inspection?7:side?3.8:9,z+10);controls.update();}else{const delta=target.clone().sub(controls.target);controls.target.add(delta);camera.position.add(delta);} $('position').value=String(Math.round(position));$('metres').textContent=Math.round(position)+' m';$('speed').textContent=Math.round((vehicle?.speed||0)*3.6)+' km/h';}
 function pause(){driving=false;$('drive').textContent='TEST DRIVE ▶';vehicle=null;accumulator=0;}
 function go(d){pause();inspection=false;position=Math.max(0,Math.min(1100,d));cameraAt(true);}
 function distance(){return Number($('distance').value);}
 function choose(){const epoch=++venueEpoch;$('status').dataset.cars='0';$('status').dataset.people='0';track.setVenue($('venue').value);$('buildings').textContent=track.venue.id==='ironline'?'PADDOCK':'BUILDINGS';track.finishGate.position.z=4-distance();go(0);const slots=track.venueScenery?.userData?.crowdSlots||[];$('status').textContent=slots.length?'Loading spectators…':'Visual test · no career or garage changes';paddock.show(track.venueScenery?.userData.paddockSlots||[]).then(n=>{if(epoch===venueEpoch)$('status').dataset.cars=String(n);});crowd.show(slots,{dense:!!track.venueScenery?.userData.denseCrowd}).then(n=>{if(epoch===venueEpoch){$('status').dataset.people=String(n);$('status').textContent=n?n+' spectators · private scenery test':slots.length?'Spectator assets unavailable · scenery test':'Visual test · no career or garage changes';}}).catch(()=>{if(epoch===venueEpoch)$('status').textContent='Spectators unavailable · scenery test';});}
 $('venue').value='coastal-circuit';$('venue').onchange=choose;$('distance').onchange=()=>{track.finishGate.position.z=4-distance();};$('start').onclick=()=>go(0);$('finish').onclick=()=>go(distance());$('runout').onclick=()=>go(distance()+100);$('position').oninput=()=>go(Number($('position').value));$('light').onclick=()=>{track.atmosphere.mode=track.atmosphere.mode==='day'?'night':'day';track.atmosphere.last=-1;$('light').textContent=track.atmosphere.mode.toUpperCase();};$('view').onclick=()=>{side=!side;$('view').textContent=side?'SIDE':'DRONE';cameraAt(true);};
 $('buildings').onclick=()=>{pause();inspection=true;position=46;cameraAt(true);if(track.venue.id==='ironline'){controls.target.set(-42,1,-40);camera.position.set(-25,12,-16);controls.update();}};$('crowd-view').onclick=()=>{pause();inspection=false;position=30;cameraAt(true);controls.target.set(20,3.5,-26);camera.position.set(5,5,-21);controls.update();};
 $('drive').onclick=()=>{inspection=false;if(driving){pause();return;}position=0;vehicle=newVehicle(enginePower(profile,{}),profile.drivetrain,undefined,distance());vehicle.rpm=(profile.launch.min+profile.launch.max)/2;beginLaunch(vehicle,'perfect',profile.traction,.2);driving=true;$('drive').textContent='STOP ■';cameraAt(true);};
 choose();const entry=VEHICLE_CATALOG.find(c=>c.id==='golf-mk1');new GLTFLoader().loadAsync(entry.path).then(({scene:model})=>{enhanceMaterials(model);const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());model.scale.multiplyScalar(entry.length/Math.max(size.x,size.z));const fitted=new T.Box3().setFromObject(model),center=fitted.getCenter(new T.Vector3());model.position.set(-center.x,-fitted.min.y,-center.z);const pivot=new T.Group();pivot.rotation.y=Math.PI;pivot.add(model);carRoot.add(pivot);car=model;}).catch(e=>{$('status').textContent='Car model unavailable; scenery test still works';console.error(e);});
 addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});
 renderer.setAnimationLoop(now=>{const dt=Math.min(.05,Math.max(0,(now-previous)/1000));previous=now;if(driving){accumulator+=dt;while(accumulator>=1/120){if(vehicle.rpm>=(profile.shift.min+profile.shift.max)/2)shift(vehicle,true,profile.shift.min,profile.shift.max,profile.traction);advanceVehicle(vehicle,1/120,1,false);accumulator-=1/120;}position=Math.min(1100,vehicle.distance);cameraAt();if(position>=distance()||vehicle.engineBlown){driving=false;$('drive').textContent='TEST DRIVE ▶';}}track.atmosphere.update(Date.now(),4-position);controls.update();renderer.render(scene,camera);});
}catch(e){$('status').textContent='3D preview unavailable: '+e.message;console.error(e);}
