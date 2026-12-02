import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {drivingAudioProfile} from '../web/drivingAudio.js';
import {VEHICLE_CATALOG} from '../web/vehicleCatalog.js';
import {vehicleProfile} from '../web/vehicles.js';
import {RaceAudio} from '../web/raceAudio.js';
import {DragRace} from '../web/race.js';
const baseline=JSON.parse(readFileSync('tests/audio_baseline.json','utf8'));
// Guard the engine's character while permitting the requested shift control.
// Permit only the explicitly approved GT3 RS tuning. Reverse these narrow
// edits before hashing; the remaining vehicle presets and shared core stay guarded.
const gt3Edits={"web/combustionProfiles.js":[[" 'porsche-gt3-rs':preset(6,[0,1,0,1,0,1],4.0,[210,720,2100],[460,1950],.00125,.54),"," 'porsche-gt3-rs':{...preset(6,[0,1,0,1,0,1],4.0,[320,645,1930],[460,2250],.00105,.39),gt3Exhaust:true},"]],"web/combustionCore.js":[["const rough=pulse*(1+this.noise()*c.rasp*(.08+.2*this.throttle));","const rough=pulse*(1+this.noise()*c.rasp*(c.gt3Exhaust?.05+.10*this.throttle:.08+.2*this.throttle));"],["exhaust+=(rough*.32+bands[0].tick(rough)*1.8+bands[1].tick(rough)*1.1+bands[2].tick(rough)*c.rasp)*(bank===0?1:.91);","exhaust+=(rough*.32+bands[0].tick(rough)*(c.gt3Exhaust?2.25:1.8)+bands[1].tick(rough)*(c.gt3Exhaust?1.55:1.1)+bands[2].tick(rough)*(c.gt3Exhaust?.68:c.rasp))*(bank===0?1:c.gt3Exhaust?.98:.91);"],["const intake=this.intake[0].tick(intakePulse)*.4+this.intake[1].tick(intakePulse)*(.15+.45*this.throttle);","const intake=this.intake[0].tick(intakePulse)*.4+this.intake[1].tick(intakePulse)*(.15+.45*this.throttle+(c.gt3Exhaust?.55*this.throttle*clamp((this.rpm-3800)/5200,0,1):0));"],["const openness=.14+.28*this.throttle+c.rasp*.12;","const openness=.14+.28*this.throttle+c.rasp*.12+(c.gt3Exhaust?.14*this.throttle*clamp((this.rpm-3000)/6000,0,1):0);"]]};
gt3Edits['web/combustionCore.js'].push(["const raw=exhaust*warmth*(1-c.turbo*.16)+intake;","let raw=exhaust*warmth*(1-c.turbo*.16)+intake;\n   if(c.gt3Exhaust){\n    // Reference has a dominant moving firing order, not a fixed resonant buzz.\n    // Continuous original harmonics track crank speed; a little pressure-pulse\n    // texture supplies the exhaust edge under load. No source samples used.\n    const a=this.phase*2*Math.PI,load=this.throttle,high=clamp((this.rpm-3500)/5500,0,1);\n    const odd=(this.firing%2===0?1:-1)*Math.sin(a*.5);\n    const tone=.78*Math.sin(a)+(.09+.055*load)*Math.sin(2*a+.35)+(.028+.045*high)*Math.sin(3*a+.8)+(.026+.045*high)*Math.sin(6*a+.3)+(.025+.025*high)*Math.sin(7*a+.9)+.045*odd;\n    raw=tone*(.23+.67*load)+raw*(.12+.08*high);\n   }"]);
// Allow only the non-audio differential import and traction metadata; hash
// all original engine profile bytes unchanged.
gt3Edits['web/vehicles.js']=[
 ["","import {LSD_CARS} from './differentialGrip.js';\n"],
 ["","for(const [id,p] of Object.entries(VEHICLES))if(p.traction)p.traction.differential=p.traction.drivenAxle==='all'?'locked':LSD_CARS.has(id)?'lsd':'open';\n"]
];
// Requested R8-only recording integration; retain every other preset byte.
gt3Edits['web/vehicles.js'].push(['',"import {R8_RECORDED_BANK} from './r8RecordedBank.js';\n"],['',"Object.assign(VEHICLES['audi-r8-gt-2011'].audio,{recordedBank:R8_RECORDED_BANK,recordedProcessor:'scrapline-r8-recorded',steady:null,layers:R8_RECORDED_BANK.filter((_,i)=>[0,3,4,6].includes(i)),url:R8_RECORDED_BANK[0].url,baseRpm:850,cylinders:10,creditVehicle:'audi-r8-gt-2011',label:'Audi R8 recording · Jonas Jocys · CC BY 4.0 (exact trim unverified)'});\n"]);
// Requested engine-swap resolver; stock profile data remains byte-for-byte guarded.
gt3Edits['web/vehicles.js'].push(['',"import {engineSwap} from './engineUpgrades.js';\n"],['',"import {tuneVehicle} from './racePhysics.js';\n"],["export function vehicleProfile(id='golf-mk1'){return VEHICLES[id]||VEHICLES.generic;}\n","const swapProfiles=new Map();\nexport function vehicleProfile(id='golf-mk1',mods){\n const base=VEHICLES[id]||VEHICLES.generic,swap=engineSwap(id,mods);if(!swap)return base;\n const key=id+'/'+mods.swap;if(swapProfiles.has(key))return swapProfiles.get(key);\n const donor=VEHICLES[swap.donor],baseTune=tuneVehicle(base.drivetrain),limit=donor.drivetrain.limiter,ratio=limit/baseTune.limiter;\n const profile={...base,engineName:swap.name,engine:{...base.engine,power:swap.power,swap:mods.swap},\n  tach:{...donor.tach,label:swap.name},launch:{...donor.launch},shift:{...donor.shift},\n  drivetrain:{...baseTune,idle:donor.drivetrain.idle,limiter:limit,rpmAtTop:limit,shiftAt:donor.drivetrain.shiftAt,earlyRpm:donor.drivetrain.earlyRpm,lateRpm:donor.drivetrain.lateRpm,gears:baseTune.gears.map(v=>v*ratio),maxSpeed:baseTune.maxSpeed*ratio},\n  audio:{...donor.audio,label:swap.name+' swap \u00b7 '+donor.audio.label},speedometer:{maxKmh:Math.ceil(baseTune.maxSpeed*ratio/20)*20+20}};\n swapProfiles.set(key,profile);return profile;\n}\n"]);
for(const [path,expected] of Object.entries(baseline.files)){
 let source=readFileSync(path,'utf8');
 for(const [original,updated] of gt3Edits[path]||[]){assert.ok(source.includes(updated),'Missing GT3 tuning');source=source.replace(updated,original);}
 assert.equal(createHash('sha256').update(source).digest('hex'),expected,'Unexpected engine source change: '+path);
}
for(const entry of VEHICLE_CATALOG){const p=vehicleProfile(entry.id);const {gearClick,...engine}=drivingAudioProfile(p);assert.equal(gearClick,true,'gearbox clack is not enabled in real races');assert.deepEqual(engine,p.audio,'race still overrides the previous engine path');if(p.id==='audi-r8-gt-2011')assert.equal(drivingAudioProfile(p).recordedBank,p.audio.recordedBank);else assert.equal(drivingAudioProfile(p).recordedBank,undefined);assert.equal(drivingAudioProfile(p).shiftStyle,undefined);}
// Without an unlocked context, never allocate a challenger voice.
const race=Object.create(DragRace.prototype);race.audio=new RaceAudio();race.prepareRivalAudio(vehicleProfile().audio);assert.equal(race.rivalAudio,null);
// Verify both previously switched cars select their historical worklet/config.
const oldFetch=globalThis.fetch;globalThis.fetch=()=>{throw Error('Race reverted to the newer short recording banks')};
const nodes=[],param=()=>({setTargetAtTime(){}});globalThis.AudioWorkletNode=class{constructor(ctx,name,options){this.name=name;this.options=options;this.port={postMessage(){},close(){}};this.parameters=new Map(['rpm','level','throttle'].map(k=>[k,param()]));nodes.push(this)}connect(){}disconnect(){}};
const audio=new RaceAudio();audio.ctx={destination:{},audioWorklet:{async addModule(url){assert.ok(String(url).endsWith('/combustionWorklet.js'));}}};
for(const id of ['golf-mk1','bmw-m4-f82']){const p=vehicleProfile(id);audio.setProfile(drivingAudioProfile(p));await audio.loadSample();assert.equal(nodes.at(-1).name,'scrapline-combustion');assert.equal(nodes.at(-1).options.processorOptions.config,p.audio.synthesis);}
audio.clearEngine();globalThis.fetch=oldFetch;delete globalThis.AudioWorkletNode;
console.log('PRE_CHALLENGER_AUDIO_OK exact source hashes, historical race profiles/path, no rival audio controller');
