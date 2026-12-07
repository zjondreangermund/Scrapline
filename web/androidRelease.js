// Bump this release when publishing a newly signed APK. Hosted game code updates separately.
export const ANDROID_RELEASE=Object.freeze({version:'1.0.3',code:4,url:'/downloads/crank.apk',summary:'Fixes microphone startup and improves race voice chat.'});
export function needsAndroidUpdate(userAgent){
 const current=/CRANKAndroid\/(\d+)\.(\d+)\.(\d+)(?:\s|$)/.exec(userAgent||'');if(!current)return false;
 const target=ANDROID_RELEASE.version.split('.').map(Number);
 for(let i=0;i<3;i++){const value=Number(current[i+1]);if(value!==target[i])return value<target[i];}return false;
}
export function bindAppUpdateNotice(win,doc,startUpdate){
 const dismissKey='crank-app-update-dismissed-'+ANDROID_RELEASE.version;let dismissed=false,notice;
 try{dismissed=win.sessionStorage.getItem(dismissKey)==='1';}catch{}
 function close(){if(!notice)return;if(notice.open&&typeof notice.close==='function')notice.close();else notice.removeAttribute('open');notice.hidden=true;}
 function dismiss(){dismissed=true;try{win.sessionStorage.setItem(dismissKey,'1');}catch{}close();}
 function check(){
  const available=needsAndroidUpdate(win.navigator.userAgent);
  if(!available||dismissed||doc.hidden||doc.body.classList.contains('in-race')){close();return;}
  if(!notice){notice=doc.createElement('dialog');notice.id='app-update-notice';notice.setAttribute('aria-labelledby','app-update-title');notice.innerHTML='<img src="/icon-192.png" alt=""><p class="app-update-kicker">CRANK APP UPDATE</p><h2 id="app-update-title">Update ready</h2><p data-update-summary></p><p>Install over your current app to keep your garage. Android will ask you to approve installation.</p><div><button type="button" data-update-now>UPDATE NOW</button><button type="button" data-update-later>LATER</button></div>';
   notice.querySelector('[data-update-summary]').textContent='Version '+ANDROID_RELEASE.version+' · '+ANDROID_RELEASE.summary;notice.querySelector('[data-update-now]').addEventListener('click',()=>{if(doc.body.classList.contains('in-race'))return;dismiss();startUpdate();});notice.querySelector('[data-update-later]').addEventListener('click',dismiss);notice.addEventListener('cancel',e=>{e.preventDefault();dismiss();});doc.body.append(notice);
  }
  notice.hidden=false;if(!notice.open){if(typeof notice.showModal==='function')notice.showModal();else notice.setAttribute('open','');}
 }
 const observer=new win.MutationObserver(check);observer.observe(doc.body,{attributes:true,attributeFilter:['class']});win.addEventListener('focus',check);doc.addEventListener('visibilitychange',check);check();return {check,dismiss,destroy(){observer.disconnect();win.removeEventListener('focus',check);doc.removeEventListener('visibilitychange',check);notice?.remove();}};
}
