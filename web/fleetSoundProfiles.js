import {COMBUSTION_PROFILES} from './combustionProfiles.js';
const inline=n=>Array(n).fill(0),v8=[0,1,0,1,1,0,1,0],sixBanks=[0,1,0,1,0,1];
const voice=(label,cylinders,banks,displacement,exhaust,intake,pulse,rasp,boost=false,extra={})=>({label,engine:'performance',boost,config:{cylinders,banks,displacement,exhaust,intake,pulse,rasp,turbo:0,...extra},limiter:12000,gears:6});
// Game sound-design proposals, not verified factory recordings/specifications.
export const ADDITIONAL_VOICES={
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
 'golf-mk1':'golf-approved','supra-mk4':'supra-2jz','mazda-rx7':'rx7-13b','bmw-m3-e30':'bmw-grumpy','ford-raptor':'raptor-truck',
 'bmw-m3-e92':'e92-v8','bmw-e39':'e39-v8','bmw-e36':'e36-six','bmw-m3-e46':'e46-gtr-v8','bmw-m4-f82':'m4-turbo6',
 'skyline-r33':'r33-rb26','skyline-r35':'r35-vr38','nissan-300zx':'300zx-vg30','toyota-ae86':'ae86-4age','golf-mk7':'mk7-turbo4','porsche-930':'930-turbo6','porsche-gt3-rs':'gt3-flat6'
};
