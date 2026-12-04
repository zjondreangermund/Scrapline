import assert from 'node:assert/strict';
import {initialCareer,CAREER_EVENTS,eventUnlocked,eventPayout} from '../web/careerCatalog.js';
import {availableStory,nextStory,advanceStory,storyLines} from '../web/careerStory.js';
import {careerAction,settleCareer} from '../multiplayer/careerEconomy.js';
let c=initialCareer();assert.equal(nextStory(c).id,'open-garage');assert.throws(()=>advanceStory(c,{scene:'road-to-legend'}));
c=advanceStory(c,{scene:'open-garage'});assert.equal(nextStory(c),null);c=careerAction(c,'starter',{car:'golf-mk1'});assert.equal(nextStory(c).id,'first-build');assert.throws(()=>advanceStory(c,{scene:'first-build',choice:'free-cr'}));c=advanceStory(c,{scene:'first-build',choice:'sleeper'});assert.equal(c.story.choice,'sleeper');assert.equal(advanceStory(c,{scene:'first-build',choice:'steady'}),c,'reading twice cannot change a locked story choice');
const events=CAREER_EVENTS.filter(e=>e.mode==='event');assert.equal(events.length,8);assert.equal(eventUnlocked(c,events[1]),false);let i=0;
for(const e of events){assert.equal(eventUnlocked(c,e),true,e.id+' progression unreachable');c=careerAction(c,'start',{event:e.id,car:c.starter},{id:()=>String(++i)});const before=c.credits;c=settleCareer(c,c.active.id,{won:true,own:12.345,opponent:13,vehicle:{started:true,engineHealth:100}});assert.equal(c.credits,before+e.reward);assert.equal(settleCareer(c,String(i),{}),c,'settlement idempotent');assert.equal(eventPayout(c,e).xp,0);assert.ok(eventPayout(c,e).reward<e.reward);}
assert.equal(c.xp,9500);assert.ok(availableStory(c).some(s=>s.id==='road-to-legend'));assert.match(storyLines(availableStory(c).find(s=>s.id==='coastal-invitation'),c).at(-1),/underestimated/);
// Essential repair recovery never grants spending cash; half of wins repays it.
c={...c,credits:0,repairDebt:0,builds:{...c.builds,[c.starter]:{...c.builds[c.starter],service:{motors:{stock:0},clutch:50}}}};
c=careerAction(c,'repair',{car:c.starter,part:'engine'});assert.equal(c.credits,0);assert.ok(c.repairDebt>0);const debt=c.repairDebt;c=careerAction(c,'start',{event:'rookie-shakedown',car:c.starter},{id:()=> 'repeat'});c=settleCareer(c,'repeat',{won:true,own:14,opponent:15,vehicle:{started:true,engineHealth:100}});assert.equal(c.repairDebt,debt-75);assert.equal(c.credits,75);assert.equal(c.xp,9500);assert.equal(c.results.at(-1).repeat,true);
console.log('CAREER_STORY_OK all eight events reachable, persistent story choices and wins, reduced repeat payouts, essential recovery and idempotent settlement');
