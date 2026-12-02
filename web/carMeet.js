
import * as T from 'three';
import {addMeetMurals,MEET_WALL} from './garageMurals.js';
import {standingMeetRacer} from './workshopAssets.js';
import {vehicleProfile} from './vehicles.js';
const $=id=>document.getElementById(id);
export const MEET_PAGE_SIZE=8;
// Catalog cars point along local +Z. Back them into wall bays, leaving
// space behind the bumpers and a clear central aisle in front of the bonnets.
export function meetSlot(index,count){
 const depth=MEET_WALL-4,back={x:0,z:-depth,yaw:0};
 const rear=Math.min(4,Math.max(1,count)),slots=Array.from({length:rear},(_,i)=>({...back,x:(i-(rear-1)/2)*6.4}));
 for(const z of [-3.2,4.4])slots.push({x:-depth,z,yaw:Math.PI/2},{x:depth,z,yaw:-Math.PI/2});
 return slots[index]||back;
}
// Keep rear bumper near the wall; use actual model bounds rather than a fixed
// offset. Drivers remain inside the painted bay, beside or in front of the car.
export function meetCarOffset(minZ,count){return -4+(count>=5?.65:1.3)-minZ;}
export function meetDriverSpot(bounds,worker,offset=0){return {x:worker?0:Math.min(2.55,bounds.max.x+.55),z:Math.min(4.3,worker?bounds.max.z+offset+.42:(bounds.min.z+bounds.max.z)/2+offset),yaw:worker?Math.PI:Math.PI/2};}
export function meetOverview(count,aspect,azimuth=0,elevation=.64){
 const n=Math.max(1,Math.min(MEET_PAGE_SIZE,count)),slots=Array.from({length:n},(_,i)=>meetSlot(i,n));
 const lookX=(Math.min(...slots.map(s=>s.x))+Math.max(...slots.map(s=>s.x)))/2,lookZ=(Math.min(...slots.map(s=>s.z))+Math.max(...slots.map(s=>s.z)))/2;
 const radius=Math.max(...slots.map(s=>Math.hypot(s.x-lookX,s.z-lookZ)))+5.2,halfVertical=21*Math.PI/180,halfHorizontal=Math.atan(Math.tan(halfVertical)*Math.max(.45,aspect)),distance=radius/Math.sin(Math.min(halfVertical,halfHorizontal))+.6;
 return {x:lookX+Math.sin(azimuth)*distance*Math.cos(elevation),y:.65+distance*Math.sin(elevation),z:lookZ+Math.cos(azimuth)*distance*Math.cos(elevation),lookX,lookZ};
}
function parkingMarks(count){
 const n=Math.max(1,Math.min(MEET_PAGE_SIZE,count)),points=[];
 for(let i=0;i<n;i++){const {x,z,yaw}=meetSlot(i,n),c=Math.cos(yaw),s=Math.sin(yaw);const add=(a,b)=>{for(const [u,v] of [a,b])points.push(x+u*c+v*s,.018,z-u*s+v*c);};add([-3,-3.85],[-3,4.8]);add([3,-3.85],[3,4.8]);add([-3,-3.85],[3,-3.85]);}
 return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3));
}

