// Keep existing storage namespaces and use new keys only for new settings.
export function readPreference(key,fallback=null){try{return JSON.parse(globalThis.localStorage.getItem(key))??fallback;}catch{return fallback;}}
export function writePreference(key,value){try{globalThis.localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
const clamp=(v,min,max,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;
export function raceView(raw={}){return {mode:['drone','chase','hood'].includes(raw?.mode)?raw.mode:'drone',distance:clamp(raw?.distance,4,12,6),height:clamp(raw?.height,1.2,4.5,1.7),yaw:clamp(raw?.yaw,-Math.PI,Math.PI,.14),pitch:clamp(raw?.pitch,-1.2,2.3,0),locked:raw?.locked===true,muted:raw?.muted===true,light:['auto','day','night'].includes(raw?.light)?raw.light:'auto',distanceChoice:raw?.distanceChoice===800?800:402.336};}
export function meetView(raw={}){const a=typeof raw?.azimuth==='number'&&Number.isFinite(raw.azimuth)?raw.azimuth:0;return {azimuth:Math.atan2(Math.sin(a),Math.cos(a)),elevation:clamp(raw?.elevation,.18,.96,.52)};}
export function garageView(raw){const valid=v=>Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=20);if(!valid(raw?.position)||!valid(raw?.target))return null;const d=Math.hypot(...raw.position.map((n,i)=>n-raw.target[i]));if(d<2||d>15||raw.position[1]<0)return null;return {position:[...raw.position],target:[...raw.target],view:['front','rear','side','top'].includes(raw.view)?raw.view:''};}
export const GARAGE_VIEW_KEY='crank-garage-view-v1',RACE_VIEW_KEY='crank-race-view-v1',MEET_VIEW_KEY='crank-meet-view-v1';
export function restoreGarageView(camera,controls){const view=garageView(readPreference(GARAGE_VIEW_KEY));if(!view)return false;camera.position.fromArray(view.position);controls.target.fromArray(view.target);controls.update();return true;}

export const stableCameraVector=v=>v.toArray().map(n=>Math.round(n*1000)/1000);
export const cameraPoseKey=(camera,controls)=>JSON.stringify([stableCameraVector(camera.position),stableCameraVector(controls.target)]);
