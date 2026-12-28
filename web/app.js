import {engineAccessCover} from './vehicleEngineBays.js';
import {ownedEngineParts,ownsEnginePart,enginePartPrice,purchaseEnginePart,FREE_TESTING_PARTS} from './ownedEngineParts.js';
import {workshopPoints,workshopBounds} from './workshopFraming.js';
import {mountWorkshopLayout} from './workshopLayout.js';
import {stockEngineSpec,engineVisualId} from './stockEngineCatalog.js';
import {setEngineAccessView} from './vehicleEngineBays.js';
import {downloadTune} from './tuneExport.js';
import {createVehicleExploder} from './vehicleExplode.js';
import {readWorldTransfer,returnToWorldURL,saveWorldTransfer} from './worldGarageTransfer.js';
import {CareerUI} from './careerUI.js';
import {Rankings} from './rankings.js';
import {AI_RIVALS,chooseRival,rivalBuild} from './aiRivals.js';
import {readPreference,writePreference,garageView,restoreGarageView,GARAGE_VIEW_KEY,cameraPoseKey,stableCameraVector} from './playerPreferences.js';
import {makeTune,parseTune,listTunes,saveTune,deleteTune} from './tunePresets.js';
import {tuneVehicle} from './racePhysics.js';
import {engineBlown,engineFailureMessage} from './engineFailure.js';
import {applyMultiplayerPrize} from './multiplayerRewards.js';
import {REPLICA_CATALOG,loadEngineReplica,replicaReady} from './engineReplicas.js';
import {loadWorkshopAssets,installDetailedRacer} from './workshopAssets.js';
import {bindWorkshopTouch,createEngineHighlights} from './workshopTouch.js';
import {createGarageLab} from './garageLab.js';
import {addGarageMurals} from './garageMurals.js';
import {serviceSetup,serviceCondition,recordService} from './workshopService.js';
import {isRacerResource} from './racerResources.js';
import {enginePartPreview} from './enginePartPreview.js';
import {applyEngineModel,engineBayStatus,setEngineCutaway,inspectEnginePart,engineStandMotor} from './engineModels.js';
import {installRacer} from './racer.js';
import {manufacturerGroups} from './manufacturers.js';
import {GarageShowroom,bindLobby} from './garageShowroom.js';
import {TUNING_PARTS,tuningSetup,tunedDrivetrain,onlineTuning} from './raceTuning.js';
import {TuningLock} from './tuningLock.js';
import {disposeCar} from './carResources.js';
import {fitZoom} from './workshopCamera.js';
import {requestLandscape} from './landscape.js';
import {safeSurfaceScale,syncRenderSurface,toggleFullscreen,fullscreenActive} from './fullscreen.js';
import {createWorkshop} from './workshop.js';
import {ENGINE_PARTS,ENGINE_SWAPS,engineSetup,engineMultiplier,enginePower,INTERNAL_PART_KEYS,internalVariant,availableSwaps,vehicleMass,partDescription} from './engineUpgrades.js';
import {buildRim} from './customRims.js';
import {AirbrushStudio} from './airbrushStudio.js';
import {applyLivery} from './liveryProjection.js';
import {validateLivery} from './liverySchema.js';
import {FriendRaces} from './friendRaces.js';
import {renderScale,nextAdaptiveScale} from "./renderQuality.js";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { VEHICLE_CATALOG,catalogVehicle } from "./vehicleCatalog.js";
import { vehicleProfile,readGearbox,canAutoShift,GEARBOX_OPTIONS,gearboxSelection } from "./vehicles.js";
import { rigWheels,groundVehicle } from "./carDetails.js";
import {applyRims,supportsRims,tintRims} from "./customRims.js";
import {WHEEL_STYLES,wheelStyle} from "./wheelStyles.js";
import {BONNET_STYLES,INTERIOR_STYLES,bonnetStyle,interiorStyle} from "./golfPartStyles.js";
import {partSupport,applyGolfParts} from "./golfParts.js";
import {MODULAR_OPTIONS,modularOptionsFor,modularSetup,stockSetup} from "./modularStyles.js";
import {applyModular,supportsModular} from "./modularGolf.js";
import { installWindowSeals } from "./windowSeals.js";
import { DragRace } from "./race.js";
import {installPhonePlaylist} from "./phonePlaylist.js";

import { batchStaticScenery } from "./staticBatching.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { enhanceMaterials, decorateGarage3D, installInterior } from "./world.js";

let bodyExploder=null,bodyExplodeBusy=false,bodyExplodeButton=null;
function restoreBodyView(){bodyExploder?.restore();bodyExploder=null;if(bodyExplodeButton){bodyExplodeButton.textContent='EXPLODED CAR';bodyExplodeButton.setAttribute('aria-pressed','false');}garageDirty=true;}
const worldQuery=new URLSearchParams(location.search),worldGarage=worldQuery.get('from')==='world'?readWorldTransfer():null;
const $ = id => document.getElementById(id);
const container = $("viewport");
const loading = $("loading");
const loadingDetails = $("loading-details");
const modelTag = $("model-tag");
const modelNote = $("model-note");
const toast = $("toast");
const wheelsBtn = $("wheels-btn");
const rimSelect=$("rim-style");
for(const style of WHEEL_STYLES){const option=document.createElement("option");option.value=style.id;option.textContent=style.name;rimSelect.append(option);}
let ownedParts=ownedEngineParts({});
let rimStyle="original",hoodChoice="original",trimChoice="original",modular=modularSetup({}),engineMods=engineSetup({}),tuning=tuningSetup({}),workshop=null;
const engineControls={};for(const [k,{options}] of Object.entries(ENGINE_PARTS)){const el=$("engine-"+k);engineControls[k]=el;for(const [id,label,gain] of options){const option=document.createElement("option");option.value=id;option.textContent=label;option.dataset.description=partDescription(k,id);el.append(option);}}
const modControls={};for(const [key,options] of Object.entries(MODULAR_OPTIONS)){const el=$("mod-"+key);modControls[key]=el;for(const [id,label] of options){const o=document.createElement("option");o.value=id;o.textContent=label;el.append(o);}}
const heightInput=$("mod-height"),heightText=$("mod-height-value");
const hoodSelect=$("bonnet-style"),trimSelect=$("interior-style");
for(const [select,styles] of [[hoodSelect,BONNET_STYLES],[trimSelect,INTERIOR_STYLES]])for(const style of styles){const option=document.createElement("option");option.value=style.id;option.textContent=style.name;select.append(option);}
const lightsBtn = $("lights-btn");
const bonnetBtn = $("bonnet-btn");
const paints = [...document.querySelectorAll("[data-paint]")];
const loader = new GLTFLoader();
// Retry a failed or truncated cached model with a fresh URL.
async function loadVehicleAsset(path){
  try{return await loader.loadAsync(path);}
  catch(first){
    console.warn('CRANK model download failed, retrying fresh:',path,first);
    const fresh=new URL(path,location.href);fresh.searchParams.set('crank-model-retry',String(Date.now()));
    return await loader.loadAsync(fresh.href);
  }
}
let renderer, scene, camera, controls, currentCar = null, bonnet = null, race = null, friends = null;
let workshopFrame=null,resizeViewport=()=>{},showroom=null,workshopLayout=null;
let garageObjects = [];
let garageLab=null,garageService=serviceSetup({});const engineHighlights=createEngineHighlights();
const mobileDevice=matchMedia("(pointer:coarse)").matches;
let qualityMode=localStorage.getItem('scrapline-render-quality')||'auto',adaptiveScale=mobileDevice?1:1.25;
let resolutionScale=renderScale(qualityMode,devicePixelRatio||1,false,adaptiveScale,mobileDevice);
let frameCost=0,qualityFrames=0,qualityStarted=0;
let paintMaterials = [], wheelMaterials = [], lightPairs = [];
let paintColor = "#dfded8", wheelDark = false, fourLights = true, bonnetOpen = false;
let importedUserFile = false;
let toastTimer,selectionRequest=0,garageDirty=true;

const studio=new AirbrushStudio({getCar:()=>currentCar,getControls:()=>controls,getCamera:()=>camera,getViewport:()=>renderer?.domElement,isGarage:()=>!race||race.phase==='garage',onDirty:()=>{garageDirty=true;},onOpen:()=>{restoreBodyView();garageLab?.close();if(bonnetOpen)bonnetBtn.click();if(workshopFrame&&camera){camera.zoom=workshopFrame.zoom;camera.updateProjectionMatrix();}}});

