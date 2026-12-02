import {isRacerResource} from './racerResources.js';
// The opponent's tiny internal controls are hidden behind its exterior in chase
// view. Keep paint, glazing, seats/silhouettes, lights, brakes and all wheel parts.
const internalDetail=/stitch|gauges|needle|symbols|carpet|speakers|gps_screen|dash_clock|kovrolin|potolok|shifter|roof_alc|seatbelt|stritch33|sped33/i;
export function trimOpponentInterior(car){
  let hidden=0;
  car.traverse(o=>{
    if(!o.isMesh||isRacerResource(o))return;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    if(mats.length&&mats.every(m=>internalDetail.test(m?.name||''))){o.visible=false;hidden++;}
  });return hidden;
}
