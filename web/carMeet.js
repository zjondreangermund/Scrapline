import {RacerPicker} from './racerPicker.js';
import {activityLabel} from './presenceStatus.js';
import {readPreference,writePreference,meetView,MEET_VIEW_KEY} from './playerPreferences.js';

import * as T from 'three';
import {addMeetMurals,MEET_WALL} from './garageMurals.js';
import {standingMeetRacer} from './workshopAssets.js';
import {vehicleProfile} from './vehicles.js';
const $=id=>document.getElementById(id);
export const MEET_PAGE_SIZE=8;
export const BAY_HALF_WIDTH=2.8, BAY_REAR=-3.85, BAY_FRONT=4.8;
// Fixed, painted bays: rear row and two side rows. Page groups alternate
// between the two sets of eight. Never move a bay as new racers join.
export function meetBays(){
 const depth=MEET_WALL-4;
 const back=x=>({x,z:-depth,yaw:0}),left=z=>({x:-depth,z,yaw:Math.PI/2}),right=z=>({x:depth,z,yaw:-Math.PI/2});
 return [back(-3.2),back(3.2),back(-9.6),back(9.6),left(-8),right(-8),left(-1),right(-1),back(-16),back(16),left(-15),right(-15),left(6),right(6),left(13),right(13)].map((s,i)=>({...s,number:i+1}));
}
export function meetSlot(index,count,page=0){const bays=meetBays();return bays[(Math.max(0,page)%2)*MEET_PAGE_SIZE+index]||bays[0];}
export function meetCarOffset(minZ,count){return -4+(count>=5?.65:1.3)-minZ;}
export function meetDriverSpot(bounds,_worker,offset=0){return {x:Math.min(BAY_HALF_WIDTH-.42,bounds.max.x+.55),z:Math.min(BAY_FRONT-.5,(bounds.min.z+bounds.max.z)/2+offset),yaw:Math.PI/2};}
// The overview is a camera INSIDE the central aisle, looking outward.
// Drag rotates the viewing direction, never an orbit outside the walls.
export function meetOverview(count,aspect,azimuth=0,elevation=.52,page=0){
 const dx=Math.sin(azimuth),dz=-Math.cos(azimuth),radius=4,lookDistance=23;
 const pitch=Math.max(.18,Math.min(.96,elevation)),height=4+Math.sin(pitch)*12;
 return {x:-dx*radius,y:height,z:-dz*radius,lookX:dx*lookDistance,lookZ:dz*lookDistance,lookY:Math.max(.6,height-Math.tan(pitch)*lookDistance)};
}
export function meetFocusPose(slot,aspect){
 const distance=Math.min(14,Math.max(6,4.4/Math.max(.35,aspect))),side=Math.min(3,distance*.35);
 const dx=Math.sin(slot.yaw),dz=Math.cos(slot.yaw);
 return {x:Math.max(-MEET_WALL+1,Math.min(MEET_WALL-1,slot.x+dx*distance+dz*side)),y:3.2,z:Math.max(-MEET_WALL+1,Math.min(MEET_WALL-1,slot.z+dz*distance-dx*side)),lookX:slot.x,lookZ:slot.z,lookY:.85};
}
// A single floor texture paints every bay, including vacant ones. The
// permanent layout needs no extra per-bay meshes or per-frame updates.
export function meetFloorTexture(doc){
 const canvas=doc.createElement('canvas');canvas.width=canvas.height=2048;const c=canvas.getContext('2d');if(!c)return null;
 const scale=canvas.width/(MEET_WALL*2);c.fillStyle='#303743';c.fillRect(0,0,canvas.width,canvas.height);
 c.translate(canvas.width/2,canvas.height/2);c.scale(scale,scale);
 c.strokeStyle='#39434e';c.lineWidth=.035;
 for(let x=-MEET_WALL;x<=MEET_WALL;x+=3){c.beginPath();c.moveTo(x,-MEET_WALL);c.lineTo(x,MEET_WALL);c.stroke();c.beginPath();c.moveTo(-MEET_WALL,x);c.lineTo(MEET_WALL,x);c.stroke();}
 for(const bay of meetBays()){
  c.save();c.translate(bay.x,bay.z);c.rotate(-bay.yaw);
  c.fillStyle='#252e38';c.fillRect(-BAY_HALF_WIDTH,BAY_REAR,BAY_HALF_WIDTH*2,BAY_FRONT-BAY_REAR);
  c.strokeStyle='#e9ddb0';c.lineWidth=.14;c.strokeRect(-BAY_HALF_WIDTH,BAY_REAR,BAY_HALF_WIDTH*2,BAY_FRONT-BAY_REAR);
  c.fillStyle='#d6aa53';c.fillRect(-1.25,BAY_REAR+.38,2.5,.19);
  c.fillStyle='#d7dce0';c.textAlign='center';c.textBaseline='middle';c.font='bold 0.86px sans-serif';c.fillText(String(bay.number).padStart(2,'0'),0,BAY_FRONT-.65);
  c.restore();
 }
 // Clear circulation aisle in the middle, with only understated approach lines.
 c.strokeStyle='#b29354';c.lineWidth=.1;c.setLineDash([1.1,.9]);c.beginPath();c.moveTo(-19,-19);c.lineTo(19,-19);c.lineTo(19,18);c.moveTo(-19,-19);c.lineTo(-19,18);c.stroke();c.setLineDash([]);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export const poseFor=id=>Array.from(String(id)).reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0)%3;
