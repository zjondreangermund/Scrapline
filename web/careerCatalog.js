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
 {id:'rookie-quarter',region:'red-ridge',name:'Rookie orientation',distance:402.336,mode:'practice',entry:0,reward:0,xp:0,description:'Practice the quarter mile using your existing garage build. No career rewards.'},
 {id:'rookie-long',region:'red-ridge',name:'Test & Tune',distance:800,mode:'practice',entry:0,reward:0,xp:0,description:'Test your gearing over 800 m. No career rewards.'},
 {id:'red-ridge-cup',region:'red-ridge',name:'Red Ridge Rookie Cup',distance:402.336,mode:'planned',entry:100,reward:600,xp:100,description:'Future verified career challenge.'},
 {id:'coastal-rival',region:'coastal-circuit',name:'Coastal Rival',distance:402.336,mode:'planned',entry:300,reward:1500,xp:250,description:'Future rival challenge.'},
 {id:'salt-flats-speed',region:'salt-flats',name:'Desert Speed Trial',distance:800,mode:'planned',entry:750,reward:3500,xp:500,description:'Future long-distance event.'},
 {id:'elite-cup',region:'ironline',name:'Ironline Championship',distance:800,mode:'planned',entry:1500,reward:8000,xp:1000,description:'Future elimination tournament.'}
].map(Object.freeze));
export function initialCareer(){return {version:1,credits:STARTING_CREDITS,xp:0,owned:[],starter:null,revision:0};}
export function careerRank(xp){return [...CAREER_REGIONS].reverse().find(r=>xp>=r.xp)||CAREER_REGIONS[0];}
export function buyStarter(career,id){if(career.starter)throw Error('Your career starter is already selected.');const car=STARTER_CARS.find(c=>c.id===id);if(!car)throw Error('Choose an available starter car.');if(career.credits<car.price)throw Error('Insufficient career credits.');return {...career,starter:car.id,owned:[car.id],credits:career.credits-car.price,revision:career.revision+1};}
