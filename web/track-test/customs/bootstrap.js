import {initializeCloudGarage} from './cloudGarage.js';
async function start(){const panel=document.getElementById('cloud-startup');try{
 await initializeCloudGarage();panel.hidden=true;
 // Development builds never announce themselves to the public racer list,
 // rankings, career, or car meet. The private world has its own online room.
 globalThis.Colyseus=null;
 for(const el of document.querySelectorAll('[data-lobby=career],[data-lobby=multiplayer],[data-lobby=rankings],[data-lobby=quick],#friend-open,#ranked-quick-start,#race-start,#app-cloud-garage,#settings-cloud-garage')){el.hidden=true;el.style.setProperty('display','none','important');}
 const badge=document.createElement('div');badge.id='private-customs-banner';badge.textContent='PRIVATE CUSTOMS · DEVELOPMENT GARAGE';Object.assign(badge.style,{position:'fixed',top:'0',left:'0',right:'0',zIndex:'99',background:'#5a3c14',color:'#ffe7bb',font:'700 10px system-ui',padding:'4px',textAlign:'center'});document.body.append(badge);
 await import('./install.js');
 await import('./app.js');
 }catch(e){panel.hidden=false;document.getElementById('cloud-startup-message').textContent='Private garage: '+e.message;document.getElementById('cloud-startup-retry').disabled=false;}}
document.getElementById('cloud-startup-retry').onclick=()=>location.reload();start();
