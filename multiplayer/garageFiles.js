import {createHash,randomBytes} from 'node:crypto';
import {mkdir,readFile,writeFile,rename,statfs} from 'node:fs/promises';
import {join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {cloudChanges,MAX_CLOUD_BYTES} from '../web/cloudSaveSchema.js';
import {validateLivery,rasterInfo} from '../web/liverySchema.js';
export const legacyNames=['volkswagen.glb','racer_bikecar.glb','engine-tfsi.glb','engine-2jz.glb','engine-reference.glb','mural-1.jpg','mural-2.jpg','mural-3.jpg'];
export const legacyFileName=name=>legacyNames.includes(name)||/^save-[a-f0-9]{64}\.json$/.test(name);
const id=token=>createHash('sha256').update(token).digest('hex');
export class GarageFileStore{
 constructor(directory){this.directory=directory;this.busy=0;this.locks=new Map();}
 async list(token){try{return JSON.parse(await readFile(join(this.directory,id(token)+'.files.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return {};throw e;}}
 async put(token,name,bytes){if(!legacyFileName(name))throw Error('Unknown garage file.');if(name.endsWith('.json')){if(bytes.length>MAX_CLOUD_BYTES)throw Error('Save archive is too large.');const data=JSON.parse(bytes.toString('utf8'));if(data.version!==1)throw Error('Invalid save archive.');cloudChanges(data.saves);if(data.livery)validateLivery(data.livery);}else if(name.endsWith('.glb')){if(bytes.length<20||bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length||bytes.readUInt32LE(16)!==0x4e4f534a||bytes.readUInt32LE(12)+20>bytes.length)throw Error('Invalid model file.');JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'));}else rasterInfo(bytes);
  const key=id(token),previous=this.locks.get(key)||Promise.resolve();const work=previous.catch(()=>{}).then(async()=>{await mkdir(join(this.directory,'files'),{recursive:true});const entries=await this.list(token);if(!(name in entries)&&Object.keys(entries).length>=48)throw Error('Garage archive entry limit reached.');if(Object.entries(entries).reduce((n,[k,v])=>n+(k===name?0:v.bytes),bytes.length)>200*1024*1024)throw Error('Garage file archive is full.');const free=await statfs(this.directory);if(free.bavail*free.bsize<bytes.length+32*1024*1024)throw Error('Online storage is full. Retry later.');const hash=createHash('sha256').update(bytes).digest('hex');await writeFile(join(this.directory,'files',hash+'.gz'),gzipSync(bytes),{mode:0o600});entries[name]={sha256:hash,bytes:bytes.length};const path=join(this.directory,key+'.files.json'),temp=path+'.'+randomBytes(6).toString('hex')+'.tmp';await writeFile(temp,JSON.stringify(entries),{mode:0o600});await rename(temp,path);return entries;});this.locks.set(key,work);try{return await work;}finally{if(this.locks.get(key)===work)this.locks.delete(key);}}
 async get(token,name){const entry=(await this.list(token))[name];if(!entry)return null;return gunzipSync(await readFile(join(this.directory,'files',entry.sha256+'.gz')));}
}