function message(text) {
  toast.textContent = text;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3200);
}
function setLoading(text) { loading.hidden = false; loading.style.display = "flex"; loadingDetails.textContent = text; }
function clearLoading() { loading.style.display = "none"; }
function init() {
  try {
    renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, powerPreference: "high-performance"});
  } catch (e) {
    clearLoading(); $("unsupported").hidden = false; console.error(e); return false;
  }
  const safeScale=scale=>safeSurfaceScale(container.clientWidth,container.clientHeight,scale,mobileDevice,Math.min(4096,renderer.capabilities.maxTextureSize||4096));
  resolutionScale=safeScale(resolutionScale);renderer.setPixelRatio(resolutionScale);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextrestored',()=>{garageDirty=true;});
  scene = new THREE.Scene();scene.addEventListener('brand-loaded',()=>{garageDirty=true;});
  // PMREM studio reflections make metallic bodywork and glass read as real 3D.
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const studio = new RoomEnvironment();
    // Large light cards create continuous highlights across the body curvature.
    for (const [x,y,z,color] of [[-3,3,0,0xdbeeff],[3,2,-2,0xff234a],[0,5,1,0xffffff]]) {
      const card=new THREE.Mesh(new THREE.PlaneGeometry(2,5),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
      card.position.set(x,y,z);card.lookAt(0,.7,0);studio.add(card);
    }
    const env = pmrem.fromScene(studio,0.03);
    scene.environment = env.texture;
    scene.environmentIntensity=.7;
    pmrem.dispose();studio.dispose();
  } catch(error){console.warn("Studio reflections disabled on this device",error);}
  scene.background = new THREE.Color("#090b12");
  scene.fog = new THREE.Fog("#090b12", 14, 32);
  camera = new THREE.PerspectiveCamera(window.innerWidth<700?44:36, 1, 0.03, 180);
  camera.position.set(...(window.innerWidth<700?[8.6,1.9,7.4]:[6.3,1.6,5.6]));
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, window.innerWidth<700?.65:.75, 0);
  controls.addEventListener('change',()=>{garageDirty=true;});
  let orbitStart=null;
  controls.addEventListener('start',()=>{orbitStart=cameraPoseKey(camera,controls);});
  controls.addEventListener('end',()=>{const moved=orbitStart!==null&&orbitStart!==cameraPoseKey(camera,controls);orbitStart=null;if(moved&&!workshopFrame&&race?.phase==='garage'&&!document.body.classList.contains('editor-open'))saveGarageView('');});
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.1;
  controls.maxDistance = 10.5;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.enablePan = false;
  controls.update();
  const garageStart = scene.children.length;
  const hemis = new THREE.HemisphereLight("#b8c9e8", "#161321", .85); scene.add(hemis);
  // Warm directional sunlight gives the body real panel highlights and soft ground shadows.
  const key = new THREE.DirectionalLight("#fff0d8", 3.1);
  key.position.set(-5.5, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(mobileDevice?768:1536,mobileDevice?768:1536);
  key.shadow.camera.left=-9;key.shadow.camera.right=9;
  key.shadow.camera.top=8;key.shadow.camera.bottom=-8;
  key.shadow.camera.near=.5;key.shadow.camera.far=28;
  key.shadow.bias=-.00018;key.shadow.normalBias=.025;
  key.shadow.radius=mobileDevice?5:7;
  scene.add(key);
  const rim = new THREE.DirectionalLight("#94d7ff", 1.0); rim.position.set(-5, 5, -3); scene.add(rim);
  const warm = new THREE.PointLight("#ff1747", 24, 12); warm.position.set(4, 3, -4); scene.add(warm);
  makeGarage();
  decorateGarage3D(scene);
  addGarageMurals(scene);
  loadWorkshopAssets(scene,()=>{garageDirty=true;}).then(()=>installDetailedRacer(currentCar)).then(()=>{garageDirty=true;}).catch(console.warn);
  garageObjects = scene.children.slice(garageStart);
  garageObjects.forEach(object=>{if(object.isGroup)batchStaticScenery(object);});
  const phonePlaylist=installPhonePlaylist(document,{getBlocked:()=>document.body.classList.contains('in-race')||document.body.classList.contains('spectating')||!!garageLab?.running||!!race?.audio?.muted});
  race = new DragRace({scene,camera,controls,getCar:()=>currentCar,garageObjects,onNotice:message,beforeEnter:()=>{phonePlaylist?.update({racing:true});showroom?.close();garageLab?.close(false);closeBonnet();closeEditor();},getCondition:(car,mods)=>car===currentCar?serviceCondition(garageService,mods,car.userData.vehicleId):{},onCondition:(car,mods,vehicle,flags)=>{if(car===currentCar){garageService=recordService(garageService,mods,vehicle,flags);savePrefs();garageLab?.sync();}}});
  race.startQuickRace=startQuickRace;
  garageLab=createGarageLab({doc:document,scene,getCar:()=>currentCar,getBuild:()=>({mods:engineMods,tuning}),getRace:()=>race,canWork:()=>race?.phase==='garage'&&!friends?.session?.room&&!friends?.connecting&&!friends?.spectator?.busy,getService:()=>garageService,setService:value=>{garageService=serviceSetup(value);savePrefs();},onDirty:()=>{garageDirty=true;},focus:focusLab,notice:message,canStart:()=>{if(tuningLock.editing){message('Save & lock your tune before running the dyno.');return false;}return true;},onStateChange:()=>{if(garageLab?.mode==='dyno')workshopLayout?.openDyno();else workshopLayout?.closeDyno();syncEngine();workshop?.sync();workshopLayout?.sync();},onTransfer:()=>{if(engineBayStatus(currentCar).installed&&!engineBayStatus(currentCar).transferring)closeBonnet();syncEngine();workshop?.sync();}});
  if(globalThis.Colyseus?.Client)friends=new FriendRaces(race,{getPresence:()=>{refreshPresenceLivery();return {liveryId:currentCar?.userData.liveryId||null,car:currentCar?.userData.vehicleId||'golf-mk1',paint:paintColor,wheelDark,rimStyle,bonnetStyle:hoodChoice,interiorStyle:trimChoice,modular,engineMods,tuning,fourLights,gearbox:currentCar?.userData.gearbox||'factory',busy:race.phase!=='garage'};},getSelection:async()=>{if(bodyExplodeBusy)throw Error('Wait for the parts view to finish.');restoreBodyView();if(!currentCar)throw Error('Wait for your car to load.');if(currentCar.userData.engineRemoved)throw Error('Install the engine before entering a race.');const condition=serviceCondition(garageService,engineMods,currentCar.userData.vehicleId);if(engineBlown(condition))throw Error(engineFailureMessage(condition));garageLab?.close();closeBonnet();await publishRankingThumbnail();return {liveryId:await studio.shareForRace(),car:currentCar.userData.vehicleId||'golf-mk1',paint:paintColor,wheelDark,rimStyle:rimStyle,bonnetStyle:hoodChoice,interiorStyle:trimChoice,modular,engineMods,tuning:onlineTuning(tuning),fourLights,gearbox:currentCar.userData.gearbox||'factory'};},onEngineFailure:player=>{const id=player.config.car,currentId=currentCar?.userData.vehicleId||'golf-mk1';if(id===currentId){garageService=recordService(garageService,player.config.engineMods,player.vehicle);savePrefs();garageLab?.sync();}else{try{const storageKey=key+'-'+id,prefs=JSON.parse(localStorage.getItem(storageKey)||'{}');prefs.garageService=recordService(prefs.garageService,player.config.engineMods,player.vehicle);localStorage.setItem(storageKey,JSON.stringify(prefs));}catch(error){console.warn(error);}}},onPrize:prize=>{const id=currentCar?.userData.vehicleId||'golf-mk1';if(id===prize.car){const service=serviceSetup(garageService);if(applyMultiplayerPrize(service,prize,id)){garageService=service;savePrefs();garageLab?.sync();}}else{try{const storageKey=key+'-'+prize.car,prefs=JSON.parse(localStorage.getItem(storageKey)||'{}'),service=serviceSetup(prefs.garageService);if(applyMultiplayerPrize(service,prize,prize.car)){prefs.garageService=service;localStorage.setItem(storageKey,JSON.stringify(prefs));}}catch(error){console.warn('Could not save multiplayer reward',error);}}},onCareerReturn:async()=>{await career?.open();},loadCar:loadFriendCar,disposeCar});
  else $('friend-open').addEventListener('click',()=>message('Friend racing could not load. Refresh to try again.'));
  bindWorkshopTouch({canvas:renderer.domElement,getCar:()=>currentCar,getCamera:()=>camera,getBonnet:()=>engineAccessCover(currentCar)||bonnet,isOpen:()=>bonnetOpen,enabled:()=>!bodyExploder&&!bodyExplodeBusy&&race?.phase==='garage'&&garageLab?.mode!=='dyno'&&!document.body.classList.contains('airbrush-open')&&!friends?.session?.room&&!engineBayStatus(currentCar).transferring,openEditor:()=>{if(!document.body.classList.contains('editor-open'))studioToggle.click();},selectCategory:id=>{workshop.select(id);workshop.thumbnails();},showField:field=>{workshop.showField(field);if(garageLab?.mode==='stand'&&inspectEnginePart(currentCar,field.replace(/^engine-/,''))){garageLab.sync();garageDirty=true;}},toggleBonnet:()=>bonnetBtn.click(),onEngineAction:()=>{$('engine-install-toggle').click();},isInstalled:()=>engineBayStatus(currentCar).installed});
  {let tap=null;const ray=new THREE.Raycaster();renderer.domElement.addEventListener('pointerdown',e=>{tap={id:e.pointerId,x:e.clientX,y:e.clientY};});renderer.domElement.addEventListener('pointerup',e=>{const p=tap;tap=null;if(!bodyExploder||!p||p.id!==e.pointerId||Math.hypot(p.x-e.clientX,p.y-e.clientY)>8)return;const b=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);const hit=ray.intersectObject(currentCar,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true;});if(!hit)return;const record=bodyExploder.records.find(r=>{for(let o=hit.object;o;o=o.parent)if(o===r.object)return true;return false;});if(record)workshop.showField({wheels:'rim-style',front:'mod-front',rear:'mod-rear',skirts:'mod-skirts',bonnet:'bonnet-style',lamps:'mod-lamps',tails:'mod-tails',spoiler:'mod-spoiler'}[record.key]);});}
  $('warmup-ready').addEventListener('click',()=>race.readyToRace());
  const resize = () => {
    if (!renderer) return;
    resolutionScale=safeScale(renderScale(qualityMode,devicePixelRatio||1,race?.phase!=='garage',adaptiveScale,mobileDevice));
    syncRenderSurface(renderer,camera,container,resolutionScale,(w,h)=>{
      if(race)race.cameraSurface={width:w,height:h};
      if(workshopFrame&&race?.phase==='garage'&&document.body.classList.contains('editor-open')){
        if(document.body.classList.contains('airbrush-open'))camera.zoom=workshopFrame.zoom;
        else updateWorkshopCamera(w,h);
      }
    });garageDirty=true;
  };
  resizeViewport=resize;
  window.addEventListener("resize", resize);
  window.visualViewport?.addEventListener('resize',resize);
  window.screen?.orientation?.addEventListener?.('change',()=>{resize();requestAnimationFrame(resize);});
  document.addEventListener('fullscreenchange',resize);
  document.addEventListener('webkitfullscreenchange',resize);
  renderer.domElement.addEventListener('webglcontextrestored',resize);
  if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>{resize();studio.layout();}).observe(container);
  resize();
  const qualitySelect=$('render-quality');qualitySelect.value=qualityMode;
  qualitySelect.addEventListener('change',()=>{qualityMode=qualitySelect.value;try{localStorage.setItem('scrapline-render-quality',qualityMode);}catch{}message(qualityMode==='sharp'?'Sharp garage; race graphics adjust for smoothness.':qualityMode==='smooth'?'Smoother performance selected.':'Automatic graphics selected.');});
  let previousFrame = performance.now(),wasRacing=false,lastSurfaceCheck=0,lastSurfaceRacing=false;
  document.addEventListener("visibilitychange",()=>{
    previousFrame=performance.now();race?.clock.reset();if(race)race.greenShownAt=null;
    if(document.hidden)garageLab?.stopTest();race?.setAudioActive(!document.hidden);
  });
  window.addEventListener('blur',()=>{garageLab?.stopTest();race?.setAudioActive(false);});
  window.addEventListener('focus',()=>race?.setAudioActive(!document.hidden));
  window.addEventListener('pagehide',()=>{garageLab?.stopTest();race?.setAudioActive(false);});
  function frame(now) {
    requestAnimationFrame(frame);
    const dt=Math.max(0,(now-previousFrame)/1000);previousFrame=now;
    if(document.hidden)return;
    if (race) race.tick(dt);
    phonePlaylist?.update({racing:race?.phase!=='garage'||document.body.classList.contains('in-race')||document.body.classList.contains('spectating'),testing:!!garageLab?.running,muted:!!race?.audio?.muted,hidden:document.hidden});
    if(race?.phase==='garage')garageLab?.tick(dt);if(bodyExploder?.update(Math.min(.1,dt))){garageDirty=true;if(workshopFrame)updateWorkshopCamera();}
    const showEngine=race?.phase==='garage'&&document.body.classList.contains('editor-open')&&!document.body.classList.contains('airbrush-open')&&!engineBayStatus(currentCar).transferring&&garageLab?.mode!=='dyno'&&(bonnetOpen||garageLab?.mode==='stand');if(engineHighlights.update(showEngine?currentCar?.getObjectByName('EngineAssembly'):null))garageDirty=true;
    if(!race || race.phase==="garage") controls.update(dt);
    const racing=race?.phase!=='garage';
    if(racing!==wasRacing){garageDirty=true;wasRacing=racing;frameCost=0;qualityFrames=0;qualityStarted=now;}
    // Resize events already handle orientation and fullscreen. A low-rate fallback
    // catches missed events without forcing layout reads on every animation frame.
    let surfaceChanged=false;
    if(now-lastSurfaceCheck>=250||racing!==lastSurfaceRacing){lastSurfaceRacing=racing;lastSurfaceCheck=now;
    const targetScale=safeScale(renderScale(qualityMode,devicePixelRatio||1,racing,adaptiveScale,mobileDevice));
    if(Math.abs(targetScale-resolutionScale)>.01){resolutionScale=targetScale;resize();}
    surfaceChanged=syncRenderSurface(renderer,camera,container,resolutionScale,(w,h)=>{
      if(race)race.cameraSurface={width:w,height:h};
      if(workshopFrame&&!racing&&document.body.classList.contains('editor-open')&&!document.body.classList.contains('airbrush-open'))updateWorkshopCamera(w,h);
    });
    }
    if(surfaceChanged){garageDirty=true;if(racing&&race.phase!=='replay'&&race.phase!=='complete')race.frameCamera(0,true);}
    if(!racing&&friends?.online?.meet?.active){garageDirty=true;return;}if(!racing&&showroom?.active&&!garageDirty)return;
    if(!racing&&!garageDirty){qualityFrames=0;frameCost=0;qualityStarted=now;return;}
    const start=performance.now();
    renderer.render(scene,camera);garageDirty=false;
    race?.markFramePresented(performance.now());
    // Reduce pixel work only after sustained slow frames, including GPU/CPU stalls.
    frameCost+=Math.max(performance.now()-start,dt*1000);qualityFrames++;
    if(!qualityStarted)qualityStarted=now;
    if(now-qualityStarted>1000){
      if(qualityFrames>=2&&racing&&(qualityMode==='auto'||mobileDevice&&qualityMode==='sharp'))adaptiveScale=nextAdaptiveScale(adaptiveScale,frameCost/qualityFrames);
      frameCost=0;qualityFrames=0;qualityStarted=now;
    }
  }
  requestAnimationFrame(frame);
  return true;
}
function makeGarage() {
  // Rough, environment-lit floor avoids a second full scene render on phones.
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(32,32),
    new THREE.MeshStandardMaterial({color:0x16151c,roughness:.78,metalness:.04}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.005;floor.receiveShadow=true;scene.add(floor);
  // Soft contact shadow is transparent and mobile-friendly (no expensive shadow map required).
  const shadowCanvas=document.createElement("canvas");shadowCanvas.width=128;shadowCanvas.height=128;
  const shadowContext=shadowCanvas.getContext("2d");
  if(shadowContext){const g=shadowContext.createRadialGradient(64,64,7,64,64,63);g.addColorStop(0,"rgba(0,0,0,.68)");g.addColorStop(.6,"rgba(0,0,0,.39)");g.addColorStop(1,"rgba(0,0,0,0)");shadowContext.fillStyle=g;shadowContext.fillRect(0,0,128,128);
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.25,4.7),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.001;scene.add(shadow);
  }

}
const key = "scrapline-garage-preferences";
let presenceSharePending=false,presenceShareAfter=0;
function refreshPresenceLivery(){if(!currentCar||race?.phase!=='garage'||friends?.session?.room||friends?.connecting||studio.car!==currentCar||studio.processing||!studio.design.layers.length||presenceSharePending||Date.now()<presenceShareAfter)return;if(currentCar.userData.liveryId&&studio.shared&&Date.now()-studio.shared.at<55000)return;presenceSharePending=true;presenceShareAfter=Date.now()+5000;studio.shareForRace().catch(()=>{}).finally(()=>{presenceSharePending=false;});}
function savePrefs() {try{localStorage.setItem(key+'-'+(currentCar?.userData.vehicleId||'golf-mk1'),JSON.stringify({paintColor,wheelDark,fourLights,rimStyle,bonnetStyle:hoodChoice,interiorStyle:trimChoice,modular,engineMods,tuning,garageService,ownedEngineParts:ownedParts}));}catch(e){}}
function loadPrefs() {
  internalsDraft=null;externalDraft=null;completeBuildDraft=false;
  tuningLock.cancel();
  paintColor='#dfded8';wheelDark=false;fourLights=true;rimStyle='original';hoodChoice='original';trimChoice='original';modular=modularSetup({});engineMods=engineSetup({});tuning=tuningSetup({});garageService=serviceSetup({});ownedParts=ownedEngineParts({});
  try {const id=currentCar?.userData.vehicleId||'golf-mk1';const raw=localStorage.getItem(key+'-'+id)||(id==='golf-mk1'?localStorage.getItem(key):null);const p=JSON.parse(raw||"{}");garageService=serviceSetup(p.garageService);modular=modularSetup(p.modular);engineMods=engineSetup(p.engineMods,id);ownedParts=ownedEngineParts(p.ownedEngineParts,engineMods);tuning=tuningSetup(p.tuning);paintColor=p.paintColor||paintColor;wheelDark=!!p.wheelDark;rimStyle=wheelStyle(p.rimStyle||rimStyle);hoodChoice=bonnetStyle(p.bonnetStyle);trimChoice=interiorStyle(p.interiorStyle);fourLights=p.fourLights!==false;}catch(e){}
  paints.forEach(el=>el.classList.toggle("active",el.dataset.paint===paintColor));
}
function hasCabin(model){let found=false;model.traverse(o=>{if(/seat|interior|dashboard/i.test(o.name))found=true;});return found;}
async function setModel(model,title,custom,vehicleId) {
  restoreBodyView();
  engineHighlights.clear();garageLab?.close(false);garageDirty=true;
  if(race&&race.phase!=="garage")race.exit();
  for(const old of [race?.player,race?.aiCar])if(old){old.removeFromParent();old.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();}});}
  if(race){race.player=null;race.aiCar=null;}
  if(currentCar){closeBonnet();disposeCar(currentCar);scene.remove(currentCar);}
  currentCar = model;
  const prepared=currentCar.getObjectByName('ScraplinePreparedVehicle')||currentCar.getObjectByName('GolfMk1BlackSnow');
  if(prepared)Object.assign(currentCar.userData,prepared.userData);
  if(vehicleId)currentCar.userData.vehicleId=vehicleId;
  loadPrefs();
  const entry=catalogVehicle(currentCar.userData.vehicleId||'golf-mk1');
  enhanceMaterials(currentCar);
  scene.add(currentCar);
  const b = new THREE.Box3().setFromObject(currentCar);
  if(b.isEmpty()) throw new Error("The model contains no visible geometry.");
  const size = b.getSize(new THREE.Vector3());
  const horizontal = Math.max(size.x,size.z);
  const scale = (entry?.length||4.15) / Math.max(0.01,horizontal);
  currentCar.scale.multiplyScalar(scale);
  const bounds = new THREE.Box3().setFromObject(currentCar);
  const center = bounds.getCenter(new THREE.Vector3());
  currentCar.position.set(-center.x,-bounds.min.y,-center.z);
  if(custom&&!hasCabin(currentCar))installInterior(currentCar);
  if(!currentCar.userData.preparedAsset)installWindowSeals(currentCar);installRacer(currentCar);installDetailedRacer(currentCar).then(()=>{garageDirty=true;}).catch(console.warn);rigWheels(currentCar);groundVehicle(currentCar,.006);
  importedUserFile = custom;
  if(race && race.phase!=="garage") race.exit();
  modelTag.textContent=title;
  modelNote.textContent=currentCar.userData.preparedAsset?'DETAILED '+(entry?.title||'PROJECT CAR').toUpperCase()+' • '+(entry?.author||'Black Snow').toUpperCase():custom?"SAVED GOLF MODEL • GEOMETRY FROM YOUR FILE":"ORIGINAL HATCHBACK • WORK IN PROGRESS";
  const profile=vehicleProfile(currentCar.userData.vehicleId||'golf-mk1');
  $('car-heading').replaceChildren(document.createTextNode((entry?.heading||'PROJECT')+' '),Object.assign(document.createElement('em'),{textContent:entry?.badge||'CAR'}));
  $('asset-model-link').href=entry?.source||VEHICLE_CATALOG[0].source;
  $('asset-model-link').textContent=(entry?.title||'Golf model')+' by '+(entry?.author||'Black Snow');
  $('asset-license-link').href=entry?.licenseUrl||'https://creativecommons.org/licenses/by/4.0/';
  $('asset-license-link').textContent=(entry?.license||'CC BY 4.0')+(entry?.nonCommercial?' · non-commercial model':'');
  showroom?.setSelected(profile.id);document.querySelectorAll('[data-vehicle]').forEach(b=>{const chosen=!custom&&b.dataset.vehicle===profile.id;b.setAttribute('aria-pressed',String(chosen));if(chosen){const group=b.closest('details');if(group)group.open=true;}});
  updateGearbox();
  setupParts();
  rimSelect.disabled=!supportsRims(currentCar);if(rimSelect.disabled)rimStyle="original";
  rimSelect.value=rimStyle;if(!rimSelect.disabled&&!applyRims(currentCar,rimStyle,wheelDark)){rimStyle="original";rimSelect.value=rimStyle;}
  const support=partSupport(currentCar);hoodSelect.disabled=!support.bonnet;trimSelect.disabled=!support.interior;
  if(hoodSelect.disabled)hoodChoice='original';if(trimSelect.disabled)trimChoice='original';hoodSelect.value=hoodChoice;trimSelect.value=trimChoice;
  syncModularControls();
  applyCustomization(false);refreshReplica();
  if(!restoreGarageView(camera,controls)){controls.target.set(0,window.innerWidth<700?.65:.75,0);controls.update();}syncGarageView();syncTunePresets();
  await studio.attach(currentCar);
  clearLoading();
  if(!worldGarage)friends?.restore().catch(console.warn);
}
function setupParts() {
  paintMaterials = [];wheelMaterials=[];lightPairs=[];bonnet=null;bonnetOpen=false;
  const paintsSeen = new Set(), wheelsSeen = new Set();
  const materialCopies=new Map();
  currentCar.traverse(obj=>{
    if(obj.name==='Bonnet')bonnet=obj;
    if(!obj.isMesh||isRacerResource(obj))return;
    obj.frustumCulled = true;
    const mats = Array.isArray(obj.material)?obj.material:[obj.material];
    const changed = mats.map(m=>{
      if (!m) return m;
      let copy=materialCopies.get(m);
      if(!copy){copy=m.clone();materialCopies.set(m,copy);}
      const materialName=(m.name||"").toLowerCase();
      const objectName=obj.name.toLowerCase();
      const isPaint= /bodypaint|body.paint|carpaint/.test(materialName) || (importedUserFile && materialName==="metal");
      const isWheel= /alloy|wheelhub|wheelout/.test(materialName+" "+objectName);
      if(isPaint && copy.color&&!paintsSeen.has(copy)){paintMaterials.push(copy);paintsSeen.add(copy);}
      if(isWheel && copy.color&&!wheelsSeen.has(copy)){wheelMaterials.push(copy);wheelsSeen.add(copy);}
      return copy;
    });
    obj.material=Array.isArray(obj.material)?changed:changed[0];
    const lower=obj.name.toLowerCase();
    if(lower==="bonnet"||lower==="hood") bonnet=obj;
    if(lower.startsWith("headlights2_")||lower.startsWith("headlights4_"))lightPairs.push(obj);
  });
  lightsBtn.disabled=lightPairs.length===0;
  if(!lightPairs.length)lightsBtn.textContent="FIXED LIGHTS";
  else lightsBtn.innerHTML=(fourLights?"4-LIGHT LOOK":"2-LIGHT LOOK")+" <span>↻</span>";
  factoryCarSelect.value=currentCar.userData.vehicleId;
  bonnetBtn.disabled=!engineBayStatus(currentCar).supported;
  bonnetBtn.textContent=coverLabel(false);
  wheelsBtn.disabled=wheelMaterials.length===0;
}
async function refreshReplica(){
 const car=currentCar,id=engineVisualId(car?.userData.vehicleId,engineMods);if(!car||!REPLICA_CATALOG[id])return;
 $('replica-status').textContent=REPLICA_CATALOG[id].modular?'Loading modular engine model…':'Loading textured replica…';
 try{const ready=replicaReady(id)||await loadEngineReplica(id);if(car!==currentCar||engineVisualId(currentCar?.userData.vehicleId,engineMods)!==id)return;
 if(ready&&race?.phase==='garage'&&!engineBayStatus(car).transferring){engineHighlights.clear();applyEngineModel(car,engineMods);garageDirty=true;workshop?.refreshEngineThumbnails(car.userData.vehicleId+'|'+id+'|replica');}
 $('replica-status').textContent=ready?(REPLICA_CATALOG[id].modular?'Original CRANK modular model · removable mechanical components':'Textured exterior by '+REPLICA_CATALOG[id].author+' · CC BY 4.0 · simulated internals'):'Replica file missing · reference geometry only. Import the actual GLB.';
 }catch(error){console.warn(error);if(car===currentCar&&engineVisualId(car.userData.vehicleId,engineMods)===id)$('replica-status').textContent='Replica could not load; reference geometry only.';}
}
function applyCustomization(persist=true) {
  restoreBodyView();
  const reopenCover=bonnetOpen;if(reopenCover)closeBonnet();
  engineHighlights.clear();
  garageLab?.stopTest();
  garageDirty=true;
  const c=new THREE.Color(paintColor);
  paintMaterials.forEach(m=>m.color.copy(c));
  wheelMaterials.forEach(m=>m.color.set(wheelDark?"#252c35":"#aebbc7"));
  tintRims(currentCar,wheelDark);
  applyGolfParts(currentCar,hoodChoice,trimChoice,paintColor);
  applyModular(currentCar,modular,paintColor);
  applyEngineModel(currentCar,engineMods);
  wheelsBtn.innerHTML=(wheelDark?"DARK ALLOY":"SILVER ALLOY")+" <span>↻</span>";
  lightPairs.forEach(o=>o.visible=o.name.toLowerCase().startsWith("headlights4_")?fourLights:!fourLights);
  if(lightPairs.length)lightsBtn.innerHTML=(fourLights?"4-LIGHT LOOK":"2-LIGHT LOOK")+" <span>↻</span>";
  studio.invalidate(currentCar);
  if(currentCar){currentCar.userData.engineMods=engineSetup(engineMods);currentCar.userData.tuning=tuningSetup(tuning);}
  if(reopenCover)openBonnet();syncEngine();workshop?.sync();if(persist)savePrefs();
}
function updateWorkshopCamera(w=container.clientWidth,h=container.clientHeight){
  if(!camera||!workshopFrame||!currentCar)return;
  const corners=workshopPoints(garageLab?.focusObject||currentCar);
  if(!corners.length)return;
  camera.clearViewOffset();camera.aspect=Math.max(1,w)/Math.max(1,h);
  camera.zoom=Math.max(.05,fitZoom(camera,corners,.84));camera.updateProjectionMatrix();garageDirty=true;
}
function saveGarageView(view=''){if(!camera||!controls||workshopFrame||race?.phase!=='garage')return;const p=garageView({position:stableCameraVector(camera.position),target:stableCameraVector(controls.target),view});if(p)writePreference(GARAGE_VIEW_KEY,p);}
function syncGarageView(){const p=garageView(readPreference(GARAGE_VIEW_KEY));document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===p?.view));}
function beginWorkshopCamera(){
  if(!camera||!currentCar)return;
  saveGarageView(garageView(readPreference(GARAGE_VIEW_KEY))?.view||'');workshopFrame={height:Math.max(1,container.clientHeight),zoom:camera.zoom};
  const target=workshopBounds(currentCar).getCenter(new THREE.Vector3());
  camera.position.add(target.clone().sub(controls.target));controls.target.copy(target);controls.update();camera.clearViewOffset();
}
function focusLab(object){
 if(!camera||!controls||!currentCar)return;
 const target=workshopBounds(object||currentCar).getCenter(new THREE.Vector3());
 controls.target.copy(target);camera.position.copy(target).add(new THREE.Vector3(4.4,1.35,5.4));controls.update();
 if(workshopFrame)updateWorkshopCamera();garageDirty=true;
}
function focusView(view) {
  const distance = workshopFrame?camera.position.distanceTo(controls.target):window.innerWidth<700?9.4:7;
  const p = view==="front" ? [0,1.6,distance] : view==="rear" ? [0,1.6,-distance] : view==="side" ? [distance,1.5,0] : [3.2,7.6,3.2];
  if(workshopFrame){const direction=new THREE.Vector3(...p).normalize();camera.position.copy(controls.target).addScaledVector(direction,distance);controls.update();updateWorkshopCamera();}
  else{camera.position.set(...p);controls.target.set(0,window.innerWidth<700?.65:.75,0);controls.update();}
  if(!workshopFrame)saveGarageView(view);
  garageDirty=true;
  document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("selected",b.dataset.view===view));
}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>focusView(b.dataset.view)));
paints.forEach(b=>b.addEventListener("click",()=>{paintColor=b.dataset.paint;paints.forEach(x=>x.classList.toggle("active",x===b));applyCustomization();}));
wheelsBtn.addEventListener("click",()=>{wheelDark=!wheelDark;applyCustomization();});
rimSelect.addEventListener("change",()=>{const next=wheelStyle(rimSelect.value);if(applyRims(currentCar,next,wheelDark)){rimStyle=next;applyCustomization();}else{rimSelect.value=rimStyle;message("Rim fit unavailable on this model.");}});
hoodSelect.addEventListener("change",()=>{if(bonnetOpen)bonnetBtn.click();hoodChoice=bonnetStyle(hoodSelect.value);applyCustomization();});
trimSelect.addEventListener("change",()=>{trimChoice=interiorStyle(trimSelect.value);applyCustomization();});
function syncModularControls(){const enabled=supportsModular(currentCar),body=!!currentCar?.userData.preparedAsset,id=currentCar?.userData.vehicleId;for(const [key,el] of Object.entries(modControls)){el.replaceChildren(...modularOptionsFor(id,key).filter(([value])=>value!=='street'||id==='golf-mk1').map(([value,label])=>Object.assign(document.createElement('option'),{value,textContent:label})));el.disabled=!enabled&&!(body&&['front','rear','skirts'].includes(key));el.value=modular[key];}heightInput.disabled=!body;heightInput.value=String(modular.height);heightText.textContent=(modular.height>0?'+':'')+modular.height+' mm';$("stock-reset").disabled=!enabled;}
for(const [key,el] of Object.entries(modControls))el.addEventListener("change",()=>{modular=modularSetup({...modular,[key]:el.value});applyCustomization();});
heightInput.addEventListener("input",()=>{modular=modularSetup({...modular,height:Number(heightInput.value)});heightText.textContent=(modular.height>0?'+':'')+modular.height+' mm';applyCustomization();});
$("stock-reset").addEventListener("click",async()=>{if(engineBayStatus(currentCar).transferring){message("Finish the engine transfer first.");return;}if(!supportsModular(currentCar))return;const car=currentCar;if(studio.processing){message("Finish artwork processing before resetting.");return;}if(studio.design.layers.length&&!window.confirm("Reset all modifications, including the current airbrush design? You can undo the artwork reset in Airbrush Studio."))return;if(!await studio.resetToStock()||currentCar!==car)return;try{localStorage.removeItem("scrapline-gearbox-golf-mk1");}catch{}updateGearbox();if(bonnetOpen)bonnetBtn.click();modular=stockSetup();engineMods=engineSetup({});tuningLock.cancel();tuning=tuningSetup({});rimStyle='stock-steel';hoodChoice=trimChoice='original';paintColor='#dfded8';wheelDark=false;fourLights=true;rimSelect.value=rimStyle;hoodSelect.value=hoodChoice;trimSelect.value=trimChoice;paints.forEach(el=>el.classList.toggle("active",el.dataset.paint===paintColor));applyRims(currentCar,rimStyle,wheelDark);syncModularControls();applyCustomization();});
lightsBtn.addEventListener("click",()=>{if(!lightPairs.length){message("This model needs separately modeled light parts.");return;}fourLights=!fourLights;applyCustomization();});
function coverLabel(open){const rear=stockEngineSpec(currentCar?.userData.vehicleId)?.position!=='front';return (open?'CLOSE ':'OPEN ')+(rear?'ENGINE COVER':'BONNET');}
function closeBonnet(){if(!bonnetOpen)return;setEngineAccessView(currentCar,false);bonnetOpen=false;bonnetBtn.textContent=coverLabel(false);garageDirty=true;}
function openBonnet(){if(bonnetOpen)return true;if(!setEngineAccessView(currentCar,true)){message('Engine cover geometry is not separable on this model yet.');return false;}bonnetOpen=true;bonnetBtn.textContent=coverLabel(true);garageDirty=true;return true;}
bonnetBtn.addEventListener('click',()=>{if(engineBayStatus(currentCar).transferring)return;if(bonnetOpen)closeBonnet();else openBonnet();});
async function loadFriendCar(config,{meet=false,shouldContinue=()=>true}={}){
  const entry=catalogVehicle(config.car);if(!entry)throw Error('Unknown car');
  const {scene:model}=await loadVehicleAsset(entry.path);
  if(meet&&!shouldContinue()){disposeCar(model);return null;}
  const prepared=model.getObjectByName('ScraplinePreparedVehicle')||model.getObjectByName('GolfMk1BlackSnow');if(prepared)Object.assign(model.userData,prepared.userData);model.userData.vehicleId=config.car;model.userData.engineMods=engineSetup(config.engineMods);model.userData.tuning=tuningSetup(config.tuning);model.userData.gearbox=gearboxSelection(config.gearbox);
  enhanceMaterials(model);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());model.scale.multiplyScalar(entry.length/Math.max(.01,size.x,size.z));const fitted=new THREE.Box3().setFromObject(model),center=fitted.getCenter(new THREE.Vector3());model.position.set(-center.x,-fitted.min.y,-center.z);
  if(!model.userData.preparedAsset)installWindowSeals(model);if(!meet){installRacer(model);await installDetailedRacer(model).catch(console.warn);}rigWheels(model);groundVehicle(model,.006);
  model.traverse(o=>{if(isRacerResource(o))return;if(o.isMesh){const mats=(Array.isArray(o.material)?o.material:[o.material]).map(m=>{const copy=m.clone(),name=(m.name||'').toLowerCase();if(/bodypaint|body.paint|carpaint/.test(name))copy.color?.set(config.paint);if(/alloy|wheelhub|wheelout/.test(name+' '+o.name.toLowerCase()))copy.color?.set(config.wheelDark?'#252c35':'#aebbc7');return copy;});o.material=Array.isArray(o.material)?mats:mats[0];}const name=o.name.toLowerCase();if(name.startsWith('headlights2_')||name.startsWith('headlights4_'))o.visible=name.startsWith('headlights4_')?config.fourLights:!config.fourLights;});applyRims(model,config.rimStyle,config.wheelDark);applyGolfParts(model,config.bonnetStyle,config.interiorStyle,config.paint);applyModular(model,config.modular,config.paint);if(!meet)applyEngineModel(model,config.engineMods);if(model.getObjectByName('EngineAssembly'))model.getObjectByName('EngineAssembly').visible=false;model.userData.liveryId=config.liveryId||null;if(config.liveryId){try{const r=await fetch('/api/liveries/'+config.liveryId);if(!r.ok)throw Error('Opponent livery expired. Rejoin the room.');if(meet&&!shouldContinue()){disposeCar(model);return null;}await applyLivery(model,validateLivery(await r.json()));}catch(error){if(!meet)console.warn('Opponent artwork temporarily unavailable',error);}}return model;
}
async function selectVehicle(id,{remember=true}={}){
  const entry=catalogVehicle(id);if(!entry)throw new Error('Unknown car');
  const request=++selectionRequest;setLoading('Loading '+entry.title);
  let stage='download';
  try{
    const gltf=await loadVehicleAsset(entry.path);
    if(request!==selectionRequest){disposeCar(gltf.scene);return;}
    stage='garage setup';
    await setModel(gltf.scene,entry.title.toUpperCase(),false,entry.id);
    if(request!==selectionRequest)return;
    if(remember){try{localStorage.setItem('scrapline-model-choice','default');localStorage.setItem('scrapline-selected-vehicle',entry.id);}catch(error){console.warn('Car loaded; selection could not be saved',error);}}
    $("unsupported").hidden=true;
  }catch(error){if(request===selectionRequest){clearLoading();message('Could not load '+entry.title+'. Try again.');}console.error('CRANK '+stage+' failed for '+entry.id,error);throw new Error(stage+': '+(error?.message||String(error)),{cause:error});}
}
// Showroom uses original catalog GLBs, not substitute blocks or name-only lists.
async function loadShowroomCar(entry){
 const {scene:model}=await loadVehicleAsset(entry.path);
 try{enhanceMaterials(model);const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());if(box.isEmpty())throw Error('Empty vehicle model');model.scale.multiplyScalar(3.8/Math.max(.01,size.x,size.z));const fit=new THREE.Box3().setFromObject(model),center=fit.getCenter(new THREE.Vector3());model.position.add(new THREE.Vector3(-center.x,-fit.min.y,-center.z));return model;}catch(e){disposeCar(model);throw e;}
}
showroom=new GarageShowroom({groups:manufacturerGroups(VEHICLE_CATALOG),loadCar:loadShowroomCar,disposeCar,selectCar:selectVehicle,canOpen:()=>race?.phase==='garage'&&!friends?.session?.room&&!friends?.connecting&&!engineBayStatus(currentCar).transferring});
$("use-default-model").addEventListener("click",()=>selectVehicle('golf-mk1').catch(console.warn));
async function run() {
  loadPrefs();
  if(!init())return;
  // Never replace the saved selection just because its model failed to load.
  const saved=localStorage.getItem('scrapline-selected-vehicle');
  const requested=catalogVehicle(worldQuery.get('car'))?.id||catalogVehicle(saved)?.id||'golf-mk1';
  let failure;
  try{await selectVehicle(requested,{remember:false});return;}catch(error){failure=error;}
  if(requested!=='golf-mk1'){
    try{await selectVehicle('golf-mk1',{remember:false});message('Saved car unavailable. Your selection is preserved; choose it again in the garage.');return;}catch(error){console.warn('Golf recovery failed',error);}
  }
  clearLoading();
  const panel=$("unsupported");
  panel.hidden=false;
  panel.querySelector("b").textContent="Could not load the car model";
  panel.querySelector("span").textContent=(failure?.message||'Model unavailable').slice(0,180)+'. Your saved garage has not been reset.';
  let retry=document.getElementById('retry-car-model');
  if(!retry){retry=document.createElement('button');retry.type='button';retry.id='retry-car-model';retry.className='upload';retry.textContent='RETRY CAR MODEL';retry.onclick=()=>location.reload();panel.append(retry);}

}
function updateGearbox(){
  const profile=vehicleProfile(currentCar?.userData.vehicleId||'golf-mk1',engineMods);
  const equipped=gearboxSelection(readGearbox(profile,localStorage));
  if(currentCar)currentCar.userData.gearbox=equipped;
  const fitted=vehicleProfile(profile.id,engineMods,equipped);
  for(const button of $('gearbox-options').children)button.setAttribute('aria-pressed',String(button.dataset.gearbox===equipped));
  $("audio-status").textContent=profile.audio?.label||"Synthesized engine fallback";
  const soundCredit={
    'mazda-rx7':['Compatibility turbo-six recording: editboy23 · CC0','https://freesound.org/people/editboy23/sounds/496171/'],
    'bmw-e39':['Substitute M3 sound: ikbenraar · CC BY 4.0 · periodic resynthesis','https://freesound.org/people/ikbenraar/sounds/415276/'],
    'bmw-m4-f82':['Substitute turbo-six: editboy23 · CC0 · edited','https://freesound.org/people/editboy23/sounds/496171/'],
    'skyline-r33':['Substitute turbo-six: editboy23 · CC0 · edited','https://freesound.org/people/editboy23/sounds/496171/'],
    'bmw-e36':['Substitute six-cylinder: editboy23 · CC0 · edited','https://freesound.org/people/editboy23/sounds/496171/'],
    'audi-r8-gt-2011':['Audi R8 recording: Jonas Jocys · CC BY 4.0 · trimmed and looped','https://freesound.org/people/Jonas_Jocys/sounds/457733/'],
    'golf-mk1':['Golf GTI sound: EverydaySounds · CC0 · periodic resynthesis','https://freesound.org/people/EverydaySounds/sounds/268623/'],
    'supra-mk4':['Supra sound: editboy23 · CC0','https://freesound.org/people/editboy23/sounds/496171/'],
    'bmw-m3-e92':['M3 sound: ikbenraar · CC BY 4.0 · periodic resynthesis','https://freesound.org/people/ikbenraar/sounds/415276/'],
    'porsche-gt3-rs':['911 sound: jerry.berumen · CC BY 4.0 · periodic resynthesis','https://freesound.org/people/jerry.berumen/sounds/772802/']
  }[profile.audio?.creditVehicle||profile.id];
  $('audio-credit').replaceChildren();
  if(profile.audio?.recordedBank){$('audio-credit').textContent='Recorded engine · ';}
  else if(profile.audio?.synthesis){$('audio-credit').textContent='Original engine sound · compatibility recording credits: ';}
  if(soundCredit){const link=document.createElement('a');link.href=soundCredit[1];link.textContent=soundCredit[0];link.target='_blank';link.rel='noopener';$('audio-credit').appendChild(link);if(['bmw-m3-e92','bmw-e39','porsche-gt3-rs','audi-r8-gt-2011'].includes(profile.id)){const license=document.createElement('a');license.href='https://creativecommons.org/licenses/by/4.0/';license.textContent=' · License';license.target='_blank';license.rel='noopener';$('audio-credit').appendChild(license);}}

  const tune=fitted.drivetrain;
  $('gearbox-status').textContent=equipped==='automatic-conversion'?'LEGACY AUTO CONVERSION':fitted.gearboxLabel||'5-SPEED MANUAL';
  $('gearbox-details').textContent=(tune?.gears.length-1||5)+' forward gears · '+(canAutoShift(fitted,equipped)?'Automatic shifting available':'Manual shifting')+(tune?' · '+Math.round(tune.shiftSeconds*1000||100)+' ms base shift':'');
}
for(const [id,choice] of Object.entries(GEARBOX_OPTIONS)){
 const button=document.createElement('button');button.type='button';button.dataset.gearbox=id;button.className='gearbox-card';button.textContent=choice.label;
 button.onclick=()=>{if(!currentCar||race?.phase!=='garage'||friends?.session?.room||friends?.connecting||engineBayStatus(currentCar).transferring){message('Finish the current race or engine transfer first.');return;}const profile=vehicleProfile(currentCar.userData.vehicleId||'golf-mk1',engineMods);
 try{if(id==='factory')localStorage.removeItem('scrapline-gearbox-'+profile.id);else localStorage.setItem('scrapline-gearbox-'+profile.id,id);garageLab?.close(false);updateGearbox();message(choice.label+' fitted');}catch{message('Unable to save gearbox fitment online.');}};
 $('gearbox-options').append(button);
}
const tuningControls={},gearControls=[];
const tuningLock=new TuningLock(()=>tuning,next=>{tuning=next;applyCustomization();message('Tuning saved and locked.');},syncTuningLock);
const tuneContext=()=>[currentCar?.userData.vehicleId||'golf-mk1',currentCar?.userData.gearbox||'factory'];
function clearTuneExport(){const link=$('tune-export-link'),status=$('tune-export-status');if(link)link.hidden=true;if(status)status.hidden=true;}
function syncTunePresets(){clearTuneExport();const select=$('tune-presets'),old=select.value,tunes=listTunes(...tuneContext());select.replaceChildren(new Option('Choose a saved tune',''),...tunes.map(p=>new Option(p.name,p.name)));if(tunes.some(p=>p.name===old))select.value=old;$('tune-load').disabled=!select.value;$('tune-delete').disabled=!select.value;}
function selectedTune(){return listTunes(...tuneContext()).find(p=>p.name===$('tune-presets').value);}
function previewTune(p){if(!p)return; tuningLock.unlock();tuningLock.replace(p.tuning);message('Tune loaded into editor. Save & lock to make it your active default.');}
$('tune-presets').onchange=()=>{clearTuneExport();$('tune-load').disabled=$('tune-delete').disabled=!$('tune-presets').value;};
$('tune-save-as').onclick=()=>{try{if(tuningLock.editing){message('Save & lock the current tune first.');return;}const p=makeTune($('tune-name').value,...tuneContext(),tuning);const exists=listTunes(...tuneContext()).some(q=>q.name.toLowerCase()===p.name.toLowerCase());if(exists&&!window.confirm('Replace this saved tune?'))return;saveTune(p,{overwrite:exists});syncTunePresets();$('tune-presets').value=p.name;$('tune-presets').onchange();message('Saved tune: '+p.name);}catch(e){message(e.message);}};
$('tune-load').onclick=()=>previewTune(selectedTune());
$('tune-delete').onclick=()=>{const p=selectedTune();if(p&&window.confirm('Delete saved preset '+p.name+'? Your active setup is unchanged.'))try{deleteTune(p);syncTunePresets();}catch(e){message(e.message);}};
$('tune-export').onclick=()=>{try{if(tuningLock.editing)throw Error('Save & lock the current tune first.');const p=selectedTune()||makeTune($('tune-name').value||'My tune',...tuneContext(),tuning),file=downloadTune(p),link=$('tune-export-link'),status=$('tune-export-status');link.href=file.href;link.download=file.filename;link.hidden=false;status.textContent='Opening '+file.filename+'. If the download does not start, tap DOWNLOAD TUNE FILE below. Share the downloaded file as a document.';status.hidden=false;message('Tune export ready: '+file.filename);}catch(e){message(e.message);}};
$('tune-import').onclick=()=>$('tune-file').click();$('tune-file').onchange=async e=>{const file=e.target.files?.[0],context=tuneContext();e.target.value='';if(!file)return;try{if(file.size>65536)throw Error('Tune file is too large.');const p=parseTune(await file.text(),...context);if(tuneContext().join('/')!==context.join('/'))throw Error('Car or gearbox changed. Import again.');$('tune-name').value=p.name;previewTune(p);}catch(e){message(e.message);}};
const tuningHelp={ignition:'Retard timing for cooler running or advance it for more torque and heat.',mixture:'Lean for high-RPM pull, rich for cooler running at the cost of power.',launchPreload:'Soft reduces wheelspin; hard adds initial punch but can lose grip.',aero:'Low drag improves top speed; grip setting improves spin recovery but adds drag.',finalDrive:'Short gearing improves acceleration and reduces speed per gear; long gearing does the opposite.',powerBand:'Low-end torque helps launch; high-end power helps longer runs.',tyres:'Softer setting helps spin recovery but adds rolling resistance; firm reduces resistance.',clutch:'Gentle engagement reduces bad-shift penalties; quick shifts save time but punish mistakes.'};
for(const [key,part] of Object.entries(TUNING_PARTS)){const label=document.createElement('label');label.textContent=part.name;const output=document.createElement('output');output.id='tuning-value-'+key;const el=document.createElement('input');Object.assign(el,{id:'tuning-'+key,type:'range',min:'0',max:'10000',step:'1'});const help=document.createElement('small');help.textContent=tuningHelp[key];label.append(output,el,help);$('tuning-controls').append(label);tuningControls[key]=el;el.addEventListener('input',()=>{if(!tuningLock.set(key,Number(el.value)))syncTuningLock();});}
for(let i=0;i<10;i++){const row=document.createElement('label'),title=document.createElement('strong'),output=document.createElement('output'),input=document.createElement('input'),help=document.createElement('small');title.textContent='Gear '+(i+1)+' ratio';Object.assign(input,{type:'range',min:'0',max:'10000',step:'100',id:'gear-ratio-'+(i+1)});input.setAttribute('aria-label',title.textContent);help.textContent='Left: longer ratio and more speed per gear. Right: shorter ratio and more wheel torque.';row.append(title,output,input,help);$('gear-ratio-controls').append(row);gearControls.push({row,input,output});input.addEventListener('input',()=>{if(!tuningLock.setGear(i,Number(input.value)))syncTuningLock();});}
function syncGearRatios(value=tuningLock.value){const p=vehicleProfile(currentCar?.userData.vehicleId||'golf-mk1',engineMods,currentCar?.userData.gearbox||'factory'),stock=tuneVehicle(p.drivetrain),fit=tunedDrivetrain(stock,value);gearControls.forEach(({row,input,output},i)=>{row.hidden=i+1>=stock.gears.length;if(row.hidden)return;input.value=value.gearRatios[i];output.textContent=(fit.driveRatios?.[i+1]||1).toFixed(3)+'× stock ratio · '+fit.gears[i+1].toFixed(1)+' km/h at '+stock.rpmAtTop+' RPM';});}
$('tuning-copy').onclick=async()=>{const text=(currentCar?.userData.vehicleId||'golf-mk1')+' · '+Object.entries(tuningSetup(tuning)).filter(([k])=>k!=='gearRatios').map(([k,v])=>TUNING_PARTS[k].name+': '+(v/100).toFixed(2)).concat(tuning.gearRatios.map((v,i)=>'Gear '+(i+1)+': '+(v/100).toFixed(2))).join(' / ');try{await navigator.clipboard.writeText(text);message('Exact tuning positions copied.');}catch{message(text);}};
$('tuning-reset').onclick=()=>tuningLock.reset();
$('tuning-unlock').onclick=()=>tuningLock.unlock();$('tuning-save').onclick=()=>tuningLock.save();$('tuning-cancel').onclick=()=>{tuningLock.cancel();message('Unsaved tuning discarded.');};
function syncTuningLock(){const value=tuningLock.value,editing=tuningLock.editing;if(editing)clearTuneExport();syncGearRatios(value);for(const [key,el] of Object.entries(tuningControls)){el.value=value[key];el.disabled=!editing;$('tuning-value-'+key).textContent=(value[key]/100).toFixed(2)+' / 100';}for(const {input} of gearControls)input.disabled=!editing;$('tuning-unlock').hidden=editing;$('tuning-save').hidden=!editing;$('tuning-cancel').hidden=!editing;$('tuning-reset').disabled=!editing;$('tuning-copy').disabled=editing;$('tuning-lock-status').textContent=editing?'EDITING · Save & lock to apply. Cancel to restore your previous setup.':'LOCKED · Saved tuning is protected. Tap TUNE to adjust.';$('tuning-studio').classList.toggle('tuning-editing',editing);$('tune-save-as').disabled=editing;$('tune-export').disabled=editing;}
syncTuningLock();
const studioToggle=$("studio-toggle");
const requestedEngineDonor=new URLSearchParams(location.search).get('donor');
const donorRequest=document.createElement('section'),donorTitle=document.createElement('strong'),donorHelp=document.createElement('p'),donorFit=document.createElement('button');donorRequest.id='engine-donor-request';donorRequest.hidden=true;donorRequest.style.cssText='padding:10px;border:1px solid #dca65e;border-radius:6px;margin:8px 0';donorFit.id='engine-donor-fit';donorFit.type='button';donorFit.textContent='SELECT THIS DONOR';donorRequest.append(donorTitle,donorHelp,donorFit);$('engine-summary').append(donorRequest);
function requestedDonor(){const car=currentCar?.userData.vehicleId;return typeof requestedEngineDonor==='string'&&Object.hasOwn(ENGINE_SWAPS,requestedEngineDonor)&&ENGINE_SWAPS[requestedEngineDonor].cars.includes(car)?ENGINE_SWAPS[requestedEngineDonor]:null;}
function syncDonorRequest(bay){const spec=requestedDonor();donorRequest.hidden=!spec;if(!spec)return;const selected=engineMods.swap===requestedEngineDonor;donorTitle.textContent=spec.name;donorHelp.textContent=selected?(bay.installed?'Donor installed. Ready to drive.':'Donor selected. Install the engine to drive.'):bay.installed?'Remove the installed engine, then select this donor.':'Select this donor, then use INSTALL SELECTED ENGINE.';donorFit.disabled=selected||bay.installed||bay.transferring;}
donorFit.onclick=()=>{const spec=requestedDonor(),bay=engineBayStatus(currentCar);if(!spec||bay.installed||bay.transferring||race?.phase!=='garage'||friends?.session?.room||friends?.connecting)return;engineMods=engineSetup({...engineMods,swap:requestedEngineDonor},currentCar.userData.vehicleId);applyCustomization();updateGearbox();refreshReplica();};
const engineModelLink=document.createElement('a');engineModelLink.href=new URL('engine-models.html',import.meta.url).href;engineModelLink.textContent='VIEW NEW 3D ENGINE MODELS';engineModelLink.style.cssText='display:block;padding:10px;color:#ffd390;font:700 11px system-ui';engineModelLink.onclick=()=>{const url=new URL('engine-models.html',import.meta.url);url.searchParams.set('car',currentCar?.userData.vehicleId||'golf-mk1');url.searchParams.set('engine',engineVisualId(currentCar?.userData.vehicleId,engineMods)||'stock:'+(currentCar?.userData.vehicleId||'golf-mk1'));engineModelLink.href=url.href;};$('engine-summary').append(engineModelLink);
let internalsDraft=null,externalDraft=null,completeBuildDraft=false;
const internalKey=k=>k==='internals'||INTERNAL_PART_KEYS.includes(k);
const internalLockBar=document.createElement('div');internalLockBar.id='engine-internals-lock-bar';internalLockBar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;padding:6px 0';
const internalUnlock=document.createElement('button'),internalSave=document.createElement('button'),internalCancel=document.createElement('button');
for(const [b,label] of [[internalUnlock,'UNLOCK INTERNALS'],[internalSave,'SAVE & LOCK INTERNALS'],[internalCancel,'CANCEL INTERNALS']]){b.type='button';b.textContent=label;internalLockBar.append(b);}
$('engine-internals').parentElement.before(internalLockBar);
const externalLockBar=document.createElement('div');externalLockBar.id='engine-external-lock-bar';externalLockBar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;padding:6px 0';
const externalUnlock=document.createElement('button'),externalSave=document.createElement('button'),externalCancel=document.createElement('button');
for(const [b,label] of [[externalUnlock,'UNLOCK INTAKE / FUEL'],[externalSave,'SAVE & LOCK INTAKE / FUEL'],[externalCancel,'CANCEL INTAKE / FUEL']]){b.type='button';b.textContent=label;externalLockBar.append(b);}
internalLockBar.after(externalLockBar);
const canEditExternal=()=>race?.phase==='garage'&&!friends?.session?.room&&!friends?.connecting&&!garageLab?.running&&!engineBayStatus(currentCar).transferring;
externalUnlock.onclick=()=>{if(!canEditExternal()||completeBuildDraft)return;externalDraft={...engineMods};syncEngine();workshop?.sync();};
externalCancel.onclick=()=>{externalDraft=null;syncEngine();workshop?.sync();};
externalSave.onclick=()=>{if(!externalDraft||!canEditExternal())return;const raw={...engineMods};for(const k of Object.keys(engineControls))if(!internalKey(k))raw[k]=externalDraft[k];externalDraft=null;engineMods=engineSetup(raw,currentCar?.userData.vehicleId);applyCustomization();message('Intake / fuel saved and locked.');};
const presetBox=document.createElement('div');presetBox.id='engine-build-preset-box';presetBox.style.cssText='display:flex;flex-wrap:wrap;gap:6px;padding:6px 0';
const presetKind=document.createElement('select'),presetName=document.createElement('input'),presetList=document.createElement('select'),presetFile=document.createElement('input');
presetName.placeholder='Engine preset name';presetFile.type='file';presetFile.accept='.json,application/json';presetFile.hidden=true;
for(const [v,l] of [['internals','Internals'],['intake','Intake'],['complete','Complete engine parts']])presetKind.add(new Option(l,v));
presetBox.append(presetKind,presetName,presetList,presetFile);internalLockBar.after(presetBox);
const presetKeys=kind=>kind==='internals'?Object.keys(engineControls).filter(internalKey):kind==='intake'?['intake']:Object.keys(engineControls);
const presetContext=()=>({car:currentCar?.userData.vehicleId||'golf-mk1',engine:engineMods.swap||'stock'});
const presetStorage='crank-engine-presets-v1';
function readBuildPresets(){try{const raw=JSON.parse(localStorage.getItem(presetStorage)||'[]');return Array.isArray(raw)?raw.filter(p=>p&&typeof p==='object'&&typeof p.car==='string'&&typeof p.engine==='string'&&typeof p.kind==='string'&&typeof p.name==='string'):[];}catch{return [];}}
function refreshBuildPresets(){const c=presetContext(),old=presetList.value;presetList.replaceChildren(new Option('Choose saved build',''),...readBuildPresets().filter(p=>p.car===c.car&&p.engine===c.engine&&p.kind===presetKind.value).map(p=>new Option(p.name,p.name)));presetList.value=old;}
function makeBuildPreset(){if(internalsDraft||externalDraft)throw Error('Save & lock engine parts first.');const name=presetName.value.trim().slice(0,80);if(!name)throw Error('Enter a preset name.');return {version:1,...presetContext(),kind:presetKind.value,name,parts:Object.fromEntries(presetKeys(presetKind.value).map(k=>[k,engineMods[k]]))};}
function validateBuildPreset(p){const c=presetContext();if(p?.version!==1||p.car!==c.car||p.engine!==c.engine||!['internals','intake','complete'].includes(p.kind)||typeof p.name!=='string'||!p.name.trim()||p.name.length>80)throw Error('Preset is incompatible with this car or engine.');for(const k of presetKeys(p.kind))if(!ENGINE_PARTS[k].options.some(o=>o[0]===p.parts?.[k]))throw Error('Invalid part: '+k);return p;}
function storeBuildPreset(p){validateBuildPreset(p);const all=readBuildPresets(),same=q=>q.car===p.car&&q.engine===p.engine&&q.kind===p.kind&&q.name===p.name;if(all.some(same)&&!confirm('Replace saved engine preset?'))return;localStorage.setItem(presetStorage,JSON.stringify([...all.filter(q=>!same(q)),p]));refreshBuildPresets();presetList.value=p.name;}
function selectedBuildPreset(){const c=presetContext();return readBuildPresets().find(p=>p.car===c.car&&p.engine===c.engine&&p.kind===presetKind.value&&p.name===presetList.value);}
function applyBuildPreset(p){validateBuildPreset(p);if(race?.phase!=='garage'||friends?.session?.room||friends?.connecting||garageLab?.running||engineBayStatus(currentCar).transferring)throw Error('Return to the garage first.');if(p.kind==='intake'&&!externalDraft)throw Error('Unlock intake / fuel first.');if(p.kind==='complete'&&externalDraft)throw Error('Save or cancel intake edits first.');if(p.kind!=='intake'&&!internalsDraft)throw Error('Unlock internals first.');const keys=presetKeys(p.kind);for(const k of keys)if(!ownsEnginePart(ownedParts,k,p.parts[k])&&!buyWorkshopPart(k,p.parts[k]))throw Error('Part not owned: '+k);if(p.kind==='internals'){internalsDraft=engineSetup({...internalsDraft,...Object.fromEntries(keys.map(k=>[k,p.parts[k]]))},p.car);syncEngine();workshop?.sync();return;}if(p.kind==='complete'){completeBuildDraft=true;internalsDraft=engineSetup({...internalsDraft,...Object.fromEntries(keys.map(k=>[k,p.parts[k]]))},p.car);message('Complete build staged. Save & lock to apply.');syncEngine();workshop?.sync();return;}externalDraft=engineSetup({...externalDraft,intake:p.parts.intake},p.car);syncEngine();workshop?.sync();}
for(const [label,fn] of [['SAVE PRESET',()=>storeBuildPreset(makeBuildPreset())],['LOAD PRESET',()=>{const p=selectedBuildPreset();if(!p)throw Error('Choose a preset.');applyBuildPreset(p);}],['EXPORT FILE',()=>{const p=validateBuildPreset(selectedBuildPreset()||makeBuildPreset()),filename=p.name.replace(/[^a-z0-9_-]/gi,'_')+'.engine.json',href='/downloads/engine-presets/'+filename+'?preset='+encodeURIComponent(JSON.stringify(p));presetExportLink.href=href;presetExportLink.download=filename;presetExportLink.hidden=false;presetExportStatus.textContent='Export ready: '+filename+'. If the download does not start, tap DOWNLOAD ENGINE FILE.';presetExportStatus.hidden=false;presetExportLink.click();message('Engine preset export ready: '+filename);}],['IMPORT FILE',()=>presetFile.click()]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{try{fn();}catch(e){message(e.message);}};presetBox.append(b);}
const presetExportStatus=document.createElement('p'),presetExportLink=document.createElement('a');presetExportStatus.setAttribute('role','status');presetExportStatus.hidden=true;presetExportStatus.style.flexBasis='100%';presetExportLink.textContent='DOWNLOAD ENGINE FILE';presetExportLink.className='upload';presetExportLink.hidden=true;presetExportLink.style.flexBasis='100%';presetBox.append(presetExportStatus,presetExportLink);
presetKind.onchange=()=>{presetExportLink.hidden=presetExportStatus.hidden=true;refreshBuildPresets();};presetFile.onchange=async()=>{try{const f=presetFile.files[0];if(!f)return;if(f.size>65536)throw Error('Preset file too large.');const p=validateBuildPreset(JSON.parse(await f.text()));presetKind.value=p.kind;storeBuildPreset(p);message('Engine preset imported.');}catch(e){message(e.message);}finally{presetFile.value='';}};
function syncInternalLock(){refreshBuildPresets();externalUnlock.hidden=externalDraft!==null;externalSave.hidden=externalCancel.hidden=externalDraft===null;internalUnlock.hidden=internalsDraft!==null;internalSave.hidden=internalCancel.hidden=internalsDraft===null;}
internalUnlock.onclick=()=>{if(race?.phase!=='garage'||friends?.session?.room||garageLab?.running)return;completeBuildDraft=false;internalsDraft={...engineMods};syncEngine();workshop?.sync();};
internalCancel.onclick=()=>{internalsDraft=null;completeBuildDraft=false;syncEngine();workshop?.sync();};
internalSave.onclick=()=>{if(!internalsDraft||race?.phase!=='garage'||friends?.session?.room||garageLab?.running)return;const raw={...engineMods};for(const k of Object.keys(engineControls))if(internalKey(k)||completeBuildDraft)raw[k]=internalsDraft[k];internalsDraft=null;completeBuildDraft=false;engineMods=engineSetup(raw,currentCar?.userData.vehicleId);applyCustomization();message('Engine internals saved and locked.');};
function syncEngine(){syncInternalLock();syncTuningLock();syncTunePresets();for(const [k,el] of Object.entries(engineControls))el.value=INTERNAL_PART_KEYS.includes(k)?internalVariant(internalsDraft??engineMods,k):(internalKey(k)?(internalsDraft??engineMods)[k]:(externalDraft??engineMods)[k]);if(!REPLICA_CATALOG[engineVisualId(currentCar?.userData.vehicleId,engineMods)])$('replica-status').textContent=engineMods.swap?'Reference geometry · replica asset not yet supplied':'';const carId=currentCar?.userData.vehicleId||'golf-mk1',base=vehicleProfile(carId),mass=vehicleMass(carId,engineMods),swapSelect=$('engine-swap');swapSelect.replaceChildren(Object.assign(document.createElement('option'),{value:'stock',textContent:'Original engine'}),...availableSwaps(carId).map(([id,s])=>{const o=Object.assign(document.createElement('option'),{value:id,textContent:s.name});o.dataset.description=s.description+' Estimated engine mass: '+s.massKg+' kg; conversion hardware: 20 kg.';return o;}));const pct=Math.round(enginePower(base,engineMods)/base.engine.power*100);$('engine-power').textContent=(engineMods.swap?ENGINE_SWAPS[engineMods.swap].name+' · ':pct===100?'Stock · ':'Tuned · ')+pct+'% power · '+mass.massKg+' kg estimated vehicle mass ('+(mass.deltaKg>=0?'+':'')+mass.deltaKg+' kg)';$('engine-swap').value=engineMods.swap||'stock';const bay=engineBayStatus(currentCar);syncDonorRequest(bay);$('engine-swap').disabled=bay.transferring||(bay.supported&&bay.installed);for(const [k,el] of Object.entries(engineControls))el.disabled=(internalKey(k)?!internalsDraft:!externalDraft)||bay.transferring||!!garageLab?.running||(!FREE_TESTING_PARTS&&bay.supported&&bay.installed&&!garageLab?.editable);$('engine-inspect').disabled=!bay.supported||bay.transferring;$('engine-reset').disabled=bay.transferring||(bay.supported&&bay.installed);const button=$('engine-install-toggle');button.disabled=!bay.supported||bay.transferring;button.textContent=bay.transferring?'HOIST IN MOTION':bay.installed?'REMOVE ENGINE':'INSTALL SELECTED ENGINE';$('engine-bay-status').textContent=!bay.supported?'Performance conversion active · original engine geometry retained until this bay is prepared':bay.transferring?'ENGINE SUSPENDED · TRANSFER IN PROGRESS':bay.installed?(FREE_TESTING_PARTS?'ENGINE INSTALLED · UPGRADES AVAILABLE · REMOVE FOR SWAP':'ENGINE INSTALLED · REMOVE TO REBUILD'):'ENGINE REMOVED · BAY EMPTY';garageLab?.sync();workshop?.refreshEngineThumbnails(carId+'|'+(engineMods.swap||'stock'));}
$('engine-swap').addEventListener('change',()=>{internalsDraft=null;externalDraft=null;completeBuildDraft=false;engineMods=engineSetup({...engineMods,swap:$('engine-swap').value},currentCar?.userData.vehicleId);applyCustomization();updateGearbox();refreshReplica();});
$('engine-inspect').addEventListener('click',()=>{if(!engineBayStatus(currentCar).supported)return;garageLab?.close(false);if(!openBonnet())return;focusLab(currentCar);if(camera)focusView('top');message(currentCar.userData.engineRemoved?'Engine bay is empty.':'Engine bay · installed assembly.');});
$('installed-engine-test').addEventListener('click',()=>{if(engineBayStatus(currentCar).supported&&engineBayStatus(currentCar).installed&&!bonnetOpen)bonnetBtn.click();});
$('engine-install-toggle').addEventListener('click',()=>{if(!currentCar||race?.phase!=='garage'||!engineBayStatus(currentCar).supported)return;if(friends?.session?.room||friends?.connecting){message('Leave the friend race before removing or installing an engine.');return;}if(!openBonnet())return;const installed=!engineBayStatus(currentCar).installed;if(garageLab?.transfer(installed))message(installed?'Hoist returning engine to bay.':'Hoist lifting engine onto stand.');});

for(const [k,el] of Object.entries(engineControls))el.addEventListener("change",()=>{if(el.disabled||race?.phase!=='garage'||friends?.session?.room||friends?.connecting||engineBayStatus(currentCar).transferring||garageLab?.running)return;if(!ownsEnginePart(ownedParts,k,el.value)){if((!FREE_TESTING_PARTS&&garageLab?.mode==='dyno')||!buyWorkshopPart(k,el.value)){el.value=INTERNAL_PART_KEYS.includes(k)?internalVariant(engineMods,k):engineMods[k];workshop?.sync();message('Only owned parts can be fitted in the dyno room. Buy new parts in Customize.');return;}}const raw={...(internalKey(k)?internalsDraft:externalDraft)};if(INTERNAL_PART_KEYS.includes(k)&&raw.internals!=='stock'){for(const part of INTERNAL_PART_KEYS)raw[part]=internalVariant(raw,part);raw.internals='stock';}if(k==='internals')for(const part of INTERNAL_PART_KEYS)raw[part]='stock';if(internalKey(k)){if(!internalsDraft)return;internalsDraft=engineSetup({...raw,[k]:el.value},currentCar?.userData.vehicleId);syncEngine();workshop?.sync();return;}if(!externalDraft)return;externalDraft=engineSetup({...raw,[k]:el.value},currentCar?.userData.vehicleId);syncEngine();workshop?.sync();if(garageLab?.mode==='stand'&&inspectEnginePart(currentCar,k)){garageLab.sync();garageDirty=true;}});
$("engine-reset").addEventListener("click",()=>{if(!internalsDraft||!externalDraft){message("Unlock both sections before resetting engine parts.");return;}internalsDraft=null;externalDraft=null;completeBuildDraft=false;engineMods=engineSetup({});applyCustomization();updateGearbox();});
function rimThumbnail(id){
 if(!renderer)return null;return renderPartThumbnail(buildRim(id),false);
}
function renderPartThumbnail(model,fit=true){
 if(!renderer||!model)return null;const previewScene=new THREE.Scene();previewScene.background=new THREE.Color('#1b2a36');previewScene.environment=scene?.environment||null;previewScene.environmentIntensity=1.2;previewScene.add(model,new THREE.HemisphereLight(0xffffff,0x667789,2));const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(-2,3,4);previewScene.add(light);
 const cam=new THREE.PerspectiveCamera(38,1.25,.1,20);if(fit){const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());const span=Math.max(size.x,size.y,size.z,.1);model.position.sub(center);cam.position.set(span*1.45,span*1.05,span*1.8);cam.lookAt(0,0,0);}else{cam.position.set(.45,.28,3.7);cam.lookAt(0,0,-.10);}
 const target=new THREE.WebGLRenderTarget(180,144,{depthBuffer:true});target.texture.colorSpace=THREE.SRGBColorSpace;const previous=renderer.getRenderTarget();
 try{renderer.setRenderTarget(target);renderer.render(previewScene,cam);const pixels=new Uint8Array(180*144*4);renderer.readRenderTargetPixels(target,0,0,180,144,pixels);const canvas=document.createElement('canvas');canvas.width=180;canvas.height=144;const ctx=canvas.getContext('2d'),image=ctx.createImageData(180,144);for(let y=0;y<144;y++)image.data.set(pixels.subarray((143-y)*720,(144-y)*720),y*720);ctx.putImageData(image,0,0);return canvas.toDataURL('image/png');}
 finally{renderer.setRenderTarget(previous);target.dispose();model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});garageDirty=true;}
}
function buyWorkshopPart(field,variant){if(!currentCar||race?.phase!=='garage'||friends?.session?.room||friends?.connecting||(engineBayStatus(currentCar).transferring||garageLab?.running))return false;const result=purchaseEnginePart(ownedParts,garageService.credits,field,variant,{free:FREE_TESTING_PARTS});if(!result){message('Not enough CR. Buy new parts in Customize when you have enough CR.');return false;}ownedParts=result.owned;garageService=serviceSetup({...garageService,credits:result.credits});savePrefs();return true;}
workshop=createWorkshop(document,{getOwned:()=>ownedParts,getCredits:()=>garageService.credits,buyPart:buyWorkshopPart,focus:view=>{if(camera)focusView(view);},onCategory:id=>{if(bodyExplodeButton)bodyExplodeButton.hidden=!['body','wheels'].includes(id);if(!['body','wheels'].includes(id))restoreBodyView();if(id!=='engine'){tuningLock.cancel();garageLab?.close();}},onEngineFilter:key=>{if(key!=='tune')tuningLock.cancel();if(garageLab?.mode!=='stand')return;const expand=key==='internals'||key==='external';if(setEngineCutaway(currentCar,expand)){if(expand&&engineStandMotor(currentCar))focusLab(engineStandMotor(currentCar));garageLab.sync();garageDirty=true;}},onReassemble:()=>{if(garageLab?.mode==='stand'&&setEngineCutaway(currentCar,false)){garageLab.sync();garageDirty=true;}},renderRim:rimThumbnail,renderPart:(field,id)=>renderPartThumbnail(enginePartPreview(field,id,currentCar?.userData.vehicleId,engineMods))});
const factoryCarLabel=document.createElement('label'),factoryCarSelect=document.createElement('select');factoryCarLabel.textContent='VEHICLE';factoryCarLabel.style.cssText='display:flex;align-items:center;gap:8px;width:100%;font:700 10px system-ui';factoryCarSelect.id='factory-car-select';factoryCarSelect.setAttribute('aria-label','Select vehicle');factoryCarSelect.style.cssText='flex:1;min-width:0;padding:8px;background:#172630;color:#f3f6f6;border:1px solid #596674;border-radius:4px';for(const entry of VEHICLE_CATALOG)factoryCarSelect.add(new Option(entry.title,entry.id));factoryCarLabel.append(factoryCarSelect);factoryCarSelect.onchange=async()=>{if(bodyExplodeBusy||engineBayStatus(currentCar).transferring){factoryCarSelect.value=currentCar.userData.vehicleId;message('Finish the parts animation first.');return;}factoryCarSelect.disabled=true;try{const id=factoryCarSelect.value;await selectVehicle(id);factoryCarSelect.value=id;}catch{factoryCarSelect.value=currentCar.userData.vehicleId;}finally{factoryCarSelect.disabled=false;}};document.querySelector('.workshop-tools').append(factoryCarLabel);
document.querySelector('.workshop-tools').append($('stock-reset'));$('stock-reset').textContent='RESET CUSTOMIZATIONS';
bodyExplodeButton=document.createElement('button');bodyExplodeButton.id='body-explode';bodyExplodeButton.type='button';bodyExplodeButton.className='option-btn';bodyExplodeButton.textContent='EXPLODED CAR';bodyExplodeButton.setAttribute('aria-pressed','false');document.querySelector('.workshop-tools').append(bodyExplodeButton);bodyExplodeButton.onclick=async()=>{if(bodyExplodeBusy||!currentCar||race?.phase!=='garage'||engineBayStatus(currentCar).transferring)return;if(bodyExploder){restoreBodyView();return;}const car=currentCar;bodyExplodeBusy=true;bodyExplodeButton.disabled=true;$('customization').inert=true;try{const view=await createVehicleExploder(car);if(car!==currentCar||!document.body.classList.contains('editor-open')){view.restore();return;}bodyExploder=view;view.set(true);bodyExplodeButton.textContent='REASSEMBLE CAR';bodyExplodeButton.setAttribute('aria-pressed','true');focusView('side');garageDirty=true;message('Tap a separated part to choose its options.');}catch(e){restoreBodyView();message(e.message);}finally{bodyExplodeBusy=false;$('customization').inert=false;bodyExplodeButton.disabled=false;}};

