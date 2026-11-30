import assert from 'node:assert/strict';
import {driveShift,driveShiftEnvelope} from '../web/driveShift.js';
import {shiftEffectPcm} from '../web/gearClick.js';
import {VEHICLES} from '../web/vehicles.js';
import {newVehicle,beginLaunch,advanceVehicle,shift} from '../web/racePhysics.js';
const s={start:1,...driveShift(7000,4600)},cut=driveShiftEnvelope(1.05,s),catching=driveShiftEnvelope(1.13,s);
assert.ok(cut.torque<.1);assert.ok(cut.rpm<7000&&cut.rpm>4600);assert.ok(catching.torque>=1);assert.equal(catching.rpm,4600);assert.equal(driveShiftEnvelope(1.2,s).rpm,null);assert.equal(driveShift(4000,6500),null);
// The same real worklet runs a full shift while render/UI updates are absent.
let Processor;globalThis.sampleRate=48000;globalThis.AudioWorkletProcessor=class{constructor(){this.port={}}};globalThis.registerProcessor=(name,p)=>Processor=p;
await import('../web/combustionWorklet.js');const p=new Processor({processorOptions:{config:VEHICLES['golf-mk1'].audio.synthesis}}),calls=[];
p.engine.render=(out,rpm,throttle,level)=>{calls.push({at:p.frames/48000,rpm,throttle,level});out.fill(0);};
p.port.onmessage({data:{type:'shift',...driveShift(7000,4600)}});
for(let i=0;i<100;i++)p.process([],[[new Float32Array(128)]],{rpm:[7000],throttle:[1],level:[.42]});
assert.ok(calls.some(c=>c.at>.02&&c.at<.06&&c.level<.04));assert.ok(calls.some(c=>c.at>.1&&c.at<.16&&c.rpm===4600&&c.level>.42));assert.equal(calls.at(-1).level,.42);assert.ok(calls.every(c=>c.rpm>=4600&&c.rpm<=7000));
p.port.onmessage({data:{type:'dispose'}});assert.equal(p.process([],[],{}),false);
for(const k of ['sampleRate','AudioWorkletProcessor','registerProcessor'])delete globalThis[k];
const energy=a=>Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length);
for(const sr of [24000,44100,48000]){
 const na=shiftEffectPcm(sr,0,{toRpm:4200,cylinders:4}),six=shiftEffectPcm(sr,0,{toRpm:5800,cylinders:6}),turbo=shiftEffectPcm(sr,.8,{toRpm:4200,cylinders:4});
 assert.notDeepEqual(na,six,'every gear/car repeats the same sound');assert.ok(energy(na.slice(sr*.08,sr*.12))>.015,'missing engine catch');
 assert.ok(na.every(Number.isFinite));assert.ok(Math.max(...na.map(Math.abs))<=.781);assert.ok(na.slice(-Math.round(sr*.02)).every(x=>x===0));
 assert.ok(energy(turbo.slice(sr*.025,sr*.065))>energy(na.slice(sr*.025,sr*.065)),'turbo release missing');
 for(let i=Math.ceil(sr*.20);i<na.length;i++)assert.ok(Math.abs(na[i]-turbo[i])<1e-6,'turbo becomes a sustained NOS effect');
}
for(const [id,p] of Object.entries(VEHICLES)){
 if(!p.audio)continue;const v=newVehicle(p.engine.power,p.drivetrain);v.rpm=(p.launch.min+p.launch.max)/2;beginLaunch(v,'perfect',p.traction);const gears=[];
 for(let i=0;i<120*100;i++){if(v.rpm>=p.shift.min&&v.gear<v.tune.gears.length-1){assert.equal(shift(v,true,p.shift.min,p.shift.max,p.traction),'perfect',id);gears.push(v.gear);}advanceVehicle(v,1/120,1);}
 assert.equal(v.gear,v.tune.gears.length-1,id+' stranded below the upper gear shift window');assert.equal(gears.length,v.tune.gears.length-2);assert.ok(v.speed*3.6<=v.tune.maxSpeed+.001);
}
console.log('DRIVE_SHIFT_OK audio-clock cut/RPM fall/engagement without UI updates, per-gear exhaust punch, no sustained NOS, finite/faded effects, every vehicle reaches every shift band');
