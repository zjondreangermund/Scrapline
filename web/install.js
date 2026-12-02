// Download the signed Android app; game updates come from the live server.
export function bindInstall(win=window,doc=document){
 const $=id=>doc.getElementById(id),nav=win.navigator,b=$('install-crank'),panel=$('app-install-panel'),action=$('app-install-action'),status=$('app-install-status'),permission=$('app-permission-status');
 const androidApp=/CRANKAndroid\//.test(nav.userAgent);
 const android=/Android/i.test(nav.userAgent);
 const storage=nav.storage;let vibration=false,notifications=false;try{vibration=win.localStorage.getItem('crank-vibration')==='1';notifications=win.localStorage.getItem('crank-notifications')==='1';}catch{}
 const remember=(k,v)=>{try{win.localStorage.setItem(k,v?'1':'0');}catch{}};
 function show(){action.disabled=androidApp;action.textContent=androidApp?'ANDROID APP INSTALLED':'DOWNLOAD ANDROID APK';status.textContent=androidApp?'Game updates load automatically when you launch CRANK.':android?'Download the APK, open it, and allow this download source when Android asks. Game updates load automatically on app launch. Use TRANSFER YOUR EXISTING GARAGE to move your saved cars and settings from your browser into the APK.':'This APK is for Android phones. Game updates load automatically on app launch. On iPhone or desktop, continue playing in your browser.';}
 function syncPermissions(){const n=$('app-notifications'),v=$('app-vibration'),p=win.Notification?.permission;n.disabled=!win.Notification||!nav.serviceWorker||p==='denied';n.textContent=p==='denied'?'BLOCKED':p==='granted'?(notifications?'ON':'OFF'):n.disabled?'UNAVAILABLE':'ENABLE';v.disabled=typeof nav.vibrate!=='function';v.textContent=v.disabled?'UNAVAILABLE':vibration?'ON':'OFF';v.setAttribute('aria-pressed',String(vibration&&!v.disabled));$('app-storage').disabled=typeof storage?.persist!=='function';storage?.persisted?.().then(yes=>{$('app-storage').textContent=yes?'PROTECTED':'ENABLE';if(yes)$('app-storage').disabled=true;}).catch(()=>{});}
 b.addEventListener('click',()=>{if(doc.body.classList.contains('in-race'))return;panel.hidden=false;show();syncPermissions();});$('app-install-close').addEventListener('click',()=>{panel.hidden=true;});
 win.addEventListener('beforeinstallprompt',e=>e.preventDefault());
 win.addEventListener('focus',()=>{show();syncPermissions();});
 action.addEventListener('click',()=>{if(androidApp)return;const link=doc.createElement('a');link.href='/downloads/crank.apk';link.download='CRANK.apk';doc.body.append(link);link.click();link.remove();status.textContent='Open CRANK.apk from your downloads to install. Android may ask you to allow installation from this source. Game updates load automatically on app launch.';});
 $('app-notifications').addEventListener('click',async()=>{try{if(win.Notification.permission==='granted'){notifications=!notifications;}else{notifications=(await win.Notification.requestPermission())==='granted';}remember('crank-notifications',notifications);permission.textContent=notifications?'Mention alerts enabled while connected.':'Device alerts are off. In-game chat alerts still work.';}catch{permission.textContent='Notifications are unavailable on this device.';}syncPermissions();});
 $('app-storage').addEventListener('click',async()=>{try{const ok=await storage.persist();permission.textContent=ok?'Browser granted persistent storage.':'Browser did not grant persistent storage. Keep using the same browser.';}catch{permission.textContent='Persistent storage is unavailable.';}syncPermissions();});
 $('app-vibration').addEventListener('click',()=>{vibration=!vibration;remember('crank-vibration',vibration);if(vibration)nav.vibrate?.(70);syncPermissions();});
 $('app-fullscreen').addEventListener('click',()=>$('fullscreen-garage').click());
 doc.addEventListener('crank-meet-mention',e=>{if(!doc.body.classList.contains('car-meet-open'))return;if(vibration)nav.vibrate?.([60,40,60]);if(notifications&&win.Notification?.permission==='granted'){nav.serviceWorker?.getRegistration?.().then(reg=>reg?.showNotification('CRANK · Mention',{body:String(e.detail?.name||'Racer')+' mentioned you in the car meet.',tag:'crank-meet-mention',icon:'/icon-192.png'})).catch(()=>{});}});
 show();syncPermissions();if(nav.serviceWorker)nav.serviceWorker.register('/sw.js').catch(()=>{});
 return {show,syncPermissions};
}
if(typeof document!=='undefined'&&document.getElementById('app-install-panel'))bindInstall();
