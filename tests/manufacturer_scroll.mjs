import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {bindManufacturerScroll} from '../web/garageShowroom.js';
const dom=new JSDOM(readFileSync('web/index.html','utf8')),w=dom.window,d=w.document,p=d.getElementById('vehicle-picker'),prev=d.getElementById('manufacturer-prev'),next=d.getElementById('manufacturer-next');
let width=320,content=1000,selected=0;
Object.defineProperty(p,'clientWidth',{get:()=>width});Object.defineProperty(p,'scrollWidth',{get:()=>content});
p.scrollBy=({left})=>{p.scrollLeft=Math.max(0,Math.min(content-width,p.scrollLeft+left));p.dispatchEvent(new w.Event('scroll'));};
const b=d.createElement('button');b.textContent='Volkswagen';b.onclick=()=>selected++;p.append(b);
const scroll=bindManufacturerScroll(d);
try{
 assert.equal(prev.disabled,true);assert.equal(next.disabled,false);
 next.click();assert.equal(p.scrollLeft,240);assert.equal(prev.disabled,false);assert.equal(selected,0);
 next.click();next.click();assert.equal(p.scrollLeft,680);assert.equal(next.disabled,true);
 prev.click();assert.equal(p.scrollLeft,440);
 const wheel=new w.WheelEvent('wheel',{deltaY:80,cancelable:true});p.dispatchEvent(wheel);assert.equal(wheel.defaultPrevented,true);assert.equal(p.scrollLeft,520);
 const horizontal=new w.WheelEvent('wheel',{deltaX:40,cancelable:true});p.dispatchEvent(horizontal);assert.equal(horizontal.defaultPrevented,false,'native horizontal trackpad/swipe scrolling stays available');
 const zoom=new w.WheelEvent('wheel',{deltaY:50,ctrlKey:true,cancelable:true});p.dispatchEvent(zoom);assert.equal(zoom.defaultPrevented,false);
 width=1100;p.scrollLeft=0;w.dispatchEvent(new w.Event('resize'));assert.equal(prev.disabled,true);assert.equal(next.disabled,true);
 width=320;d.getElementById('garage-catalog').hidden=false;await new Promise(r=>setTimeout(r,0));assert.equal(next.disabled,false,'opening Garage refreshes arrows after hidden layout');
 b.click();assert.equal(selected,1);
 const css=readFileSync('web/style.css','utf8');assert.match(css,/#garage-catalog\{min-width:0;grid-template-columns:minmax\(0,1fr\)/);assert.match(css,/#vehicle-picker\{min-width:0;max-width:100%;width:100%;touch-action:pan-x/);
 scroll.disconnect();p.scrollLeft=0;next.disabled=false;next.click();assert.equal(p.scrollLeft,0,'disposed handlers do not scroll');
 console.log('MANUFACTURER_SCROLL_OK bounded row, arrows and end states, wheel support, native horizontal gestures, resize/reopen and selection isolation');
}finally{scroll.disconnect();dom.window.close();}
