// Calendar periods and reward definitions are shared for display. Only the
// server records race statistics and authorizes claims.
export const CHALLENGE_ZONE='Africa/Windhoek';
const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:CHALLENGE_ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const parts=time=>Object.fromEntries(formatter.formatToParts(new Date(time)).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
function midnight(y,m,d){const target=Date.UTC(y,m-1,d);let at=target;for(let i=0;i<3;i++){const p=parts(at);at+=target-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);}return at;}
function dateKey(time){const p=parts(time);return [p.year,String(p.month).padStart(2,'0'),String(p.day).padStart(2,'0')].join('-');}
export function challengePeriods(now=Date.now()){
 const p=parts(now),day=Date.UTC(p.year,p.month-1,p.day),weekday=(new Date(day).getUTCDay()+6)%7,monday=new Date(day-weekday*86400000),tomorrow=new Date(day+86400000),nextMonday=new Date(day+(7-weekday)*86400000);
 return {daily:{id:'day:'+dateKey(now),resetAt:midnight(tomorrow.getUTCFullYear(),tomorrow.getUTCMonth()+1,tomorrow.getUTCDate())},weekly:{id:'week:'+monday.toISOString().slice(0,10),resetAt:midnight(nextMonday.getUTCFullYear(),nextMonday.getUTCMonth()+1,nextMonday.getUTCDate())}};
}
const daily=[
 {id:'two-finishes',name:'Back to the Strip',description:'Finish 2 verified Career races.',metric:'finishes',target:2,reward:300},
 {id:'daily-win',name:'Make It Count',description:'Win a verified Career race.',metric:'wins',target:1,reward:400},
 {id:'clean-launch',name:'Off the Line',description:'Finish a Career race with a perfect launch.',metric:'perfectLaunches',target:1,reward:300}
];
const weekly=[
 {id:'weekly-finishes',name:'Seat Time',description:'Finish 12 verified Career races.',metric:'finishes',target:12,reward:1800},
 {id:'weekly-wins',name:'Winning Form',description:'Win 7 verified Career races.',metric:'wins',target:7,reward:2400},
 {id:'shift-craft',name:'Shift Craft',description:'Make 20 perfect shifts in completed Career races.',metric:'perfectShifts',target:20,reward:1500}
];
export const CHALLENGE_DEFINITIONS=Object.freeze({daily:Object.freeze(daily.map(Object.freeze)),weekly:Object.freeze(weekly.map(Object.freeze))});
export function challengeBoard(c,now=Date.now()){
 const periods=challengePeriods(now);return Object.fromEntries(Object.entries(periods).map(([type,period])=>{const stored=c.challenges?.[type],state=stored?.id===period.id?stored:{id:period.id,counts:{},claimed:[]};return [type,{...period,cards:CHALLENGE_DEFINITIONS[type].map(d=>({...d,progress:Math.min(d.target,state.counts?.[d.metric]||0),claimed:(state.claimed||[]).includes(d.id)}))}];}));
}
export function recordChallengeRace(c,receipt,vehicle,now=Date.now()){
 // Finished distance and launch/shift qualities were measured by the live room.
 if(receipt.own==null||!vehicle?.stats?.finished)return c.challenges||{};
 const periods=challengePeriods(now),values={finishes:1,wins:receipt.won?1:0,perfectLaunches:vehicle.stats.launch==='perfect'?1:0,perfectShifts:(vehicle.stats.shifts||[]).filter(s=>s.quality==='perfect').length},next={};
 for(const [type,p] of Object.entries(periods)){const previous=c.challenges?.[type],s=previous?.id===p.id?previous:{id:p.id,counts:{},claimed:[],runs:[]};if((s.runs||[]).includes(receipt.id)){next[type]=s;continue;}const counts={...s.counts};for(const [metric,value] of Object.entries(values))counts[metric]=Math.min(100000,(counts[metric]||0)+value);next[type]={id:p.id,counts,claimed:[...s.claimed||[]],runs:[...s.runs||[],receipt.id].slice(-500)};}
 return next;
}
export function claimChallenge(c,input,now=Date.now()){
 const type=input.type;if(!Object.hasOwn(CHALLENGE_DEFINITIONS,type))throw Error('Choose a daily or weekly challenge.');const period=challengeBoard(c,now)[type],card=period.cards.find(d=>d.id===input.challenge);if(!card||input.period!==period.id)throw Error('This challenge has reset. Refresh Challenges.');if(card.claimed)return c;if(card.progress<card.target)throw Error('Finish the challenge before claiming its reward.');
 const repaid=Math.min(c.repairDebt||0,Math.floor(card.reward*.5)),state=c.challenges[type];return {...c,revision:c.revision+1,credits:Math.min(10000000,c.credits+card.reward-repaid),repairDebt:Math.max(0,(c.repairDebt||0)-repaid),challenges:{...c.challenges,[type]:{...state,claimed:[...state.claimed,card.id]}},challengeClaims:Math.min(1000000,(c.challengeClaims||0)+1)};
}
