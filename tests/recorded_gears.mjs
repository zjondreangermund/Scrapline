import assert from 'node:assert/strict';
import {previewShift,advancePreviewRpm,previewGears} from '../web/recordedDrive.js';
import {vehicleProfile} from '../web/vehicles.js';
for(const id of ['golf-mk1','bmw-m4-f82']){
 const p=vehicleProfile(id),times=[];
 for(let gear=1;gear<previewGears(p).length;gear++){
  let rpm=3000,time=0;while(rpm<p.tach.redline&&time<30){rpm=advancePreviewRpm(p,rpm,p.tach.redline,gear,1/120);time+=1/120;}
  assert.equal(rpm,p.tach.redline);times.push(time);
  if(gear>1)assert.ok(time>times[gear-2]+.1,'higher gear repeats first-gear climb');
  const next=previewShift(p,p.tach.redline,gear);
  if(gear===previewGears(p).length-1)assert.equal(next,null,'top gear wrapped');
  else{assert.equal(next.gear,gear+1);assert.ok(next.rpm>850&&next.rpm<p.tach.redline);}
 }
 assert.notEqual(previewShift(p,p.tach.redline,1).rpm,previewShift(p,p.tach.redline,2).rpm,'all shift drops identical');
 console.log('RECORDED_GEARS_OK',id,times.map(t=>t.toFixed(2)));
}
// Exercise the actual shared controller and controls without a browser/audio device.
const elements=new Map();function el(id){if(!elements.has(id))elements.set(id,{value:850,textContent:'',disabled:true,handlers:{},attrs:{},append(){},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.handlers[k]=v},setPointerCapture(){}});return elements.get(id);}
globalThis.document={body:{dataset:{mode:'recorded'}},getElementById:el,createElement:()=>({append(){}}),addEventListener(){}};
globalThis.window={addEventListener(){}};let frame;globalThis.requestAnimationFrame=f=>{frame=f};
await import('../web/soundCheck.js');let now=performance.now();const step=seconds=>{for(let i=0;i<seconds*120;i++)frame(now+=1000/120);};
for(const [id,limit,count] of [['golf-mk1','6,500',5],['bmw-m4-f82','7,600',6]]){
 el('car').value=id;await el('car').handlers.change();el('full-revs').handlers.click();step(2);assert.equal(el('rpm').textContent,limit);
 el('shift').handlers.click();const dropped=Number(el('rpm').textContent.replaceAll(',',''));step(.05);assert.ok(Number(el('rpm').textContent.replaceAll(',',''))<Number(limit.replaceAll(',','')),'shift failed to drop pitch');
 const duringCut=el('rpm').textContent;el('shift').handlers.click();assert.equal(el('gear').textContent,2,'double shift during cut');step(.015);assert.equal(el('rpm').textContent,duringCut,'climbed before clutch engaged');
 step(10);for(let g=2;g<count;g++){el('shift').handlers.click();step(10);}
 assert.equal(el('gear').textContent,count);el('shift').handlers.click();assert.equal(el('gear').textContent,count);
 el('reset-drive').handlers.click();assert.equal(el('rpm').textContent,'850');assert.equal(el('gear').textContent,1);step(1);assert.equal(el('rpm').textContent,'850');
}
delete globalThis.document;delete globalThis.window;delete globalThis.requestAnimationFrame;
console.log('RECORDED_GEAR_CONTROLS_OK redlines, cuts, top gear, reset');
