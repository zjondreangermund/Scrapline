import {careerWins} from './careerCatalog.js';

// Authored story beats. Eligibility comes from server-owned purchases and wins.
// Choices change later dialogue; racing, repairs and rewards stay measurable.
export const STORY_CHARACTERS=Object.freeze({
 mara:{portrait:0,name:'Mara',role:'Mechanic · The Workshop',initials:'MA'},
 rook:{portrait:1,name:'Rook',role:'Local racer',initials:'RO'},
 sparky:{portrait:2,name:'Sparky',role:'Rival turned friend',initials:'SP'},
 vex:{portrait:3,name:'Vex',role:'Coastal organiser',initials:'VX'},
 ghost:{portrait:4,name:'Ghost',role:'Salt Flats regular',initials:'GH'},
 phantom:{portrait:5,name:'Phantom',role:'Ironline champion',initials:'PH'}
});
export const STORY_SCENES=Object.freeze([
 {id:'open-garage',chapter:1,title:'A key and a chance',speaker:'mara',when:c=>!c.starter,
  lines:['The workshop shutter rattles open before sunrise. Mara drops a worn set of keys on the bench.',
   '“Fifteen thousand credits. That is your whole budget. Buy something you can keep running. Fast means nothing if it never makes the next start.”',
   'Outside, a white Golf rolls past. Rook slows long enough to point towards Red Ridge. Your first invitation is waiting.']},
 {id:'first-build',chapter:1,title:'Make it yours',speaker:'mara',when:c=>!!c.starter,
  lines:['Your first car takes its place under the workshop lights. There are faster cars outside. This one is yours.',
   '“Tell me what we are building,” Mara says. “A car that earns its way up, or the one nobody sees coming?”'],
  choices:[{id:'steady',label:'We earn every step.'},{id:'sleeper',label:'Let them underestimate us.'}]},
 {id:'first-light',chapter:1,title:'The first name on the board',speaker:'rook',win:'rookie-shakedown',
  lines:['Rook studies the time slip, then offers a handshake.',
   '“Clean run. Sparky will want a go now. She shifts like she is arguing with the gearbox. Do not let that rush your launch.”',
   'Back at the workshop, Mara pins your first result above the bench. There is room for more.']},
 {id:'setback',chapter:1,title:'Back under the lights',speaker:'mara',when:c=>(c.results||[]).some(r=>!r.won),
  lines:['The workshop is quiet when you return. Mara leaves the time slip beside the tools.',
   '“A loss tells us where to look. Check your launch, shifts, gearing and condition. Fix the weak part before buying the loud part.”',
   'The invitation stays open. Free practice costs no entry fee. Come back when you and the car are ready.']},
 {id:'sparky-respect',chapter:1,title:'A rival in your corner',speaker:'sparky',win:'rookie-rival',
  lines:['Sparky catches you at the exit, grinning despite the result.',
   '“Fine. You can drive. Diesel runs the Rookie Cup final. Beat him and Vex might actually read your message.”',
   'She sends a photo of the Coastal grandstands. For the first time, Red Ridge feels like a beginning.']},
 {id:'coastal-invitation',chapter:2,title:'Beyond your home strip',speaker:'vex',win:'red-ridge-cup',
  lines:['A new message arrives before the engine has cooled.',
   '“Vex. Coastal Circuit. Diesel sent your slip. There is a place for you on the next card, if you can repeat it away from home.”',
   'Mara takes down the old transport map above the bench and marks the coast. “One track down. Keep enough in the wallet to get home.”']},
 {id:'vex-respect',chapter:2,title:'Word travels',speaker:'vex',win:'coastal-rival',
  lines:['The Coastal crowd stays at the fence after your run. Vex checks the timing screen twice.',
   '“You brought the pace with you. Redline is next. His Golf looks ordinary until the bonnet goes up.”',
   'Sparky’s message appears a moment later: “Do not race his reputation. Race the lights.”']},
 {id:'horizon-invitation',chapter:3,title:'A longer road',speaker:'ghost',win:'coastal-cup',
  lines:['Redline closes his bonnet and nods. There is nothing left to argue about on the slip.',
   'Ghost’s invitation is shorter: “Salt Flats. Eight hundred metres. Bring more than a good launch.”',
   'Mara rolls the ratio chart across the bench. “Now we find out what the car does after the easy part.”']},
 {id:'ghost-respect',chapter:3,title:'Nothing left to hide',speaker:'ghost',win:'salt-flats-speed',
  lines:['The heat hangs above the strip long after the finish. Ghost walks over without his helmet.',
   '“Most people build for the first half. You finished the whole thing. Apex has the Ironline invitation. He does not hand it over.”',
   'Your car is dusty, hot and still yours. One more run stands between the workshop and the biggest stage.']},
 {id:'ironline-invitation',chapter:4,title:'Your name on the card',speaker:'sparky',win:'salt-flats-cup',
  lines:['Sparky calls before you reach the workshop.',
   '“Look at the entry list. Ironline. Your name is there. Phantom is there too.”',
   'Mara checks the car in silence, then places the first worn keys beside your latest slip. “Same driver. Same work. Bigger stands.”']},
 {id:'road-to-legend',chapter:4,title:'The car you brought',speaker:'phantom',win:'elite-cup',
  lines:['Phantom finds you behind the stands after the final. The timing board still carries your name.',
   '“I remember my first car,” he says. “Keep the keys. You will forget the numbers before you forget how you got here.”',
   'Back home, the workshop shutter rattles open again. Mara has cleared a space on the wall. Sparky is already asking for a rematch.']}
]);
export function availableStory(c){const wins=careerWins(c);return STORY_SCENES.filter(s=>(c.story?.seen||[]).includes(s.id)||(s.win?!!wins[s.win]:s.when(c)));}
export function nextStory(c){return availableStory(c).find(s=>!(c.story?.seen||[]).includes(s.id))||null;}
export function storyLines(scene,c){const lines=[...scene.lines];if(scene.id==='coastal-invitation'&&c.story?.choice==='sleeper')lines.push('Mara smiles. “They underestimated us once. Let the car keep speaking.”');if(scene.id==='road-to-legend'&&c.story?.choice==='steady')lines.push('Mara taps the first slip. “Every step. Just like you said.”');return lines;}
export function advanceStory(c,input){const scene=availableStory(c).find(s=>s.id===input.scene);if(!scene)throw Error('This story has not happened yet.');const seen=c.story?.seen||[];if(seen.includes(scene.id))return c;const choices=scene.choices||[];if(choices.length&&!choices.some(v=>v.id===input.choice))throw Error('Choose your reply.');return {...c,revision:c.revision+1,story:{...c.story,seen:[...seen,scene.id],...(choices.length?{choice:input.choice}:{})}};}