export function availableMeetPlayers(players,self){return [...players].sort((a,b)=>String(a.id).localeCompare(String(b.id)));}
function disposeObject(root){root.traverse(o=>{o.userData.dispose?.();if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}}});}
export class CarMeet{
 constructor({loadCar,disposeCar,getGarageScene,challenge,onChange}){Object.assign(this,{loadCar,disposeCar,getGarageScene,challenge,onChange,players:[],entries:new Map(),page:0,selected:null,active:false,serial:0,busy:false});
 $('meet-open').onclick=()=>this.open();$('meet-close').onclick=()=>{this.returnAfterRace=false;this.close();$('friend-close').click();};
 $('meet-live').onclick=()=>{this.returnAfterRace=false;this.close();$('live-races').scrollIntoView?.({block:'nearest'});};
 $('meet-prev').onclick=()=>this.changePage(-1);$('meet-next').onclick=()=>this.changePage(1);$('meet-overview').onclick=()=>{this.selected=null;this.azimuth=0;this.elevation=.52;writePreference(MEET_VIEW_KEY,meetView(this));this.targetCamera();this.controls();};
 $('meet-quarter').onclick=()=>this.sendChallenge(402.336);$('meet-long').onclick=()=>this.sendChallenge(800);
 this.racerPicker=new RacerPicker($('meet-racer-picker'));
 $('meet-racer-picker').onchange=()=>{const id=$('meet-racer-picker').value;if(id)this.focus(id);else{this.selected=null;this.targetCamera();this.controls();}};
 $('meet-chat-toggle').onclick=()=>this.toggleChat();$('meet-fullscreen').onclick=()=>$('fullscreen-garage').click();
 $('meet-garage').onclick=()=>{this.returnAfterRace=false;this.close();$('friend-close').click();};

 this.observer=new MutationObserver(()=>{if($('friend-panel').hidden&&this.active){this.returnAfterRace=false;this.close();}});
 this.observer.observe($('friend-panel'),{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.active)this.close();});
 }
 open(){if(this.active||this.busy)return;this.active=true;this.returnAfterRace=true;this.page=0;this.selected=null;Object.assign(this,meetView(readPreference(MEET_VIEW_KEY)));this.drag=null;this.toggleChat(false);$('meet-view').hidden=false;document.body.classList.add('car-meet-open');
 try{this.renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(1.25,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;$('meet-stage').append(this.renderer.domElement);
 this.scene=new T.Scene();this.scene.background=new T.Color('#111927');this.scene.fog=new T.Fog('#111927',180,300);this.camera=new T.PerspectiveCamera(42,1,.1,320);const start=meetOverview(1,1,this.azimuth,this.elevation);this.camera.position.set(start.x,start.y,start.z);this.look=new T.Vector3(start.lookX,start.lookY,start.lookZ);this.goal=this.camera.position.clone();this.goalLook=this.look.clone();this.camera.lookAt(this.look);
 this.scene.add(new T.HemisphereLight('#d9e8ff','#514033',2.1));const light=new T.DirectionalLight('#fff1d1',3);light.position.set(-4,10,6);this.scene.add(light);
 const floorMap=meetFloorTexture(document),floor=new T.Mesh(new T.PlaneGeometry(MEET_WALL*2,MEET_WALL*2),new T.MeshStandardMaterial({color:floorMap?'#ffffff':'#303744',map:floorMap,roughness:.93}));floor.rotation.x=-Math.PI/2;this.scene.add(floor);addMeetMurals(this.scene,this.getGarageScene?.());
 this.bindOrbit(this.renderer.domElement);this.targetCamera();this.refresh();this.frame();
 }catch(e){$('meet-status').textContent='3D unavailable on this device. Use the online racer list.';this.returnAfterRace=false;this.close();this.onChange();return;}this.onChange();}
 close(){if(!this.active)return;writePreference(MEET_VIEW_KEY,meetView(this));this.active=false;this.serial++;this.loadQueue=[];cancelAnimationFrame(this.raf);for(const entry of this.entries.values())this.remove(entry);this.entries.clear();if(this.scene)disposeObject(this.scene);this.renderer?.dispose();this.renderer?.forceContextLoss();this.renderer?.domElement.remove();this.w=this.h=0;this.scene=this.renderer=null;$('meet-view').hidden=true;document.body.classList.remove('car-meet-open');this.drag=null;this.toggleChat(false);this.onChange();}
 toggleChat(open){const panel=$('community-chat'),button=$('meet-chat-toggle');if(!panel||!button)return;const value=open??panel.classList.contains('meet-chat-collapsed');panel.classList.toggle('meet-chat-collapsed',!value);button.setAttribute('aria-expanded',String(value));$('meet-chat-label').textContent=value?'CLOSE CHAT':'CHAT';button.setAttribute('aria-label',value?'Close community chat':'Open community chat');panel.dispatchEvent(new document.defaultView.CustomEvent('community-panel-toggle',{detail:value}));}
 bindOrbit(canvas){canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button>0)return;this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};canvas.setPointerCapture?.(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{const d=this.drag;if(!d||d.id!==e.pointerId)return;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;if(!d.moved){d.moved=true;this.selected=null;this.controls();}this.azimuth-=(e.clientX-d.lastX)*.007;this.elevation=Math.max(.18,Math.min(.96,this.elevation+(e.clientY-d.lastY)*.004));d.lastX=e.clientX;d.lastY=e.clientY;this.targetCamera();});
 canvas.addEventListener('pointerup',e=>{const d=this.drag;if(d?.id!==e.pointerId)return;this.drag=null;if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(!d.moved)this.pick(e);else writePreference(MEET_VIEW_KEY,meetView(this));});canvas.addEventListener('pointercancel',()=>{this.drag=null;});canvas.addEventListener('lostpointercapture',()=>{this.drag=null;});}
 setBusy(busy){this.busy=busy;if(busy&&this.active)this.close();this.controls();}
 setPlayers(players,self,busy){this.players=players;this.self=self;this.busy=busy;if(busy&&this.active){this.close();return;}if(this.active)this.refresh();}
 roster(){return availableMeetPlayers(this.players,this.self);}
 changePage(n){this.page=Math.max(0,Math.min(Math.max(0,Math.ceil(this.roster().length/MEET_PAGE_SIZE)-1),this.page+n));this.selected=null;this.targetCamera();this.refresh();}
 focus(id){const index=this.roster().findIndex(p=>p.id===id);if(index<0)return;if(!this.active)this.open();if(!this.active)return;this.page=Math.floor(index/MEET_PAGE_SIZE);this.selected=id;this.refresh();this.targetCamera();this.controls();}
 setChallengePending(value,to){this.challengePending=value;this.challengeTo=to;this.controls();}
 sendChallenge(distance){const p=this.roster().find(p=>p.id===this.selected);if(!p||p.id===this.self||p.busy||this.busy||this.challengePending)return;this.challenge(p.id,distance);}
 controls(){const p=this.roster().find(p=>p.id===this.selected);$('meet-selected').textContent=p?p.name+' · '+vehicleProfile(p.car).name+' · '+activityLabel(p):'Select a car or racer below.';for(const id of ['meet-quarter','meet-long'])$(id).disabled=!p||p.id===this.self||p.busy||this.busy||!!this.challengePending;for(const [id,label] of [['meet-quarter','402 M'],['meet-long','800 M']])$(id).textContent=this.challengePending&&p?.id===this.challengeTo?'CHALLENGE PENDING':'CHALLENGE · '+label;const roster=this.roster();this.racerPicker?.update(roster.map(q=>({id:q.id,label:q.name+' · '+vehicleProfile(q.car).name+' · '+activityLabel(q)})),this.selected||'');$('meet-prev').disabled=this.page===0;$('meet-next').disabled=(this.page+1)*MEET_PAGE_SIZE>=this.roster().length;}
 remove(entry){if(entry.car)this.disposeCar(entry.car);if(entry.driver)disposeObject(entry.driver);entry.group.removeFromParent();}
 async refresh(){if(!this.active||!this.scene)return;const roster=this.roster();this.page=Math.min(this.page,Math.max(0,Math.ceil(roster.length/MEET_PAGE_SIZE)-1));const visible=roster.slice(this.page*MEET_PAGE_SIZE,(this.page+1)*MEET_PAGE_SIZE);if(!roster.some(p=>p.id===this.selected))this.selected=null;
 const wanted=new Set(visible.map(p=>p.id));for(const [id,e] of this.entries)if(!wanted.has(id)||e.key!==JSON.stringify(visible.find(p=>p.id===id)?.display||{})){this.remove(e);this.entries.delete(id);}
 for(const [i,p] of visible.entries()){const slot=meetSlot(i,visible.length,this.page);let e=this.entries.get(p.id);if(e){e.group.position.set(slot.x,0,slot.z);e.group.rotation.y=slot.yaw;e.count=visible.length;this.positionEntry(e);continue;}const group=new T.Group();group.position.set(slot.x,0,slot.z);group.rotation.y=slot.yaw;group.userData.racerId=p.id;this.scene.add(group);e={group,key:JSON.stringify(p.display||{}),car:null,driver:null,count:visible.length};this.entries.set(p.id,e);this.queueEntry(p,e);}
 $('meet-status').textContent=roster.length+' connected cars · 16 bays · '+(this.page+1)+'/'+Math.max(1,Math.ceil(roster.length/MEET_PAGE_SIZE));this.targetCamera();this.controls();}
 queueEntry(p,e){this.loadQueue??=[];this.loadQueue.push({p,e});this.pumpEntries();}
 pumpEntries(){while(this.active&&(this.loadingEntries||0)<2&&this.loadQueue?.length){const {p,e}=this.loadQueue.shift();if(this.entries.get(p.id)!==e)continue;this.loadingEntries=(this.loadingEntries||0)+1;this.loadEntry(p,e).finally(()=>{this.loadingEntries--;this.pumpEntries();});}}
 positionEntry(e){if(!e.car||!e.bounds)return;const offset=meetCarOffset(e.bounds.min.z,e.count);e.car.position.z=e.baseZ+offset;if(e.driver){const d=meetDriverSpot(e.bounds,e.worker,offset);e.driver.position.set(e.driverBase.x+d.x,e.driverBase.y,e.driverBase.z+d.z);e.driver.rotation.y=d.yaw;}}
 async loadEntry(p,e){const valid=()=>this.active&&this.entries.get(p.id)===e;try{const car=await this.loadCar({...p.display,car:p.car},valid);if(!car)return;if(!valid()){this.disposeCar(car);return;}e.car=car;const b=new T.Box3().setFromObject(car),pose=poseFor(p.id);e.bounds=b;e.baseZ=car.position.z;e.worker=false;e.group.add(car);this.positionEntry(e);const driver=await standingMeetRacer(pose,valid).catch(()=>null);if(!valid()){if(driver)disposeObject(driver);return;}if(driver){e.driver=driver;e.driverBase=driver.position.clone();e.group.add(driver);this.positionEntry(e);}else $('meet-status').textContent+=' · Driver asset unavailable on this device';}
 catch(err){if(valid())$('meet-status').textContent+=' · Could not load '+p.name+"'s car";}}
 targetCamera(){if(!this.camera)return;const e=this.entries.get(this.selected),aspect=this.camera.aspect||1,v=e?meetFocusPose({x:e.group.position.x,z:e.group.position.z,yaw:e.group.rotation.y},aspect):meetOverview(0,aspect,this.azimuth,this.elevation,this.page);this.goal.set(v.x,v.y,v.z);this.goalLook.set(v.lookX,v.lookY,v.lookZ);}
 pick(event){if(!this.renderer||!this.camera)return;const rect=this.renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),this.camera);const hits=ray.intersectObjects([...this.entries.values()].map(e=>e.group),true);for(const hit of hits){let o=hit.object;while(o&&!o.userData.racerId)o=o.parent;if(o){this.focus(o.userData.racerId);return;}}}
 frame(){if(!this.active||!this.renderer)return;this.raf=requestAnimationFrame(()=>this.frame());const now=performance.now();if(document.hidden||now-(this.lastFrame||0)<33)return;this.lastFrame=now;const stage=$('meet-stage'),w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;if(this.w!==w||this.h!==h){this.w=w;this.h=h;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.targetCamera();}this.camera.position.lerp(this.goal,.16);this.look.lerp(this.goalLook,.16);this.camera.lookAt(this.look);this.renderer.render(this.scene,this.camera);}
}
