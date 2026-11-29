// One timing source for the overlay robot and track lamps.
export function launchLampState(countdown,phase){
  if(phase==='countdown')return countdown>1.2?'red':'amber';
  return phase==='running'?'green':'off';
}
