import {addServiceCredits} from './workshopService.js';
// Service-credit progression. Both competitors must complete the measured race.
export const MULTIPLAYER_PRIZES=Object.freeze({quarterMile:100,longRace:150});
export function multiplayerWinCredits(distance){return distance===800?MULTIPLAYER_PRIZES.longRace:MULTIPLAYER_PRIZES.quarterMile;}
export function createMultiplayerPrize(snapshot,roomInstance){
 if(snapshot.phase!=='complete'||snapshot.reason!=='Server-verified finish'||!Number.isInteger(snapshot.race)||snapshot.race<1||!snapshot.winner||snapshot.players?.length!==2)return null;
 if(!snapshot.players.every(p=>!p.dnf&&Number.isFinite(p.finish)&&p.finish>0))return null;
 const winner=snapshot.players.find(p=>p.id===snapshot.winner);if(!winner)return null;
 return {id:roomInstance+':'+snapshot.race,race:snapshot.race,playerId:winner.id,car:winner.config.car,distance:snapshot.distance,credits:multiplayerWinCredits(snapshot.distance)};
}
// These credits use the existing device-local, per-car service wallet.
export function applyMultiplayerPrize(service,prize,carId){
 if(!prize||prize.car!==carId||typeof prize.id!=='string'||!/^[-a-f0-9]{36}:\d+$/.test(prize.id)||prize.credits!==multiplayerWinCredits(prize.distance))return false;
 if(service.multiplayerReceipts.includes(prize.id))return false;
 addServiceCredits(service,prize.credits);
 service.multiplayerReceipts=[...service.multiplayerReceipts,prize.id].slice(-1000);return true;
}
