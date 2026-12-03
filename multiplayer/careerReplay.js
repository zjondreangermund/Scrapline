// Server-side, bounded replay of actual control changes. No client time, power or result is accepted.
import {newVehicle,advanceVehicle,advanceFreeRev,beginLaunch,launchQuality,shift,tuneVehicle} from '../web/racePhysics.js';
import {vehicleProfile,canAutoShift} from '../web/vehicles.js';
import {enginePower,engineSetup} from '../web/engineUpgrades.js';
import {serviceCondition} from '../web/workshopService.js';
import {rivalBuild,rivalDriving,rivalById} from '../web/aiRivals.js';
export const CAREER_HZ=120,COUNTDOWN_TICKS=384;
export function validateControls(raw,maxTicks){if(!Array.isArray(raw)||raw.length>2048)throw Error('Invalid race control log.');let last=-1;return raw.map(c=>{if(!Array.isArray(c)||c.length!==3||!Number.isInteger(c[0])||c[0]<=last||c[0]<0||c[0]>=maxTicks||!Number.isInteger(c[1])||c[1]<0||c[1]>1000||![0,1].includes(c[2]))throw Error('Invalid race control frame.');if(c[2]&&c[0]<COUNTDOWN_TICKS)throw Error('Cannot launch before green.');last=c[0];return c;});}
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
export function replayCareerRace(active,raw){const distance=active.distance,maxTicks=COUNTDOWN_TICKS+(distance===800?90:60)*CAREER_HZ,controls=validateControls(raw,maxTicks),dt=1/CAREER_HZ;
 const mods=engineSetup(active.build.mods,active.car),profile=vehicleProfile(active.car,mods,active.build.gearbox),v=newVehicle(enginePower(profile,mods),profile.drivetrain,active.build.tuning,distance);Object.assign(v,serviceCondition(active.build.service,mods,active.car));v.gripSeed=active.seed;
 const rival=rivalById(active.rival);if(!rival)throw Error('Unknown career opponent.');const b=rivalBuild(rival),a=newVehicle(b.power,b.profile.drivetrain,b.tuning,distance),drive=rivalDriving(rival,b.profile,rng(active.seed));a.gripSeed=active.seed+701;
 let at=0,throttle=0,ticks=0;
 for(let i=0;i<maxTicks;i++){ticks=i+1;let pressed=false;if(controls[at]?.[0]===i){const c=controls[at++];throttle=c[1]/1000;pressed=c[2]===1;}
  if(i<COUNTDOWN_TICKS){advanceFreeRev(v,dt,throttle);advanceFreeRev(a,dt,drive.stageThrottle);continue;}
  const elapsed=(i-COUNTDOWN_TICKS)/CAREER_HZ;
  if(!v.stats.finished&&!v.engineBlown){if(pressed){if(!v.started)beginLaunch(v,launchQuality(v.rpm,elapsed,profile),profile.traction,elapsed);else if(!canAutoShift(profile,active.build.gearbox))shift(v,true,profile.shift.min,profile.shift.max,profile.traction);}advanceVehicle(v,dt,throttle,canAutoShift(profile,active.build.gearbox));}
  if(!a.stats.finished&&!a.engineBlown){if(!a.started&&elapsed>=drive.delay)beginLaunch(a,launchQuality(a.rpm,elapsed,b.profile),b.profile.traction,elapsed);if(a.started){if(a.rpm>=drive.shiftRpm)shift(a,true,b.profile.shift.min,b.profile.shift.max,b.profile.traction);advanceVehicle(a,dt,1,false);}else advanceFreeRev(a,dt,drive.stageThrottle);}
  if((v.stats.finished||v.engineBlown||!v.started&&elapsed>12)&&(a.stats.finished||a.engineBlown))break;
 }
 const own=v.stats.finished&&Number.isFinite(v.stats.raceET)?v.stats.raceET:null,opponent=a.stats.finished&&Number.isFinite(a.stats.raceET)?a.stats.raceET:null;
 return {won:own!==null&&(opponent===null||own<opponent),own,opponent,elapsed:ticks/CAREER_HZ,vehicle:v,opponentName:rival.name};
}
