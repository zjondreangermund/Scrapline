import {STARTER_CARS,CAREER_REGIONS,CAREER_EVENTS,careerRank,eventUnlocked,eventPayout,careerWins} from './careerCatalog.js';
import {STORY_CHARACTERS,availableStory,nextStory,storyLines} from './careerStory.js';
import {DEALER,PART_PRICES,SWAP_PRICES,GEARBOX_PRICES} from './careerShop.js';
import {ENGINE_PARTS,ENGINE_SWAPS} from './engineUpgrades.js';
import {tuneVehicle} from './racePhysics.js';
import {GEARBOX_OPTIONS,vehicleProfile} from './vehicles.js';
import {TUNING_PARTS,tuningSetup} from './raceTuning.js';
import {SERVICE_PARTS,serviceCost,partHealth,serviceHealth} from './workshopService.js';
import {garageRequest} from './cloudGarage.js';
const money=n=>Math.round(n).toLocaleString('en-NA')+' CR';
export class CareerUI{
 constructor({doc=document,request=garageRequest,onPractice=()=>{},selectCar=async()=>{},onEvent=async()=>{},onClose=()=>{}}){
  Object.assign(this,{doc,request,onPractice,selectCar,onEvent,onClose,career:null,busy:false,epoch:0,tab:'events'});this.$=id=>doc.getElementById(id);
  this.$('career-close').onclick=()=>this.close();this.$('career-refresh').onclick=()=>this.refresh();this.$('career-use-starter').onclick=()=>this.useStarter();this.$('career-quick-race').onclick=()=>this.practice(null);
  for(const b of doc.querySelectorAll('[data-career-tab]'))b.onclick=()=>{this.tab=b.dataset.careerTab;this.render();this.$('career-panel').scrollTop=0;};
  this.$('career-car').onchange=e=>{this.car=e.target.value;this.render();};
 }
 close(){this.epoch++;this.$('career-panel').hidden=true;this.onClose();}
 async open(){this.tab='events';this.$('career-panel').hidden=false;this.$('career-panel').scrollTop=0;await this.refresh();}
 notice(text){this.$('career-status').textContent=text;}
 async refresh(){if(this.busy)return;const epoch=++this.epoch;this.notice('Loading your career…');try{const {career}=await this.request('/api/garage/career');if(epoch!==this.epoch)return;this.career=career;this.render();this.notice(career.active?'Event in progress. Resume it or return to the workshop.':'Career saved online.');this.offerStory();}catch(e){if(epoch===this.epoch)this.notice(e.message);}}
 button(text,fn,disabled=false){const b=this.doc.createElement('button');b.type='button';b.textContent=text;b.disabled=disabled||this.busy;b.onclick=fn;return b;}
 line(parent,title,detail){const row=this.doc.createElement('article');row.className='career-entry';const h=this.doc.createElement('b'),p=this.doc.createElement('small');h.textContent=title;p.textContent=detail;row.append(h,p);parent.append(row);return row;}
 async action(action,body={},after){if(this.busy||!this.career)return;this.busy=true;this.render();try{const result=await this.request('/api/garage/career/'+action,{method:'POST',body:{...body,revision:this.career.revision}});this.career=result.career;if(result.conflict){this.notice('Career changed on another device. Review it and try again.');return;}this.notice('Career saved online.');if(after)await after();}catch(e){this.notice(e.message);}finally{this.busy=false;this.render();if(action==='starter')this.offerStory(true);}}
 render(){
  const c=this.career;if(!c)return;const owned=STARTER_CARS.find(v=>v.id===c.starter),locked=!!c.active;
  if(!c.owned.includes(this.car))this.car=c.starter;const picker=this.$('career-car');picker.replaceChildren();
  for(const id of c.owned){const o=this.doc.createElement('option');o.value=id;o.textContent=DEALER.find(v=>v.id===id)?.name||id;picker.append(o);}picker.value=this.car||'';picker.disabled=this.busy||locked;picker.hidden=!c.starter;
  this.$('career-balance').textContent=money(c.credits);this.$('career-rank').textContent=careerRank(c.xp).rank;this.$('career-xp').textContent=c.xp+' XP';this.$('career-debt').textContent=c.repairDebt?'Workshop tab: '+money(c.repairDebt)+' · half of race winnings repays it.':'';
  this.$('career-starter-title').textContent=owned?'Your career garage':'Choose your first career car';this.$('career-use-starter').hidden=!owned;this.$('career-use-starter').disabled=this.busy||locked;
  this.$('career-refresh').disabled=this.busy;this.$('career-quick-race').disabled=this.busy||locked;
  const starters=this.$('career-starters');starters.replaceChildren();if(!owned)for(const car of STARTER_CARS){const row=this.line(starters,car.name,car.description);row.append(this.button('BUY · '+money(car.price),()=>this.buy(car),car.price>c.credits));}
  for(const b of this.doc.querySelectorAll('[data-career-tab]'))b.setAttribute('aria-pressed',String(this.tab===b.dataset.careerTab));
  for(const id of ['events','workshop','dealer','journal'])this.$('career-'+id+'-view').hidden=this.tab!==id;
  this.renderEvents(c);this.renderWorkshop(c,locked);this.renderDealer(c,locked);this.renderJournal(c);
  const active=this.$('career-active');active.replaceChildren();active.hidden=!locked;if(locked){const e=CAREER_EVENTS.find(e=>e.id===c.active.event),row=this.line(active,e?.name||'Active event','Entry paid · progress saved. Leaving a race counts as a loss.');row.append(this.button('RESUME EVENT',()=>this.resume()),this.button('ABANDON ENTRY',()=>this.action('cancel',{id:c.active.id})));}
  const next=nextStory(c);this.$('career-story-prompt').textContent=next?'New message · '+next.title:'Road to Legend · '+Object.keys(careerWins(c)).length+' / 8 events won';this.$('career-story-open').onclick=()=>this.offerStory(true);this.$('career-story-open').hidden=!next;
 }
 renderEvents(c){const root=this.$('career-regions');root.replaceChildren();const wins=careerWins(c);
  for(const r of CAREER_REGIONS){const row=this.line(root,r.name,r.rank+' · '+r.xp+' XP');for(const e of CAREER_EVENTS.filter(e=>e.region===r.id)){const p=eventPayout(c,e),unlocked=e.mode==='practice'||eventUnlocked(c,e),needs=e.requires&&!wins[e.requires]?CAREER_EVENTS.find(v=>v.id===e.requires)?.name:null;
   const detail=e.mode==='practice'?'Free practice · current free-play build':e.description+' · '+money(e.entry)+' entry · '+money(p.reward)+' win'+(p.xp?' · '+p.xp+' XP':'')+(p.repeat?' · repeat payout':'');
   const sub=this.line(row,(wins[e.id]?'✓ ':'')+e.name+' · '+Math.round(e.distance)+' m',detail);
   if(!unlocked)this.line(sub,'Locked',needs?'Win '+needs:'Reach '+r.xp+' XP and buy a starter.');
   sub.append(this.button(e.mode==='practice'?'PRACTICE':unlocked?'RACE · '+money(e.entry):'LOCKED',()=>e.mode==='practice'?this.practice(e):this.play(e),!!c.active||!unlocked||e.mode!=='practice'&&c.credits<e.entry));
  }}
 }
 renderWorkshop(c,locked){const root=this.$('career-workshop');root.replaceChildren();if(!this.car){this.line(root,'Your first build','Choose a starter to open the workshop.');return;}const b=c.builds?.[this.car],disabled=locked||!b;if(!b)return;
  this.line(root,DEALER.find(v=>v.id===this.car)?.name||this.car,'Engine condition '+Math.round(serviceHealth(b.service,b.mods))+'% · upgrades apply only to this career car.');
  const repairs=this.line(root,'Service bay','Fix wear before your next event. Essential repairs can use a workshop tab.');
  for(const [part,spec] of Object.entries(SERVICE_PARTS)){const n=serviceCost(b.service,b.mods,part);if(!n)continue;const recovery=['clutch','gearbox','tyres'].includes(part)||part==='engine'&&serviceHealth(b.service,b.mods)<=0;const owed=Math.max(0,n-c.credits),row=this.line(repairs,spec.label,Math.round(partHealth(b.service,b.mods,part))+'% condition'+(owed&&recovery?' · '+money(owed)+' goes on your workshop tab':''));row.append(this.button('REPAIR · '+money(n),()=>this.action('repair',{car:this.car,part}),disabled||owed>0&&(!recovery||(c.repairDebt||0)+owed>15000)));}
  for(const [part,n] of Object.entries(PART_PRICES)){const current=b.mods[part]||'stock',row=this.line(root,ENGINE_PARTS[part]?.name||part,'Installed: '+current);for(const variant of ['sport','race'])if(current!==variant&&current!=='race')row.append(this.button(variant.toUpperCase()+' · '+money(n*(variant==='race'?2:1)),()=>this.action('part',{car:this.car,part,variant}),disabled||c.credits<n*(variant==='race'?2:1)));}
  for(const [swap,n] of Object.entries(SWAP_PRICES)){const row=this.line(root,ENGINE_SWAPS[swap]?.name||swap,'Engine swap · unlocks at 1,000 XP');row.append(this.button(b.mods.swap===swap?'INSTALLED':'SWAP · '+money(n),()=>this.action('swap',{car:this.car,swap}),disabled||c.xp<1000||c.credits<n||b.mods.swap===swap));}
  const gear=this.line(root,'Gearbox','Installed: '+b.gearbox);for(const [gearbox,n] of Object.entries(GEARBOX_PRICES))gear.append(this.button((GEARBOX_OPTIONS[gearbox]?.label||gearbox)+' · '+money(n),()=>this.action('gearbox',{car:this.car,gearbox}),disabled||b.gearbox===gearbox||c.credits<n));
  const tune=this.line(root,'Tuning','Adjust the owned career build. Changes use the same physics as racing.');const form=this.doc.createElement('form'),inputs={};
  for(const [key,axis] of Object.entries(TUNING_PARTS)){const label=this.doc.createElement('label');label.textContent=axis.name;const input=this.doc.createElement('input');input.type='range';input.min='0';input.max='10000';input.step='100';input.value=String(b.tuning[key]??5000);input.setAttribute('aria-label',axis.name);input.disabled=disabled||this.busy;inputs[key]=input;label.append(input);form.append(label);}
  const gears=this.doc.createElement('fieldset'),ratios=[];const legend=this.doc.createElement('legend');legend.textContent='Gear ratios · short ← factory → long';gears.append(legend);for(let i=0;i<tuneVehicle(vehicleProfile(this.car,b.mods,b.gearbox).drivetrain).gears.length-1;i++){const label=this.doc.createElement('label');label.textContent='Gear '+(i+1);const input=this.doc.createElement('input');input.type='range';input.min='0';input.max='10000';input.step='100';input.value=String(b.tuning.gearRatios?.[i]??5000);input.disabled=disabled||this.busy;ratios.push(input);label.append(input);gears.append(label);}form.append(gears);
  form.append(this.button('SAVE TUNE',()=>{const tuning={...tuningSetup(b.tuning)};for(const [key,input] of Object.entries(inputs))tuning[key]=Number(input.value);tuning.gearRatios=tuning.gearRatios.map((v,i)=>ratios[i]?Number(ratios[i].value):v);this.action('tune',{car:this.car,tuning});},disabled));form.onsubmit=e=>e.preventDefault();tune.append(form);
 }
 renderDealer(c,locked){const root=this.$('career-dealer');root.replaceChildren();for(const car of DEALER){const owned=c.owned.includes(car.id),row=this.line(root,car.name,owned?'Owned':money(car.price)+' · '+car.xp+' XP');row.append(this.button(owned?'OWNED':'BUY · '+money(car.price),()=>this.action('buy-car',{car:car.id}),locked||owned||!c.starter||c.xp<car.xp||c.credits<car.price));}}
 renderJournal(c){const root=this.$('career-journal');root.replaceChildren();for(const scene of availableStory(c)){const row=this.line(root,scene.title,'Chapter '+scene.chapter+' · '+STORY_CHARACTERS[scene.speaker].name);row.append(this.button('READ',()=>this.showStory(scene,true)));}for(const receipt of [...c.results||[]].reverse().slice(0,10))this.line(root,(receipt.won?'WIN':'LOSS')+' · '+(CAREER_EVENTS.find(e=>e.id===receipt.event)?.name||receipt.event),(receipt.own==null?'DNF':receipt.own.toFixed(3)+' s')+' · '+money(receipt.reward)+' · '+receipt.xp+' XP');}
 offerStory(force=false){if(!this.career||this.career.active||this.$('career-panel').hidden)return;const scene=nextStory(this.career);if(scene&&(force||this.storyOffered!==scene.id)){this.storyOffered=scene.id;this.showStory(scene);}}
 showStory(scene,replay=false){const box=this.$('career-story');box.replaceChildren();box.hidden=false;const ch=STORY_CHARACTERS[scene.speaker],head=this.doc.createElement('div');head.className='career-story-heading';head.textContent='CHAPTER '+scene.chapter+' · '+ch.name+' / '+ch.role;box.append(head);const title=this.doc.createElement('h3');title.textContent=scene.title;box.append(title);for(const line of storyLines(scene,this.career)){const p=this.doc.createElement('p');p.textContent=line;box.append(p);}const close=()=>{box.hidden=true;this.$('career-story-open')?.focus();};
  if(replay){box.append(this.button('CLOSE',close));return;}
  const acknowledge=choice=>this.action('story',{scene:scene.id,...(choice?{choice}:{})},close);
  if(scene.choices)for(const choice of scene.choices)box.append(this.button(choice.label,()=>acknowledge(choice.id)));else box.append(this.button('CONTINUE',()=>acknowledge()));
  box.append(this.button('SKIP SCENE',()=>acknowledge(scene.choices?.[0].id)));box.tabIndex=-1;box.focus();
 }
 buy(car){return this.action('starter',{car:car.id});}
 async play(event){if(this.busy)return;await this.action('start',{event:event.id,car:this.car},async()=>{this.close();try{await this.onEvent(this.career.active);}catch(e){this.$('career-panel').hidden=false;throw e;}});}
 async resume(){if(this.busy||!this.career?.active)return;this.close();try{await this.onEvent(this.career.active);}catch(e){this.$('career-panel').hidden=false;this.notice(e.message);}}
 async useStarter(){if(this.busy||!this.car)return;try{await this.selectCar(this.car);this.close();}catch(e){this.notice(e.message);}}
 practice(event){if(this.busy||this.career?.active)return;this.close();this.onPractice(event?.distance);}
}
