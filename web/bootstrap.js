import {initializeCloudGarage} from './cloudGarage.js';
async function start(){const panel=document.getElementById('cloud-startup'),button=document.getElementById('cloud-startup-retry');button.disabled=true;try{await initializeCloudGarage();panel.hidden=true;await import('./install.js');await import('./app.js');}catch(e){panel.hidden=false;document.getElementById('cloud-startup-message').textContent='Could not open your online garage: '+e.message;button.disabled=false;}}
document.getElementById('cloud-startup-retry').addEventListener('click',()=>location.reload());start();
