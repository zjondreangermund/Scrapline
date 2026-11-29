import assert from 'node:assert/strict';
import {RaceAudio} from '../web/raceAudio.js';
const messages=[];class Channel{constructor(name){this.name=name}postMessage(v){messages.push(v)}}
globalThis.window={BroadcastChannel:Channel,AudioContext:class{}};globalThis.document={hidden:false};
const audio=new RaceAudio();let suspended=0,resumed=0,scheduled=0,lastGain=1;
audio.ctx={currentTime:2,suspend(){suspended++;return Promise.resolve()},resume(){resumed++;return Promise.resolve()}};
audio.osc={frequency:{setTargetAtTime(){scheduled++}}};audio.gain={gain:{setTargetAtTime(v){lastGain=v;scheduled++}}};
audio.setPageActive(false);assert.equal(suspended,1);assert.equal(lastGain,0);const count=scheduled;audio.tick(6500,1,true,40);assert.equal(scheduled,count,'Background audio restarted/scheduled work');
audio.setPageActive(true);assert.equal(resumed,1);assert.equal(messages.at(-1).type,'claim');
audio.ownerChannel.onmessage({data:{type:'claim'}});assert.equal(audio.pageActive,false);assert.equal(suspended,2,'Another game tab did not silence this one');
audio.unlock();assert.equal(audio.pageActive,true);assert.ok(resumed>=2);assert.equal(messages.at(-1).type,'claim');
document.hidden=true;audio.setPageActive(false);const before=resumed;audio.unlock();assert.equal(resumed,before,'Hidden tab reclaimed audio');
console.log('SCRAPLINE_AUDIO_LIFECYCLE_OK: hidden/unfocused pause, suspended-context work suppression, one-tab ownership and gesture resume');
