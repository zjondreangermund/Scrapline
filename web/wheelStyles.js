// Cosmetic only; stable identifiers are shared with the multiplayer server.
export const WHEEL_STYLES=Object.freeze([
 {id:'original',name:'Original alloys'},
 {id:'classic-mesh',name:'Classic mesh'},
 {id:'deep-dish',name:'Deep dish 5-spoke'},
 {id:'motorsport',name:'Motorsport 6-spoke'},
 {id:'split-spoke',name:'Split 10-spoke'},
 {id:'turbofan',name:'Retro turbofan'},
 {id:'steelie',name:'Steelies'}
]);
export function wheelStyle(value){return WHEEL_STYLES.some(s=>s.id===value)?value:'original';}
