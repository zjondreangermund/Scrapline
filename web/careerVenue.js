import {VenuePaddock} from './venuePaddock.js';
import {PreviewScene} from './venueScene.js';
import {VenueCrowd} from './venueCrowd.js';
export function enterCareerVenue(race,id){
 if(race.careerOriginal)return;
 const keys=['track','atmosphere','starter','finishGate','treeBulbs'];race.careerOriginal=Object.fromEntries(keys.map(k=>[k,race[k]]));
 const preview=race.careerScene||=new PreviewScene(race.scene);preview.setVenue(id);preview.track.visible=true;race.track.visible=false;
 for(const key of keys)race[key]=preview[key];
 for(const obj of [race.player,race.aiCar,race.skidMarks?.mesh])if(obj)race.track.add(obj);
 if(race.skidMarks?.mesh)race.skidMarks.mesh.position.y=.02;race.finishGate.position.z=4-race.raceDistance;race.careerCrowd||=new VenueCrowd(preview.track);race.careerCrowd.show(preview.venueScenery?.userData.crowdSlots||[],{dense:!!preview.venueScenery?.userData.denseCrowd}).catch(()=>{});
 race.careerPaddock||=new VenuePaddock(preview.track);race.careerPaddock.show(preview.venueScenery?.userData.paddockSlots||[]).catch(()=>{});race.camera.near=.35;race.camera.far=1400;race.camera.updateProjectionMatrix();race.atmosphere.last=-1;race.atmosphere.update(Date.now(),4);
}
export function leaveCareerVenue(race){
 if(!race.careerOriginal)return;const original=race.careerOriginal;race.track.visible=false;
 for(const obj of [race.player,race.aiCar,race.skidMarks?.mesh])if(obj)original.track.add(obj);
 if(race.skidMarks?.mesh)race.skidMarks.mesh.position.y=0;race.careerCrowd?.show([]);race.careerPaddock?.hide();Object.assign(race,original);race.careerOriginal=null;
}