document.getElementById('workshop-tabs').addEventListener('click',()=>workshop.thumbnails());
function closeEditor(){tuningLock.cancel();restoreBodyView();engineHighlights.clear();garageLab?.close(race?.phase==='garage');closeBonnet();document.body.classList.remove("editor-open");studioToggle.setAttribute("aria-expanded","false");if(workshopFrame&&camera){camera.zoom=workshopFrame.zoom;camera.updateProjectionMatrix();}const hadWorkshop=!!workshopFrame;workshopFrame=null;if(hadWorkshop&&race?.phase==='garage'&&camera){restoreGarageView(camera,controls);syncGarageView();}resizeViewport();garageDirty=true;}
studioToggle.addEventListener("click",()=>{
  if(document.body.classList.contains("editor-open")){closeEditor();return;}
  beginWorkshopCamera();document.body.classList.add("editor-open");studioToggle.setAttribute("aria-expanded","true");resizeViewport();garageDirty=true;workshop.sync();workshop.thumbnails();
});
$("editor-close").addEventListener("click",closeEditor);
$("race-start").addEventListener("click",closeEditor);
window.addEventListener("keydown",e=>{if(e.key==="Escape")closeEditor();});
const landscapeButton=$("landscape-start"),landscapeDisplay=window.matchMedia("(orientation: landscape)");
function syncLandscape(){landscapeButton.hidden=landscapeDisplay.matches;resizeViewport();}
const fullscreenButtons=[$('fullscreen-garage'),$('fullscreen-race')];
function syncFullscreen(){const active=fullscreenActive(document);for(const b of fullscreenButtons){b.textContent=active?'EXIT FULLSCREEN':'⛶ FULLSCREEN';b.setAttribute('aria-pressed',String(active));}resizeViewport();}
for(const b of fullscreenButtons)b.addEventListener('click',async()=>{const ok=await toggleFullscreen(document,globalThis.screen);if(!ok)message('Fullscreen is unavailable in this browser. On mobile, install CRANK to your home screen.');syncFullscreen();});
document.addEventListener('fullscreenchange',syncFullscreen);document.addEventListener('webkitfullscreenchange',syncFullscreen);syncFullscreen();
landscapeDisplay.addEventListener?.("change",syncLandscape);
landscapeButton.addEventListener("click",async()=>{const ok=await requestLandscape(document,landscapeDisplay,globalThis.screen,{gesture:true});if(!ok)message("Rotate your phone sideways. If needed, enable auto-rotate.");syncLandscape();});
syncLandscape();
if(window.matchMedia("(display-mode: standalone)").matches)requestLandscape(document,landscapeDisplay,globalThis.screen).then(syncLandscape);
for(const rival of AI_RIVALS){const option=document.createElement('option');option.value=rival.id;option.textContent=rival.name+' · '+catalogVehicle(rival.car).title+' · '+rival.skill;$('quick-rival').append(option);}
let quickRaceLoading=false;
async function publishRankingThumbnail(){try{if(!renderer||!scene||!camera||!currentCar)return;renderer.render(scene,camera);const source=renderer.domElement,canvas=document.createElement('canvas');canvas.width=256;canvas.height=160;const h=Math.min(source.height,source.width*.625);canvas.getContext('2d').drawImage(source,0,(source.height-h)/2,source.width,h,0,0,256,160);await fetch('/api/rankings/thumbnail',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CRANK-Garage':'1'},body:JSON.stringify({car:currentCar.userData.vehicleId||'golf-mk1',image:canvas.toDataURL('image/webp',.75)}),signal:AbortSignal.timeout(2500)});}catch{/* A thumbnail must never block a race. */}}
async function startQuickRace(){if(quickRaceLoading||!currentCar||race?.phase!=='garage'||friends?.session?.room||friends?.connecting||friends?.spectator?.busy)return;const source=currentCar;if(source.userData.engineRemoved){message('Install the engine before racing.');return;}if(engineBlown(serviceCondition(garageService,engineMods,source.userData.vehicleId))){message(engineFailureMessage(serviceCondition(garageService,engineMods,source.userData.vehicleId)));return;}const rival=chooseRival($('quick-rival').value),build=rivalBuild(rival);quickRaceLoading=true;$('race-start').disabled=true;setLoading('Preparing '+rival.name+' · '+build.profile.name);let model;try{model=await loadFriendCar({car:rival.car,paint:rival.paint,wheelDark:false,rimStyle:'original',bonnetStyle:'original',interiorStyle:'original',modular:stockSetup(),fourLights:true,gearbox:build.gearbox,engineMods:build.mods,tuning:build.tuning});if(source!==currentCar||race.phase!=='garage'||friends?.session?.room||friends?.connecting||friends?.spectator?.busy){disposeCar(model);model=null;return;}race.clearQuickRival();race.quickRival={rival,build,model,dispose:disposeCar};model=null;race.enter();if(race.phase==='garage')race.clearQuickRival();}catch(e){if(model)disposeCar(model);if(race?.phase==='garage')race.clearQuickRival();message('Could not prepare opponent: '+e.message);}finally{quickRaceLoading=false;$('race-start').disabled=false;clearLoading();}}

const careerPreview=!!document.querySelector('meta[name=crank-career-preview]');
const career=careerPreview?new CareerUI({onPractice:distance=>{if(distance){$('race-distance-choice').value=String(distance);$('distance-quarter').setAttribute('aria-pressed',String(distance<500));$('distance-long').setAttribute('aria-pressed',String(distance>=500));}startQuickRace();},selectCar:selectVehicle,onEvent:async run=>{if(!friends)throw Error('Online racing unavailable.');await friends.startCareer(run);}}):null;
if(careerPreview){const button=document.querySelector('[data-lobby=career]');button.disabled=false;button.removeAttribute('aria-disabled');button.textContent='Story Career · Private test';$('career-panel').removeAttribute('inert');}
const rankings=new Rankings({startRun:async()=>{if(!friends)throw Error('Online racing unavailable.');await friends.startRanked();},canOpen:()=>(!race||race.phase==='garage')&&!friends?.session?.room&&!friends?.connecting&&!quickRaceLoading,notice:message});
$('ranked-quick-start').onclick=async()=>{try{if(!friends)throw Error('Online racing unavailable.');closeEditor();await friends.startRanked();}catch(e){message(e.message);}};
document.body.classList.add('public-workshop-layout');
workshopLayout=mountWorkshopLayout({getLab:()=>garageLab,getCar:()=>currentCar,isTuningEditing:()=>tuningLock.editing,resize:()=>resizeViewport(),notice:message,renderPart:(field,id)=>renderPartThumbnail(enginePartPreview(field,id,currentCar?.userData.vehicleId,engineMods)),getOwned:()=>ownedParts});
function openDynoWorkspace(){if(!currentCar||race?.phase!=='garage')return;if(!document.body.classList.contains('editor-open'))studioToggle.click();garageLab?.showDyno();}
bindLobby({showroom,closeEditor,closeAirbrush:()=>studio.close(),openDyno:openDynoWorkspace,canNavigate:next=>!bodyExplodeBusy&&!quickRaceLoading&&(next==='rankings'?(!race||race.phase==='garage'):!!currentCar&&race?.phase==='garage')&&!friends?.session?.room&&!friends?.connecting&&!engineBayStatus(currentCar).transferring,openMeet:()=>{if(!friends){message('Multiplayer unavailable.');return;}friends.openMeet();},openCareer:()=>career?.open(),openRankings:()=>rankings.open(),notice:message});
run().then(()=>{if(worldGarage){const back=document.createElement('button');back.id='world-garage-return';back.textContent='SAVE & RETURN TO WORLD';Object.assign(back.style,{position:'fixed',top:'76px',left:'10px',zIndex:'85',padding:'12px',borderRadius:'8px',border:'1px solid #dca65e',color:'#ffe0a7',background:'#17212cf0',font:'700 11px system-ui'});document.body.append(back);back.onclick=async()=>{if(back.disabled||bodyExplodeBusy||loading.style.display!=='none'||studio.processing||engineBayStatus(currentCar).transferring)return;if(currentCar.userData.engineRemoved){message('Install the engine before returning to the world.');return;}back.disabled=true;back.textContent='SAVING…';try{restoreBodyView();savePrefs();await studio.save();await globalThis.crankCloudGarage?.flush();const state=saveWorldTransfer({...worldGarage,car:currentCar.userData.vehicleId});location.assign(returnToWorldURL(state,currentCar.userData.vehicleId));}catch(e){back.disabled=false;back.textContent='RETRY RETURN';message(e.message);}};if(!document.body.classList.contains('editor-open'))studioToggle.click();}const initialScreen=new URLSearchParams(location.search).get('screen');if(!document.body.classList.contains('editor-open')&&(initialScreen==='customize'||new URLSearchParams(location.search).has('car')||requestedDonor()))studioToggle.click();if(initialScreen==='dyno')openDynoWorkspace();if(requestedDonor())workshop.select('engine');if(careerPreview)document.querySelector('[data-lobby=career]').click();if(new URLSearchParams(location.search).get('screen')==='rankings')rankings.open();}).catch(e=>{console.error(e);clearLoading();$("unsupported").hidden=false;});
