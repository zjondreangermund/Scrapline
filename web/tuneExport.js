import {parseTune} from './tunePresets.js';
export const tuneFileName=name=>(name.replace(/[^a-z0-9_-]/gi,'-')||'My-tune')+'.crank-tune.json';
export function tuneDownload(tune){
 const value=parseTune(tune,tune?.car,tune?.gearbox),filename=tuneFileName(value.name);
 return {href:'/downloads/tunes/'+filename+'?tune='+encodeURIComponent(JSON.stringify(value)),filename};
}
export function downloadTune(tune,doc=document){
 const file=tuneDownload(tune),link=doc.createElement('a');link.href=file.href;link.download=file.filename;doc.body.append(link);try{link.click();}finally{link.remove();}return file;
}
