// Import inside the guarded startup path: static import failures previously
// occurred before the retry UI was bound. Keep the startup overlay visible
// until both the online garage and the game module have loaded.
async function start(){
 const panel=document.getElementById('cloud-startup'),button=document.getElementById('cloud-startup-retry'),message=document.getElementById('cloud-startup-message');
 const status=window.crankStartup||{update:text=>{message.textContent=text;},fail:error=>{panel.hidden=false;message.textContent='Could not open your online garage: '+error.message;button.disabled=false;},done:()=>{panel.hidden=true;}};
 if(!window.crankStartup)button.addEventListener('click',()=>location.reload());
 button.disabled=true;
 try{
  status.update('Opening your online garage…');
  const {initializeCloudGarage}=await import('./cloudGarage.js?v=134');
  await initializeCloudGarage();
  status.update('Loading game controls…');
  await import('./install.js');
  await import('./app.js?v=134');
  status.done();
 }catch(error){console.error('CRANK startup failed',error);status.fail(error);}
}
start();
