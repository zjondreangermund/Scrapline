import assert from 'node:assert/strict';
import {createMultiplayerPrize,applyMultiplayerPrize,multiplayerWinCredits} from '../web/multiplayerRewards.js';
import {serviceSetup,recordService,repairService,serviceCost} from '../web/workshopService.js';
const room='12345678-1234-1234-1234-123456789abc';
const finished={phase:'complete',reason:'Server-verified finish',race:1,winner:'a',distance:402.336,players:[{id:'a',config:{car:'golf-mk1'},finish:12,dnf:false},{id:'b',config:{car:'supra-mk4'},finish:13,dnf:false}]};
const prize=createMultiplayerPrize(finished,room);assert.equal(prize.credits,100);assert.equal(prize.playerId,'a');assert.equal(prize.car,'golf-mk1');
assert.equal(createMultiplayerPrize({...finished,distance:800},room).credits,150);
for(const patch of [{phase:'waiting'},{winner:null},{reason:'Opponent left or reconnection expired'},{players:[finished.players[0],{...finished.players[1],finish:null,dnf:true}]},{players:[finished.players[0]]}])assert.equal(createMultiplayerPrize({...finished,...patch},room),null);
let service=serviceSetup({});assert.equal(applyMultiplayerPrize(service,prize,'golf-mk1'),true);assert.equal(service.credits,600);
service=serviceSetup(JSON.parse(JSON.stringify(service)));assert.equal(applyMultiplayerPrize(service,prize,'golf-mk1'),false);assert.equal(service.credits,600);
assert.equal(applyMultiplayerPrize(service,prize,'supra-mk4'),false);assert.equal(applyMultiplayerPrize(service,{...prize,id:room+':2',credits:100000},'golf-mk1'),false);
const next=createMultiplayerPrize({...finished,race:2,distance:800},room);assert.notEqual(next.id,prize.id);assert.equal(applyMultiplayerPrize(service,next,'golf-mk1'),true);assert.equal(service.credits,750);
// Repairing and saving must preserve receipts, so reconnects cannot pay twice.
service.tyres=90;service=repairService(service,{},'tyres');assert.equal(service.credits,710);assert.equal(applyMultiplayerPrize(service,next,'golf-mk1'),false);
const repairBill=s=>['engine','clutch','gearbox','tyres'].reduce((n,p)=>n+serviceCost(s,{},p),0);
const clean=recordService(serviceSetup({}),{},{engineHealth:100,launchKind:'perfect',tyreHeat:35,stats:{shifts:[]}},{driven:true});const cleanBill=repairBill(clean);assert.ok(cleanBill>=2&&cleanBill<=5);
const rough=recordService(serviceSetup({}),{},{engineHealth:100,launchKind:'spin',tyreHeat:70,stats:{shifts:Array.from({length:5},()=>({quality:'late'}))}},{driven:true});const roughBill=repairBill(rough);assert.ok(roughBill>cleanBill*10&&roughBill<100);
const hot=recordService(serviceSetup({}),{},{engineHealth:80,enginePeakHeat:120,engineAbuseTime:0,serviceTurbocharged:true});assert.equal(serviceCost(hot,{},'engine'),520);assert.equal(Math.ceil(520/multiplayerWinCredits(402.336)),6);
console.log('MULTIPLAYER_REWARDS_OK winner only, both finishes, 100/150 CR, rematches, reload/repair deduplication, car-specific balance; repair costs:',{cleanBill,roughBill,overheatedEngine:520});
// Exercise the browser result path: receipt on arrival, winner-only result text,
// repeated snapshots, a restored controller, and no reward for the rival.
const {JSDOM}=await import('jsdom'),{FriendRaces}=await import('../web/friendRaces.js');
const dom=new JSDOM('<div id="friend-panel" hidden></div><p id="race-reward" hidden></p><div id="race-time-slip"></div><div id="result"><b data-result-title></b><i data-result-player></i><i data-result-ai></i></div>');globalThis.document=dom.window.document;
try{
 let wallet=serviceSetup({}),calls=0;
 const makeController=id=>Object.assign(Object.create(FriendRaces.prototype),{session:{room:{sessionId:id},dropped:false},race:{ui:{result:document.getElementById('result')},audio:{stop(){}}},active:false,prepareFailed:true,onPrize:p=>{calls++;applyMultiplayerPrize(wallet,p,'golf-mk1');}});
 const browser=makeController('a'),s={...finished,prize};browser.receive(s);browser.receive(s);assert.equal(calls,1);assert.equal(wallet.credits,600);
 browser.showResult(s,s.players[0],s.players[1],browser.session.room);assert.equal(document.getElementById('race-reward').hidden,false);assert.match(document.getElementById('race-reward').textContent,/\+100 CR/);
 const restored=makeController('a');restored.receive(s);assert.equal(wallet.credits,600);
 const rival=makeController('b');rival.receive(s);assert.equal(calls,2);rival.showResult(s,s.players[1],s.players[0],rival.session.room);assert.equal(document.getElementById('race-reward').hidden,true);
}finally{delete globalThis.document;dom.window.close();}
console.log('MULTIPLAYER_REWARD_UI_OK arrival, winner-only display, duplicate snapshots and restored-controller balance');
