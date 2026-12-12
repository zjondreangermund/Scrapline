import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const html=readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
const bootstrap=readFileSync(new URL('../web/bootstrap.js',import.meta.url),'utf8');
const dom=new JSDOM(html,{url:'https://crank.example/',runScripts:'outside-only'});
const {window}=dom;
try{
 const script=[...window.document.scripts].find(s=>s.textContent.includes('window.crankStartup='));
 assert.ok(script,'standalone startup guard');
 window.eval(script.textContent);
 const panel=window.document.getElementById('cloud-startup'),retry=window.document.getElementById('cloud-startup-retry');
 assert.ok(!panel.hidden);
 window.crankStartup.fail(new Error('test module failure'));
 assert.ok(!retry.disabled);
 assert.match(window.document.getElementById('cloud-startup-message').textContent,/test module failure/);
 window.crankStartup.done();
 assert.ok(panel.hidden);
 assert.ok(html.indexOf('id="cloud-startup"')<html.indexOf('id="crank-bootstrap"'));
 assert.match(bootstrap,/await import\('\.\/cloudGarage\.js\?v=134'\)/);
 assert.ok(bootstrap.indexOf('await initializeCloudGarage()')<bootstrap.indexOf('await import(\'./app.js?v=134\')'));
 assert.ok(bootstrap.indexOf('await import(\'./app.js?v=134\')')<bootstrap.indexOf('status.done()'));
}finally{window.close();}
console.log('Startup recovery checks passed');
