import {RECORDED_BANKS} from './recordedBanks.js';
export function drivingAudioProfile(profile){
 const turbo=['supra-mk4','skyline-r33','bmw-m4-f82'].includes(profile.id);
 const bank=RECORDED_BANKS[profile.id];
 return {...profile.audio,shiftStyle:'race',turboRelease:turbo,
  ...(bank?{synthesis:null,steady:null,recordedBank:bank}:{}),
  ...(profile.id==='bmw-m4-f82'?{recordedTone:{bodyDb:3.5,bodyHz:380,presenceDb:-4,outletHz:6500}}:{})};
}
