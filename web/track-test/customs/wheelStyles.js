import {BMW_WHEEL_PREVIEWS,wheelPreviewFor} from './bmwFactoryWheelPreviews.js';
// Cosmetic only; stable identifiers are shared with the multiplayer server.
export const WHEEL_STYLES=Object.freeze([
 ...Object.entries(BMW_WHEEL_PREVIEWS).map(([id,entry])=>({id,name:entry.label})),
 {id:'e92-260m-preview',name:'E92 Style 260M · factory fit preview'},
 {id:'e36-stock',name:'Factory E36 15-inch round-spoke alloy'},
 {id:'e36-m3-preview',name:'M3-style 17-inch five-spoke'},
 {id:'original',name:'Original imported alloys'},
 {id:'stock-steel',name:'Factory-style steel wheels'},
 {id:'classic-mesh',name:'Classic mesh'},
 {id:'deep-dish',name:'Deep dish 5-spoke'},
 {id:'motorsport',name:'Motorsport 6-spoke'},
 {id:'split-spoke',name:'Split 10-spoke'},
 {id:'turbofan',name:'Retro turbofan'},
 {id:'steelie',name:'Steelies'},
 {id:'basketweave',name:'Basketweave 16-spoke'},
 {id:'dish-four',name:'Classic 4-spoke dish'},
 {id:'rally-eight',name:'Rally 8-spoke'},
 {id:'directional',name:'Directional 7-spoke'},
 {id:'twin-five',name:'Concave twin five-spoke'},
 {id:'light-six',name:'Lightweight six-spoke'},
 {id:'racing-twelve',name:'Racing twelve-spoke'},
 {id:'mesh-lock',name:'Centre-lock cross mesh'},
 {id:'concave-five',name:'Deep concave five-spoke'},
 {id:'split-six',name:'Split six-pair forged'},
 {id:'retro-three',name:'Retro three-spoke'},
 {id:'rally-disc',name:'Vented rally disc'}
]);
export function wheelStyle(value){return WHEEL_STYLES.some(s=>s.id===value)?value:'original';}

export function wheelOptionsFor(car){return WHEEL_STYLES.filter(s=>BMW_WHEEL_PREVIEWS[s.id]?wheelPreviewFor(s.id,car):s.id.startsWith('e36-')?car==='bmw-e36':s.id==='e92-260m-preview'?car==='bmw-m3-e92':true);}
