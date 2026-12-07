// Retry a failed device start once, without optional processing or channel limits.
// Never retry a denied permission or reopen capture after the user cancels.
export async function openRaceMicrophone(media,current=()=>true,pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 if(!current())throw Object.assign(Error('Microphone request cancelled.'),{name:'AbortError'});
 try{return {stream:await media.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false}),compatibility:false};}
 catch(error){
  if(!current()||!['NotReadableError','AbortError','OverconstrainedError'].includes(error?.name))throw error;
  await pause(350);if(!current())throw Object.assign(Error('Microphone request cancelled.'),{name:'AbortError'});
  return {stream:await media.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false}),compatibility:true};
 }
}
export function microphoneError(error){
 if(error?.name==='NotAllowedError')return 'Microphone permission denied. Allow it in your browser or app settings, then tap RETRY VOICE.';
 if(['NotReadableError','AbortError'].includes(error?.name))return 'Microphone could not start. Close other apps using the mic, disconnect Bluetooth and retry. APK users: install the latest update.';
 if(error?.name==='NotFoundError')return 'No microphone was found. Check your headset or phone microphone and retry.';
 return error?.message||'Microphone unavailable.';
}
