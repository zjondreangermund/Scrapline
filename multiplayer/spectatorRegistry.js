import {randomUUID} from 'node:crypto';
// This service runs one authoritative game process. Watch IDs are separate from
// private race codes/invite tokens; hidden rooms never enter this registry.
const races=new Map();
export const MAX_SPECTATORS=16;
export function registerRace(friend){
 if(!friend.allowSpectators)return null;
 const id=randomUUID();races.set(id,{id,friend,viewers:new Set(),owner:null,listener:null});return id;
}
export function watchedRace(id){return typeof id==='string'?races.get(id):undefined;}
export function liveRaces(){return [...races.values()].filter(r=>r.friend.sim.players.length===2&&r.friend.sim.phase!=='complete').map(r=>({id:r.id,phase:r.friend.sim.phase,distance:r.friend.sim.distance,viewers:r.viewers.size,players:r.friend.sim.players.map(p=>({name:p.config.name,car:p.config.car}))}));}
export function spectatorSnapshot(row){const s=row.friend.sim.snapshot();delete s.code;return {...s,spectating:true,watchId:row.id,viewers:row.viewers.size};}
export function claimSpectatorRoom(row,owner,listener){if(row.owner&&row.owner!==owner)return false;row.owner=owner;row.listener=listener;return true;}
export function releaseSpectatorRoom(row,owner){if(row.owner===owner){row.owner=null;row.listener=null;row.viewers.clear();}}
export function publishSpectators(friend){const row=watchedRace(friend.watchId);if(row?.listener&&row.viewers.size){row.listener(spectatorSnapshot(row));return true;}return false;}
export function unregisterRace(id){const row=races.get(id);if(!row)return;races.delete(id);row.listener?.(null);}
