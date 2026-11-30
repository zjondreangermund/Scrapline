// Installed PWAs use manifest orientation. Browser tabs require a user gesture
// for fullscreen/locking; rejection must not stop the game.
export async function requestLandscape(doc,display,screen,{gesture=false}={}){
 try{
  if(gesture&&!doc.fullscreenElement&&doc.documentElement.requestFullscreen)await doc.documentElement.requestFullscreen();
  if(typeof screen?.orientation?.lock==='function')await screen.orientation.lock('landscape');
 }catch{}
 return display.matches;
}
