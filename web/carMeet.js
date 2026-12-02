
import * as T from 'three';
import {addMeetMurals} from './garageMurals.js';
import {standingMeetRacer} from './workshopAssets.js';
import {vehicleProfile} from './vehicles.js';
const $=id=>document.getElementById(id);
export const MEET_PAGE_SIZE=4;
export const poseFor=id=>Array.from(String(id)).reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0)%5;
export function availableMeetPlayers(players,self){return players.filter(p=>!p.busy&&(p.meet||p.id===self)).sort((a,b)=>String(a.id).localeCompare(String(b.id)));}
function disposeObject(root){root.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}}});}
export class CarMeet{
 constructor({loadCar,disposeCar,getGarageScene,challenge,onChange}){Object.assign(this,{loadCar,disposeCar,getGarageScene,challenge,onChange,players:[],entries:new Map(),page:0,selected:null,active:false,serial:0,busy:false});
 $('meet-open').onclick=()=>this.open();$('meet-close').onclick=()=>{this.returnAfterRace=false;this.close();};
 $('meet-prev').onclick=()=>this.changePage(-1);$('meet-next').onclick=()=>this.changePage(1);$('meet-overview').onclick=()=>{this.selected=null;this.targetCamera();this.controls();};
 $('meet-quarter').onclick=()=>this.sendChallenge(402.336);$('meet-long').onclick=()=>this.sendChallenge(800);
 this.observer=new MutationObserver(()=>{if($('friend-panel').hidden&&this.active){this.returnAfterRace=false;this.close();}});
 this.observer.observe($('friend-panel'),{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.active)this.close();});
 }
 open(){if(this.active||this.busy)return;this.active=true;this.returnAfterRace=true;this.page=0;this.selected=null;$('meet-view').hidden=false;
 try{this.renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});this.renderer.setPixelRatio(Math.min(1.25,devicePixelRatio||1));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;$('meet-stage').append(this.renderer.domElement);
 this.scene=new T.Scene();this.scene.background=new T.Color('#111927');this.scene.fog=new T.Fog('#111927',25,65);this.camera=new T.PerspectiveCamera(42,1,.1,90);this.camera.position.set(0,10,18);this.look=new T.Vector3();this.goal=new T.Vector3(0,10,18);this.goalLook=new T.Vector3(0,.7,0);
 this.scene.add(new T.HemisphereLight('#d9e8ff','#514033',2.1));const light=new T.DirectionalLight('#fff1d1',3);light.position.set(-4,10,6);this.scene.add(light);
 const floor=new T.Mesh(new T.PlaneGeometry(70,70),new T.MeshStandardMaterial({color:'#303744',roughness:.93}));floor.rotation.x=-Math.PI/2;this.scene.add(floor);
 const grid=new T.GridHelper(70,35,'#526477','#394453');grid.position.y=.01;this.scene.add(grid);addMeetMurals(this.scene,this.getGarageScene?.());
 this.renderer.domElement.addEventListener('pointerup',e=>this.pick(e));this.targetCamera();this.refresh();this.frame();
 }catch(e){$('meet-status').textContent='3D unavailable on this device. Use the online racer list.';this.returnAfterRace=false;this.close();this.onChange();return;}this.onChange();}
 close(){if(!this.active)return;this.active=false;this.serial++;cancelAnimationFrame(this.raf);for(const entry of this.entries.values())this.remove(entry);this.entries.clear();if(this.scene)disposeObject(this.scene);this.renderer?.dispose();this.renderer?.forceContextLoss();this.renderer?.domElement.remove();this.w=this.h=0;this.scene=this.renderer=null;$('meet-view').hidden=true;this.onChange();}
 setBusy(busy){this.busy=busy;if(busy&&this.active)this.close();this.controls();}
 setPlayers(players,self,busy){this.players=players;this.self=self;this.busy=busy;if(busy&&this.active){this.close();return;}if(this.active)this.refresh();}
 roster(){return availableMeetPlayers(this.players,this.self);}
 changePage(n){this.page=Math.max(0,Math.min(Math.max(0,Math.ceil(this.roster().length/MEET_PAGE_SIZE)-1),this.page+n));this.selected=null;this.targetCamera();this.refresh();}
 focus(id){const index=this.roster().findIndex(p=>p.id===id);if(index<0)return;if(!this.active)this.open();this.page=Math.floor(index/MEET_PAGE_SIZE);this.selected=id;this.refresh();this.targetCamera();this.controls();}
 sendChallenge(distance){const p=this.roster().find(p=>p.id===this.selected);if(!p||p.id===this.self||this.busy)return;this.challenge(p.id,distance);}
 controls(){const p=this.roster().find(p=>p.id===this.selected);$('meet-selected').textContent=p?p.name+' · '+vehicleProfile(p.car).name:'Select a car or racer below.';for(const id of ['meet-quarter','meet-long'])$(id).disabled=!p||p.id===this.self||this.busy;$('meet-prev').disabled=this.page===0;$('meet-next').disabled=(this.page+1)*MEET_PAGE_SIZE>=this.roster().length;}
 remove(entry){if(entry.car)this.disposeCar(entry.car);if(entry.driver)disposeObject(entry.driver);entry.group.removeFromParent();}
 async refresh(){if(!this.active||!this.scene)return;const roster=this.roster();this.page=Math.min(this.page,Math.max(0,Math.ceil(roster.length/MEET_PAGE_SIZE)-1));const visible=roster.slice(this.page*MEET_PAGE_SIZE,(this.page+1)*MEET_PAGE_SIZE);if(!roster.some(p=>p.id===this.selected))this.selected=null;
 const wanted=new Set(visible.map(p=>p.id));for(const [id,e] of this.entries)if(!wanted.has(id)||e.key!==JSON.stringify(visible.find(p=>p.id===id)?.display||{})){this.remove(e);this.entries.delete(id);}
 for(const [i,p] of visible.entries()){let e=this.entries.get(p.id);if(e){e.group.position.x=(i-(visible.length-1)/2)*5.8;continue;}const group=new T.Group();group.position.x=(i-(visible.length-1)/2)*5.8;group.userData.racerId=p.id;this.scene.add(group);e={group,key:JSON.stringify(p.display||{}),car:null,driver:null};this.entries.set(p.id,e);this.loadEntry(p,e);}
 $('meet-status').textContent=roster.length+' racers at the meet · page '+(this.page+1)+' of '+Math.max(1,Math.ceil(roster.length/MEET_PAGE_SIZE));this.targetCamera();this.controls();}
 async loadEntry(p,e){const valid=()=>this.active&&this.entries.get(p.id)===e;try{const car=await this.loadCar({...p.display,car:p.car});if(!valid()){this.disposeCar(car);return;}e.car=car;e.group.add(car);const hood=car.getObjectByName('Bonnet')||car.getObjectByName('Hood')||car.getObjectByName('hood');if(hood)hood.rotation.x-=.9;const b=new T.Box3().setFromObject(car),pose=poseFor(p.id);const driver=await standingMeetRacer(pose).catch(()=>null);if(!valid()){if(driver)disposeObject(driver);return;}if(driver){e.driver=driver;const worker=pose>=3;driver.position.x+=worker?0:b.max.x+.48;driver.position.z+=worker?b.max.z+.42:(b.min.z+b.max.z)/2;driver.rotation.y=worker?Math.PI:Math.PI/2;e.group.add(driver);}else $('meet-status').textContent+=' · Driver asset unavailable on this device';if(!hood)$('meet-status').textContent+=' · '+vehicleProfile(p.car).name+' has no separate bonnet mesh';}
 catch(err){if(valid())$('meet-status').textContent+=' · Could not load '+p.name+"'s car";}}
 targetCamera(){if(!this.camera)return;const e=this.entries.get(this.selected);if(e){const x=e.group.position.x;this.goal.set(x+3.6,2.9,5.4);this.goalLook.set(x,.85,0);}else{this.goal.set(0,Math.max(7,Math.min(12,this.roster().length*2.8)),Math.max(10,Math.min(22,this.roster().length*5)));this.goalLook.set(0,.6,0);}}
 pick(event){if(!this.renderer||!this.camera)return;const rect=this.renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),this.camera);const hits=ray.intersectObjects([...this.entries.values()].map(e=>e.group),true);for(const hit of hits){let o=hit.object;while(o&&!o.userData.racerId)o=o.parent;if(o){this.focus(o.userData.racerId);return;}}}
 frame(){if(!this.active||!this.renderer)return;this.raf=requestAnimationFrame(()=>this.frame());const now=performance.now();if(now-(this.lastFrame||0)<33)return;this.lastFrame=now;const stage=$('meet-stage'),w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;if(this.w!==w||this.h!==h){this.w=w;this.h=h;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}this.camera.position.lerp(this.goal,.16);this.look.lerp(this.goalLook,.16);this.camera.lookAt(this.look);this.renderer.render(this.scene,this.camera);}
}
