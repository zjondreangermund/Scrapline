import {catalogVehicle} from './vehicleCatalog.js';
export const WORLD_GARAGE_KEY='crank-world-garage-v1';
const worldPath=/^\/track-test\/[-_A-Za-z0-9]{32}\/world\.html$/;
export function validWorldTransfer(value,now=Date.now()){
 if(!value||!worldPath.test(value.path)||!catalogVehicle(value.car)||!Number.isFinite(value.at)||now-value.at<0||now-value.at>12*60*60*1000||!['x','z','heading'].every(k=>Number.isFinite(value[k])))return null;
 return {...value,x:Math.max(31,Math.min(45,value.x)),z:Math.max(6,Math.min(24,value.z)),online:value.online===true};
}
export function readWorldTransfer(storage=globalThis.sessionStorage){try{return validWorldTransfer(JSON.parse(storage.getItem(WORLD_GARAGE_KEY)||'null'));}catch{return null;}}
export function saveWorldTransfer(value,storage=globalThis.sessionStorage){const state=validWorldTransfer({...value,at:Date.now()});if(!state)throw Error('Could not keep your world parking place.');storage.setItem(WORLD_GARAGE_KEY,JSON.stringify(state));return state;}
export function customsGarageURL(car){if(!catalogVehicle(car))throw Error('Choose a supported car.');return '/?screen=customize&from=world&car='+encodeURIComponent(car);}
export function returnToWorldURL(state,car=state?.car){if(!validWorldTransfer(state)||!catalogVehicle(car))throw Error('The world return link has expired.');return state.path+'?car='+encodeURIComponent(car)+'&worldReturn=1';}
