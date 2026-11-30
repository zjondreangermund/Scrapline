// The HUD, physical robot and starter use this single server-countdown sequence.
export function launchLampState(countdown,phase){
 if(phase==='countdown')return countdown>2?'yellow1':countdown>1?'yellow2':'ready';
 return phase==='running'?'green':'off';
}
export function launchBulbs(state){return [state==='yellow1'||state==='ready',state==='yellow2'||state==='ready',state==='green'];}
