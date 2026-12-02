import {BATCH_TWO_FLEET} from './batchTwoFleet.js';
import {BATCH_TWO_VOICES} from './batchTwoSounds.js';
import {BATCH_ONE_FLEET} from './batchOneFleet.js';
import {BATCH_ONE_VOICES} from './batchOneSounds.js';
import {AUDI_RUNX_VOICES} from './audiRunxSounds.js';
import {AUDI_RUNX_FLEET} from './audiRunxFleet.js';
import {HONDA_HILUX_VOICES} from './hondaHiluxSounds.js';
import {HONDA_HILUX_FLEET} from './hondaHiluxFleet.js';
import {SEVEN_CAR_VOICES} from './sevenCarSounds.js';
import {SEVEN_CAR_FLEET} from './sevenCarFleet.js';
import {COMBUSTION_PROFILES} from './combustionProfiles.js';
const inline=n=>Array(n).fill(0),v8=[0,1,0,1,1,0,1,0],sixBanks=[0,1,0,1,0,1];
const voice=(label,cylinders,banks,displacement,exhaust,intake,pulse,rasp,boost=false,extra={})=>({label,engine:'performance',boost,config:{cylinders,banks,displacement,exhaust,intake,pulse,rasp,turbo:0,...extra},limiter:12000,gears:6});
// Individual exhaust bodies, built on the heavier pressure-pulse direction.
const exhaustBodies={
 'e30-exhaust':{exhaust:[84,230,610],manifolds:[0,0,1,0,1,1],tail:.0105,body:1.95,bark:1.0,edge:.11,balance:.34,cutoff:[340,450]},
 'e92-v8':{exhaust:[88,235,670],tail:.008,body:1.65,bark:1.04,edge:.16,balance:.45,cutoff:[410,610]},
 'e39-v8':{exhaust:[65,155,420],tail:.012,body:1.95,bark:.78,edge:.07,balance:.38,cutoff:[300,370]},
 'e36-six':{exhaust:[90,245,690],manifolds:[0,0,1,1,0,1],tail:.009,body:1.7,bark:.83,edge:.13,balance:.48,cutoff:[360,460]},
 'e46-gtr-v8':{exhaust:[98,285,790],tail:.007,body:1.65,bark:1.16,edge:.2,balance:.49,cutoff:[440,680]},
 'm4-turbo6':{exhaust:[78,205,590],manifolds:[0,0,0,1,1,1],tail:.010,body:1.9,bark:.94,edge:.11,balance:.44,cutoff:[340,470]},
 'r33-rb26':{exhaust:[102,275,760],manifolds:[0,0,1,0,1,1],tail:.008,body:1.72,bark:1.02,edge:.16,balance:.46,cutoff:[390,540]},
 'r35-vr38':{exhaust:[62,155,390],manifolds:[0,0,1,1,0,1],tail:.013,body:2.15,bark:.72,edge:.055,balance:.28,cutoff:[270,330]},
 '300zx-vg30':{exhaust:[68,175,455],manifolds:[0,0,0,1,1,1],tail:.012,body:2.0,bark:.81,edge:.065,balance:.32,cutoff:[290,360]},
 'ae86-4age':{exhaust:[130,355,920],manifolds:[0,0,1,1],tail:.006,body:1.5,bark:1.10,edge:.2,balance:.53,cutoff:[470,650]},
 'mk7-turbo4':{exhaust:[96,255,680],manifolds:[0,0,1,1],tail:.009,body:1.8,bark:.9,edge:.12,balance:.46,cutoff:[360,460]},
 '930-turbo6':{exhaust:[72,185,485],manifolds:[0,1,1,0,0,1],tail:.0115,body:2.05,bark:.87,edge:.075,balance:.30,cutoff:[300,390]},
 'gt3-flat6':{exhaust:[82,225,790],tail:.008,body:1.85,bark:1.18,edge:.25,balance:.48,cutoff:[420,860]}
};
// Game sound-design proposals, not verified factory recordings/specifications.
export const ADDITIONAL_VOICES={
 'e30-exhaust':voice('BMW E30 · rebuilt grumpy exhaust',6,inline(6),3.5,[84,230,610],[230,1080],.003,.25),
 'golf-approved':{label:'Golf Mk1 · approved four-cylinder',config:COMBUSTION_PROFILES['golf-mk1'],limiter:7500,gears:5},
 'e92-v8':voice('BMW M3 E92 · high-rev V8',8,v8,4,[160,560,1650],[390,1550],.0018,.38),
 'e39-v8':voice('BMW E39 · deep V8',8,v8,4.9,[82,260,790],[210,810],.0035,.22),
 'e36-six':voice('BMW E36 · naturally aspirated six',6,inline(6),2.5,[108,375,1120],[285,1150],.003,.29),
 'e46-gtr-v8':voice('BMW E46 GTR · V8-inspired bark',8,v8,4,[122,410,1320],[330,1330],.0023,.34),
 'm4-turbo6':voice('BMW M4 F82 · twin-turbo six',6,inline(6),3,[168,525,1490],[365,1390],.0021,.4,'parallel'),
 'r33-rb26':voice('Skyline R33 · RB26 twin-turbo six',6,inline(6),2.6,[145,495,1410],[440,1660],.00185,.43,'parallel'),
 'r35-vr38':voice('GT-R R35 · VR38 twin-turbo V6',6,sixBanks,3.8,[94,305,915],[255,1070],.0031,.23,'parallel'),
 '300zx-vg30':voice('Nissan 300ZX · twin-turbo V6',6,sixBanks,3,[116,370,1080],[295,1240],.00265,.29,'parallel'),
 'ae86-4age':voice('Toyota AE86 · high-rev four',4,inline(4),1.6,[182,635,1820],[460,1840],.00165,.5),
 'mk7-turbo4':voice('Golf GTI Mk7 · turbo four',4,inline(4),2,[118,405,1210],[285,1050],.0026,.29,'single'),
 '930-turbo6':voice('Porsche 930 · turbo flat-six',6,sixBanks,3,[88,250,760],[220,830],.0035,.2,'single'),
 'gt3-flat6':voice('Porsche GT3 RS · high-rev flat-six',6,sixBanks,4,[305,670,1950],[470,2170],.0012,.38,false,{gt3Exhaust:true})
};
export const FLEET_SOUND_IDS={
 'golf-mk1':'golf-approved','supra-mk4':'supra-2jz','mazda-rx7':'rx7-13b','bmw-m3-e30':'e30-exhaust','ford-raptor':'raptor-truck',
 'bmw-m3-e92':'e92-v8','bmw-e39':'e39-v8','bmw-e36':'e36-six','bmw-m3-e46':'e46-gtr-v8','bmw-m4-f82':'m4-turbo6',
 'skyline-r33':'r33-rb26','skyline-r35':'r35-vr38','nissan-300zx':'300zx-vg30','toyota-ae86':'ae86-4age','golf-mk7':'mk7-turbo4','porsche-930':'930-turbo6','porsche-gt3-rs':'gt3-flat6'
};

for(const [id,body] of Object.entries(exhaustBodies))Object.assign(ADDITIONAL_VOICES[id].config,body);

Object.assign(ADDITIONAL_VOICES,SEVEN_CAR_VOICES);
for(const car of SEVEN_CAR_FLEET)FLEET_SOUND_IDS[car.id]=car.soundVoice;

Object.assign(ADDITIONAL_VOICES,HONDA_HILUX_VOICES);
for(const car of HONDA_HILUX_FLEET)FLEET_SOUND_IDS[car.id]=car.soundVoice;

Object.assign(ADDITIONAL_VOICES,AUDI_RUNX_VOICES);
for(const car of AUDI_RUNX_FLEET)FLEET_SOUND_IDS[car.id]=car.soundVoice;

Object.assign(ADDITIONAL_VOICES,BATCH_ONE_VOICES);
for(const car of BATCH_ONE_FLEET)FLEET_SOUND_IDS[car.id]=car.soundVoice;

Object.assign(ADDITIONAL_VOICES,BATCH_TWO_VOICES);
for(const car of BATCH_TWO_FLEET)FLEET_SOUND_IDS[car.id]=car.soundVoice;
