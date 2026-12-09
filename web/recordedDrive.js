import {GEAR_TOP_KMH} from './racePhysics.js';
// Gear tops are the game's transmission calibration, not measured OEM ratios.
export function previewGears(profile){return profile.drivetrain?.gears||GEAR_TOP_KMH;}
export function previewShift(profile,rpm,gear){
 const gears=previewGears(profile),next=Math.min(gear+1,gears.length-1);
 if(next===gear)return null;
 return {gear:next,rpm:850+Math.max(0,rpm-850)*gears[gear]/gears[next],seconds:profile.factoryGearbox==='dsg'?.065:.14};
}
export function advancePreviewRpm(profile,rpm,target,gear,dt){
 const gears=previewGears(profile),range=(profile.drivetrain?.limiter||profile.tach.redline)-850;
 // Engine speed climbs more slowly under the taller gear's road load. No
 // restarted rev recording, gear-specific pitch offset or extra engine voice.
 const rise=range/1.65*Math.pow(gears[1]/gears[gear],.85),fall=range/1.1;
 const delta=target-rpm;return rpm+Math.sign(delta)*Math.min(Math.abs(delta),(delta>0?rise:fall)*dt);
}
