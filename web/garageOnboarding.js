import {recoveryToken} from './cloudSaveSchema.js';
// Read the existing sign-in first. Visiting the app never creates a new garage.
export async function resolveGarageSetup({win,doc,request}){
 let current=await request('/api/garage',{allowMissing:true});
 if(current?.setupComplete)return current;
 const $=id=>doc.getElementById(id),panel=$('garage-welcome'),message=$('garage-welcome-message');
 const native=/CRANKAndroid\//.test(win.navigator.userAgent);
 let hasLegacy=false;try{for(let i=0;i<win.localStorage.length;i++)if(/^scrapline-(garage-preferences|selected-vehicle)/.test(win.localStorage.key(i))){hasLegacy=true;break;}}catch{}
 $('cloud-startup').hidden=true;panel.hidden=false;
 $('garage-welcome-title').textContent=native?'Bring your garage into the app':'Your garage, on every device';
 $('garage-welcome-instructions').textContent='Already played? Open the website in your original browser → Menu → Settings → Online Garage → COPY MY CODE. Return here, tap and hold the code box, choose Paste, then OPEN MY GARAGE.';
 $('garage-welcome-current').hidden=!current;$('garage-welcome-code-block').hidden=native;
 if(current)$('garage-welcome-code').textContent=current.recoveryCode;
 $('garage-welcome-continue').textContent=native?'KEEP THE GARAGE ALREADY IN THIS APP':'CONTINUE WITH THIS GARAGE';
 $('garage-welcome-new').hidden=!!current;
 $('garage-welcome-new').textContent=hasLegacy?'USE MY EXISTING BROWSER GARAGE':'NEW PLAYER · START MY GARAGE';
 return new Promise(resolve=>{
  const buttons=['garage-welcome-connect','garage-welcome-continue','garage-welcome-new'];
  const busy=value=>{for(const id of buttons)$(id).disabled=value;};
  const finish=async action=>{busy(true);message.textContent='Opening your garage…';try{await action();const ready=await request('/api/garage/setup',{method:'POST',body:{}});panel.hidden=true;$('cloud-startup').hidden=false;$('cloud-startup-message').textContent='Opening your saved garage…';resolve(ready);}catch(e){message.textContent=e.message;busy(false);}};
  $('garage-welcome-connect').onclick=()=>finish(async()=>{const code=$('garage-welcome-input').value;recoveryToken(code);current=await request('/api/garage/session',{method:'POST',body:{code}});});
  $('garage-welcome-continue').onclick=()=>finish(async()=>{if(!current)throw Error('Paste your garage code first.');});
  $('garage-welcome-new').onclick=()=>finish(async()=>{current=await request('/api/garage/session',{method:'POST',body:{}});});
  $('garage-welcome-copy').onclick=async()=>{try{await win.navigator.clipboard.writeText(current.recoveryCode);message.textContent='Copied. Paste this code in the app to open this same garage.';}catch{message.textContent='Select and copy the code shown above, then paste it in the app.';}};
  $('garage-welcome-paste').onclick=async()=>{try{$('garage-welcome-input').value=await win.navigator.clipboard.readText();message.textContent='Code pasted. Tap OPEN MY GARAGE.';}catch{message.textContent='Tap and hold inside the code box, then choose Paste.';}$('garage-welcome-input').focus();};
 });
}