export const poseFor=id=>Array.from(String(id)).reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0)%5;
export function availableMeetPlayers(players,self){return players.filter(p=>!p.busy&&(p.meet||p.id===self)).sort((a,b)=>String(a.id).localeCompare(String(b.id)));}
function disposeObject(root){root.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}}});}
export class CarMeet{
 constructor({loadCar,disposeCar,getGarageScene,challenge,onChange}){Object.assign(this,{loadCar,disposeCar,getGarageScene,challenge,onChange,players:[],entries:new Map(),page:0,selected:null,active:false,serial:0,busy:false});
 $('meet-open').onclick=()=>this.open();$('meet-close').onclick=()=>{this.returnAfterRace=false;this.close();};
 $('meet-prev').onclick=()=>this.changePage(-1);$('meet-next').onclick=()=>this.changePage(1);$('meet-overview').onclick=()=>{this.selected=null;this.targetCamera();this.controls();};
 $('meet-quarter').onclick=()=>this.sendChallenge(402.336);$('meet-long').onclick=()=>this.sendChallenge(800);
 $('meet-racer-picker').onchange=()=>{const id=$('meet-racer-picker').value;if(id)this.focus(id);else{this.selected=null;this.targetCamera();this.controls();}};
 $('meet-chat-toggle').onclick=()=>this.toggleChat();$('meet-fullscreen').onclick=()=>$('fullscreen-garage').click();
 $('meet-garage').onclick=()=>{this.returnAfterRace=false;this.close();$('friend-close').click();};

 this.observer=new MutationObserver(()=>{if($('friend-panel').hidden&&this.active){this.returnAfterRace=false;this.close();}});
 this.observer.observe($('friend-panel'),{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.active)this.close();});
 }
 open(){if(this.active||this.busy)return;this.active=true;this.returnAfterRace=true;this.page=0;this.selected=null;this.azimuth=.42;this.elevation=.64;this.drag=null;this.toggleChat(false);$('meet-view').hidden=false;document.body.classList.add('car-meet-open');
 try{this.renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(1.25,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;$('meet-stage').append(this.renderer.domElement);
 this.scene=new T.Scene();this.scene.background=new T.Color('#111927');this.scene.fog=new T.Fog('#111927',180,300);this.camera=new T.PerspectiveCamera(42,1,.1,320);this.camera.position.set(0,10,18);this.look=new T.Vector3();this.goal=new T.Vector3(0,10,18);this.goalLook=new T.Vector3(0,.7,0);
 this.scene.add(new T.HemisphereLight('#d9e8ff','#514033',2.1));const light=new T.DirectionalLight('#fff1d1',3);light.position.set(-4,10,6);this.scene.add(light);
 const floor=new T.Mesh(new T.PlaneGeometry(70,70),new T.MeshStandardMaterial({color:'#303744',roughness:.93}));floor.rotation.x=-Math.PI/2;this.scene.add(floor);
 const grid=new T.GridHelper(70,35,'#526477','#394453');grid.position.y=.01;this.scene.add(grid);addMeetMurals(this.scene,this.getGarageScene?.());
 this.markCount=0;this.marks=new T.LineSegments(parkingMarks(1),new T.LineBasicMaterial({color:'#cba66d',transparent:true,opacity:.55}));this.scene.add(this.marks);
 this.bindOrbit(this.renderer.domElement);this.targetCamera();this.refresh();this.frame();
 }catch(e){$('meet-status').textContent='3D unavailable on this device. Use the online racer list.';this.returnAfterRace=false;this.close();this.onChange();return;}this.onChange();}
 close(){if(!this.active)return;this.active=false;this.serial++;this.loadQueue=[];cancelAnimationFrame(this.raf);for(const entry of this.entries.values())this.remove(entry);this.entries.clear();if(this.marks){this.marks.geometry.dispose();this.marks.material.dispose();this.marks.removeFromParent();this.marks=null;}if(this.scene)disposeObject(this.scene);this.renderer?.dispose();this.renderer?.forceContextLoss();this.renderer?.domElement.remove();this.w=this.h=0;this.scene=this.renderer=null;$('meet-view').hidden=true;document.body.classList.remove('car-meet-open');this.drag=null;this.toggleChat(false);$('community-chat').dispatchEvent(new document.defaultView.CustomEvent('community-panel-toggle',{detail:true}));this.onChange();}
 toggleChat(open){const panel=$('community-chat'),button=$('meet-chat-toggle');if(!panel||!button)return;const value=open??panel.classList.contains('meet-chat-collapsed');panel.classList.toggle('meet-chat-collapsed',!value);button.setAttribute('aria-expanded',String(value));$('meet-chat-label').textContent=value?'CLOSE CHAT':'CHAT';button.setAttribute('aria-label',value?'Close community chat':'Open community chat');panel.dispatchEvent(new document.defaultView.CustomEvent('community-panel-toggle',{detail:value}));}
 bindOrbit(canvas){canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button>0)return;this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};canvas.setPointerCapture?.(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{const d=this.drag;if(!d||d.id!==e.pointerId)return;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;if(!d.moved){d.moved=true;this.selected=null;this.controls();}this.azimuth-=(e.clientX-d.lastX)*.007;this.elevation=Math.max(.38,Math.min(1.32,this.elevation+(e.clientY-d.lastY)*.004));d.lastX=e.clientX;d.lastY=e.clientY;this.targetCamera();});
 canvas.addEventListener('pointerup',e=>{const d=this.drag;if(d?.id!==e.pointerId)return;this.drag=null;if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(!d.moved)this.pick(e);});canvas.addEventListener('pointercancel',()=>{this.drag=null;});canvas.addEventListener('lostpointercapture',()=>{this.drag=null;});}
 setBusy(busy){this.busy=busy;if(busy&&this.active)this.close();this.controls();}
 setPlayers(players,self,busy){this.players=players;this.self=self;this.busy=busy;if(busy&&this.active){this.close();return;}if(this.active)this.refresh();}
 roster(){return availableMeetPlayers(this.players,this.self);}
 changePage(n){this.page=Math.max(0,Math.min(Math.max(0,Math.ceil(this.roster().length/MEET_PAGE_SIZE)-1),this.page+n));this.selected=null;this.targetCamera();this.refresh();}
 focus(id){const index=this.roster().findIndex(p=>p.id===id);if(index<0)return;if(!this.active)this.open();if(!this.active)return;this.page=Math.floor(index/MEET_PAGE_SIZE);this.selected=id;this.refresh();this.targetCamera();this.controls();}
 sendChallenge(distance){const p=this.roster().find(p=>p.id===this.selected);if(!p||p.id===this.self||this.busy)return;this.challenge(p.id,distance);}
 controls(){const p=this.roster().find(p=>p.id===this.selected);$('meet-selected').textContent=p?p.name+' · '+vehicleProfile(p.car).name:'Select a car or racer below.';for(const id of ['meet-quarter','meet-long'])$(id).disabled=!p||p.id===this.self||this.busy;const picker=$('meet-racer-picker'),roster=this.roster(),signature=JSON.stringify(roster.map(q=>[q.id,q.name,q.car]));if(signature!==this.pickerSignature){this.pickerSignature=signature;picker.replaceChildren(new Option('All racers · overview',''),...roster.map(q=>new Option(q.name+' · '+vehicleProfile(q.car).name,q.id)));}picker.value=this.selected||'';$('meet-prev').disabled=this.page===0;$('meet-next').disabled=(this.page+1)*MEET_PAGE_SIZE>=this.roster().length;}
 remove(entry){if(entry.car)this.disposeCar(entry.car);if(entry.driver)disposeObject(entry.driver);entry.group.removeFromParent();}
 async refresh(){if(!this.active||!this.scene)return;const roster=this.roster();this.page=Math.min(this.page,Math.max(0,Math.ceil(roster.length/MEET_PAGE_SIZE)-1));const visible=roster.slice(this.page*MEET_PAGE_SIZE,(this.page+1)*MEET_PAGE_SIZE);if(!roster.some(p=>p.id===this.selected))this.selected=null;
 if(this.marks&&this.markCount!==visible.length){this.marks.geometry.dispose();this.marks.geometry=parkingMarks(visible.length);this.markCount=visible.length;}
 const wanted=new Set(visible.map(p=>p.id));for(const [id,e] of this.entries)if(!wanted.has(id)||e.key!==JSON.stringify(visible.find(p=>p.id===id)?.display||{})){this.remove(e);this.entries.delete(id);}
 for(const [i,p] of visible.entries()){const slot=meetSlot(i,visible.length);let e=this.entries.get(p.id);if(e){e.group.position.set(slot.x,0,slot.z);e.group.rotation.y=slot.yaw;e.count=visible.length;this.positionEntry(e);continue;}const group=new T.Group();group.position.set(slot.x,0,slot.z);group.rotation.y=slot.yaw;group.userData.racerId=p.id;this.scene.add(group);e={group,key:JSON.stringify(p.display||{}),car:null,driver:null,count:visible.length};this.entries.set(p.id,e);this.queueEntry(p,e);}
 $('meet-status').textContent=roster.length+(roster.length===1?' racer':' racers')+' at the meet · page '+(this.page+1)+' of '+Math.max(1,Math.ceil(roster.length/MEET_PAGE_SIZE));this.targetCamera();this.controls();}
 queueEntry(p,e){this.loadQueue??=[];this.loadQueue.push({p,e});this.pumpEntries();}
 pumpEntries(){while(this.active&&(this.loadingEntries||0)<2&&this.loadQueue?.length){const {p,e}=this.loadQueue.shift();if(this.entries.get(p.id)!==e)continue;this.loadingEntries=(this.loadingEntries||0)+1;this.loadEntry(p,e).finally(()=>{this.loadingEntries--;this.pumpEntries();});}}
 positionEntry(e){if(!e.car||!e.bounds)return;const offset=meetCarOffset(e.bounds.min.z,e.count);e.car.position.z=e.baseZ+offset;if(e.driver){const d=meetDriverSpot(e.bounds,e.worker,offset);e.driver.position.set(e.driverBase.x+d.x,e.driverBase.y,e.driverBase.z+d.z);e.driver.rotation.y=d.yaw;}}
 async loadEntry(p,e){const valid=()=>this.active&&this.entries.get(p.id)===e;try{const car=await this.loadCar({...p.display,car:p.car});if(!valid()){this.disposeCar(car);return;}e.car=car;const hood=car.getObjectByName('Bonnet')||car.getObjectByName('Hood')||car.getObjectByName('hood');if(hood)hood.rotation.x-=.9;const b=new T.Box3().setFromObject(car),pose=poseFor(p.id);e.bounds=b;e.baseZ=car.position.z;e.worker=pose>=3;e.group.add(car);this.positionEntry(e);const driver=await standingMeetRacer(pose).catch(()=>null);if(!valid()){if(driver)disposeObject(driver);return;}if(driver){e.driver=driver;e.driverBase=driver.position.clone();e.group.add(driver);this.positionEntry(e);}else $('meet-status').textContent+=' · Driver asset unavailable on this device';if(!hood)$('meet-status').textContent+=' · '+vehicleProfile(p.car).name+' has no separate bonnet mesh';}
 catch(err){if(valid())$('meet-status').textContent+=' · Could not load '+p.name+"'s car";}}
 targetCamera(){if(!this.camera)return;const e=this.entries.get(this.selected);if(e){const aspect=Math.max(.35,this.camera.aspect||1),distance=Math.max(5.8,4.4/aspect),offset=new T.Vector3(distance*.6,3.1,distance*.8).applyAxisAngle(new T.Vector3(0,1,0),e.group.rotation.y);this.goal.copy(e.group.position).add(offset);this.goalLook.copy(e.group.position).add(new T.Vector3(0,.85,0));}else{const n=Math.max(1,Math.min(MEET_PAGE_SIZE,this.roster().length-this.page*MEET_PAGE_SIZE)),v=meetOverview(n,this.camera.aspect||1,this.azimuth,this.elevation);this.goal.set(v.x,v.y,v.z);this.goalLook.set(v.lookX,.65,v.lookZ);}}
 pick(event){if(!this.renderer||!this.camera)return;const rect=this.renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),this.camera);const hits=ray.intersectObjects([...this.entries.values()].map(e=>e.group),true);for(const hit of hits){let o=hit.object;while(o&&!o.userData.racerId)o=o.parent;if(o){this.focus(o.userData.racerId);return;}}}
 frame(){if(!this.active||!this.renderer)return;this.raf=requestAnimationFrame(()=>this.frame());const now=performance.now();if(now-(this.lastFrame||0)<33)return;this.lastFrame=now;const stage=$('meet-stage'),w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;if(this.w!==w||this.h!==h){this.w=w;this.h=h;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.targetCamera();}this.camera.position.lerp(this.goal,.16);this.look.lerp(this.goalLook,.16);this.camera.lookAt(this.look);this.renderer.render(this.scene,this.camera);}
}
