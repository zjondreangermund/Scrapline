// Initial economy values are game balancing, not real prices.
export const STARTING_CREDITS=15000;
export const STARTER_CARS=Object.freeze([
 {id:'golf-mk1',name:'VW Golf Mk1',price:5500,description:'Lightweight front-wheel-drive platform.'},
 {id:'honda-ek9-1998',name:'Honda Civic EK9',price:7500,description:'High-revving naturally aspirated starter.'},
 {id:'ford-fiesta-st-2014',name:'Ford Fiesta ST',price:8500,description:'Compact turbocharged hatchback.'},
 {id:'toyota-runx-2001',name:'Toyota RunX',price:6500,description:'Affordable all-round street build.'},
 {id:'bmw-e36',name:'BMW E36',price:9500,description:'Rear-wheel-drive project car.'}
].map(Object.freeze));
export const CAREER_REGIONS=Object.freeze([
 {id:'red-ridge',name:'Red Ridge Raceway',rank:'Street Rookie',xp:0,description:'Learn the launch and shift timing on a closed industrial strip.'},
 {id:'coastal-circuit',name:'Coastal Circuit',rank:'Underground Racer',xp:1000,description:'Coastal challenges and modified opponents.'},
 {id:'salt-flats',name:'Salt Flats Dragway',rank:'Pro Street',xp:3500,description:'Long-distance builds and speed challenges.'},
 {id:'ironline',name:'Ironline Motorsports Park',rank:'Elite Drag Racer',xp:8000,description:'Professional elimination championships.'}
].map(Object.freeze));
export const CAREER_EVENTS=Object.freeze([
 {id:'rookie-quarter',region:'red-ridge',name:'Quarter-mile practice',distance:402.336,mode:'practice',entry:0,reward:0,xp:0,description:'Free practice using your current garage build.'},
 {id:'rookie-long',region:'red-ridge',name:'Test & Tune',distance:800,mode:'practice',entry:0,reward:0,xp:0,description:'Free 800 m practice using your current garage build.'},
 {id:'rookie-shakedown',region:'red-ridge',name:'First Light',distance:402.336,mode:'event',rival:'rook',entry:0,reward:300,xp:150,description:'Your first invitation. Beat Rook with your owned career car.'},
 {id:'rookie-rival',region:'red-ridge',name:'Sparky’s Challenge',distance:402.336,mode:'event',rival:'sparky',requires:'rookie-shakedown',entry:75,reward:700,xp:350,description:'Sparky has heard about your first run. Bring a clean launch.'},
 {id:'red-ridge-cup',region:'red-ridge',name:'Red Ridge Rookie Cup',distance:402.336,mode:'event',rival:'diesel',requires:'rookie-rival',entry:150,reward:1800,xp:500,description:'The local final. Diesel guards the invitation to Coastal.'},
 {id:'coastal-rival',region:'coastal-circuit',name:'Coastal Rival',distance:402.336,mode:'event',rival:'vex',requires:'red-ridge-cup',entry:300,reward:3000,xp:1000,description:'Vex wants proof that your home-track win travels.'},
 {id:'coastal-cup',region:'coastal-circuit',name:'Coastal Night Final',distance:402.336,mode:'event',rival:'redline',requires:'coastal-rival',entry:450,reward:5000,xp:1500,description:'Redline’s sleeper is the last obstacle before Salt Flats.'},
 {id:'salt-flats-speed',region:'salt-flats',name:'Salt Flats Speed Trial',distance:800,mode:'event',rival:'ghost',requires:'coastal-cup',entry:600,reward:8500,xp:2000,description:'Ghost tests your long gearing across 800 metres.'},
 {id:'salt-flats-cup',region:'salt-flats',name:'Horizon Run',distance:800,mode:'event',rival:'apex',requires:'salt-flats-speed',entry:900,reward:14000,xp:2500,description:'Outrun Apex to earn your Ironline invitation.'},
 {id:'elite-cup',region:'ironline',name:'Ironline Championship',distance:800,mode:'event',rival:'phantom',requires:'salt-flats-cup',entry:1500,reward:25000,xp:1500,description:'One final race against Phantom. Bring the car you built.'}
].map(Object.freeze));
export function careerWins(c){return {...Object.fromEntries((c.results||[]).filter(r=>r.won).map(r=>[r.event,true])),...c.wins};}
export function eventUnlocked(c,e){const region=CAREER_REGIONS.find(r=>r.id===e.region);return !!c.starter&&!!region&&c.xp>=region.xp&&(!e.requires||!!careerWins(c)[e.requires]);}
export function eventPayout(c,e){const repeat=!!careerWins(c)[e.id];return {reward:repeat?Math.max(150,Math.round(e.reward*.30)):e.reward,xp:repeat?0:e.xp,repeat};}
export function initialCareer(){return {version:1,credits:STARTING_CREDITS,xp:0,owned:[],starter:null,revision:0};}
export function careerRank(xp){return [...CAREER_REGIONS].reverse().find(r=>xp>=r.xp)||CAREER_REGIONS[0];}
export function buyStarter(career,id){if(career.starter)throw Error('Your career starter is already selected.');const car=STARTER_CARS.find(c=>c.id===id);if(!car)throw Error('Choose an available starter car.');if(career.credits<car.price)throw Error('Insufficient career credits.');return {...career,starter:car.id,owned:[car.id],credits:career.credits-car.price,revision:career.revision+1};}
