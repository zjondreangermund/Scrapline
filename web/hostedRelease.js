// Hosted game content is delivered independently of the signed APK version.
// Never ask players to reinstall or clear storage for a server-delivered update.
export const HOSTED_RELEASE=Object.freeze({id:'2026-12-09-dyno-limiters',title:'New CRANK update',summary:'16 engine swaps, individual engine sounds and rev limiters, improved VTEC and gear changes, a redesigned dyno, advanced tuning and owned parts.'});
export function bindHostedRelease(win,doc){
 const key='crank-hosted-release-seen-'+HOSTED_RELEASE.id;
 if(doc.querySelector('meta[name="crank-private-customs"]')||(!/CRANKAndroid\//.test(win.navigator.userAgent)&&!win.navigator.standalone&&!win.matchMedia?.('(display-mode: standalone)').matches))return {destroy(){}};
 let seen=false,notice=null;try{seen=win.localStorage.getItem(key)==='1';}catch{}
 const blocked=()=>doc.hidden||['in-race','spectating','dyno-workspace-open','editor-open','car-meet-open'].some(c=>doc.body.classList.contains(c))||!!doc.querySelector('#app-update-notice:not([hidden])')||!!doc.querySelector('#app-install-panel:not([hidden])');
 function hide(){if(!notice)return;notice.hidden=true;}
 function dismiss(){seen=true;try{win.localStorage.setItem(key,'1');}catch{}hide();}
 function check(){if(seen||blocked()){hide();return;}if(!notice){notice=doc.createElement('section');notice.id='hosted-update-notice';notice.setAttribute('role','region');notice.setAttribute('aria-labelledby','hosted-update-title');notice.innerHTML='<p class="app-update-kicker">CRANK · GAME UPDATE</p><h2 id="hosted-update-title"></h2><p data-hosted-summary></p><p>Already delivered online. No new APK or reinstall required. Your garage and tunes stay saved.</p><button type="button">GOT IT</button>';notice.querySelector('h2').textContent=HOSTED_RELEASE.title;notice.querySelector('[data-hosted-summary]').textContent=HOSTED_RELEASE.summary;notice.querySelector('button').addEventListener('click',dismiss);doc.body.append(notice);}notice.hidden=false;}
 const observer=new win.MutationObserver(check);observer.observe(doc.body,{attributes:true,attributeFilter:['class']});for(const id of ['app-install-panel','app-update-notice']){const el=doc.getElementById(id);if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden','open']});}win.addEventListener('focus',check);doc.addEventListener('visibilitychange',check);check();return {check,destroy(){observer.disconnect();win.removeEventListener('focus',check);doc.removeEventListener('visibilitychange',check);notice?.remove();}};
}
