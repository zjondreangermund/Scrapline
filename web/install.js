const b=document.getElementById('install-crank');let promptEvent;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent);
function show(){if(b)b.hidden=standalone()||(!promptEvent&&!ios);}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;show();});
window.addEventListener('appinstalled',()=>{promptEvent=null;if(b)b.hidden=true;});
b?.addEventListener('click',async()=>{if(promptEvent){const event=promptEvent;promptEvent=null;await event.prompt();await event.userChoice;show();}else if(ios)alert('In Safari, tap Share, then Add to Home Screen to install CRANK.');});
show();if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(console.warn);
