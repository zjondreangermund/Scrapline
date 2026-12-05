import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';import {readFileSync} from 'node:fs';
const dom=new JSDOM(readFileSync('web/track-test/motorshow.html','utf8'),{url:'https://example.test/track-test/'+'a'.repeat(32)+'/motorshow.html'});
globalThis.Option=dom.window.Option;globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.devicePixelRatio=1;globalThis.ResizeObserver=class{observe(){}disconnect(){}};
dom.window.HTMLCanvasElement.prototype.getContext=()=>null;dom.window.HTMLMediaElement.prototype.pause=function(){};dom.window.HTMLMediaElement.prototype.load=function(){};
const file=p=>new URL('../'+p,import.meta.url).href;
const catalog='data:text/javascript,'+encodeURIComponent(readFileSync('web/track-test/motorshowCatalog.js','utf8').replace("'/vehicleCatalog.js'",JSON.stringify(file('web/vehicleCatalog.js'))));
let source=readFileSync('web/track-test/motorshow.js','utf8').replace("'./motorshowCatalog.js'",JSON.stringify(catalog)).replace("'/vehicles.js'",JSON.stringify(file('web/vehicles.js')));
source=source.replace(/from 'three';/g,`from '${file('node_modules/three/build/three.module.js')}';`).replace(/from 'three\/addons\/(.*?)';/g,(_,p)=>`from '${file('node_modules/three/examples/jsm/'+p)}';`);
const prior=console.error;try{console.error=()=>{};await import('data:text/javascript,'+encodeURIComponent(source));}finally{console.error=prior;}
const $=id=>document.getElementById(id),change=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new dom.window.Event('change'));};
assert.match($('status').textContent,/needs WebGL/);assert.equal($('vehicle-name').textContent,'Suzuki GSX-R750');assert.ok($('rotate').disabled);
change('vehicle','suzuki_hayabusa');assert.match($('audio').src,/hayabusa-recording\.mp3$/);assert.equal($('audio').hidden,false);assert.match($('audioStatus').textContent,/Real Suzuki/);
change('vehicle','yamaha_banshee_350');assert.equal($('audio').hasAttribute('src'),false);assert.equal($('audio').hidden,true);assert.match($('audioStatus').textContent,/still needed/);
change('vehicle','2015_yamaha_yzf-r6');assert.match($('audio').src,/yamaha-r6-recording\.mp3$/);
change('category','ATV');assert.equal($('vehicle').options.length,1);assert.equal($('vehicle').value,'yamaha_banshee_350');assert.equal($('audio').hasAttribute('src'),false);
change('category','All');assert.equal($('vehicle').options.length,49);
dom.window.dispatchEvent(new dom.window.Event('pagehide'));dom.window.close();console.log('MOTORSHOW_FALLBACK_OK selection, filters and per-vehicle audio survive unavailable WebGL; stale audio cleared');
