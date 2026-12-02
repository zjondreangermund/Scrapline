import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {createWorkshop} from '../web/workshop.js';
import {WHEEL_STYLES} from '../web/wheelStyles.js';
import {ENGINE_PARTS} from '../web/engineUpgrades.js';
const dom=new JSDOM(readFileSync('web/index.html','utf8')),d=dom.window.document;
function options(id,items){const el=d.getElementById(id);for(const [id,label] of items){const o=d.createElement('option');o.value=id;o.textContent=label;el.append(o);}return el;}
const rim=options('rim-style',WHEEL_STYLES.map(s=>[s.id,s.name]));for(const [k,{options:o}] of Object.entries(ENGINE_PARTS))options('engine-'+k,o);
let changed=0;rim.addEventListener('change',()=>changed++);const ui=createWorkshop(d);assert.equal(d.querySelectorAll('[data-category=wheels] .part-card').length,WHEEL_STYLES.length);const choice=d.querySelector('[data-category=wheels] .part-card[data-part=classic-mesh]');choice.click();assert.equal(rim.value,'classic-mesh');assert.equal(changed,1);assert.equal(choice.getAttribute('aria-pressed'),'true');assert.ok(choice.querySelector('img').src.startsWith('data:image/svg+xml'));ui.select('engine');assert.equal(d.querySelector('[data-category=wheels]').hidden,true);assert.equal(d.querySelector('[data-category=engine]').hidden,false);assert.equal(d.querySelectorAll('[data-category=engine] .part-card').length,Object.keys(ENGINE_PARTS).length*3+4);ui.select('paint');assert.ok(d.querySelector('[data-category=paint] #airbrush-open'));assert.ok(d.getElementById('stock-reset'));dom.window.close();console.log('WORKSHOP_OK visual rows, category navigation, live existing fit events and airbrush preserved');
