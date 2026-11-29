export function prepareBodyMotion(car,body){
 // Reparent the wheel rig at its existing world transform. The shell can pitch
 // independently while wheel centres, axle orientation and spin stay grounded.
 car.updateWorldMatrix(true,true);const rigs=[];body.traverse(o=>{if(o.name==='ScraplineWheelRig')rigs.push(o);});
 for(const rig of rigs)car.attach(rig);
 car.raceBody=body;car.bodyMotion={pitch:0,velocity:0,height:body.position.y,speed:0};
}
export function updateBodyMotion(car,dt,{throttle=0,speed=0,started=false,shifting=false}={}){
 const s=car?.bodyMotion,b=car?.raceBody;if(!s||!b)return;
 dt=Math.max(0,Math.min(.05,dt));if(!dt)return;
 const acceleration=Math.max(-8,Math.min(9,(speed-s.speed)/dt));s.speed=speed;
 const target=Math.max(-.022,Math.min(.045,(started?.008:.017)*throttle+(started?acceleration*.004:0)))*(shifting?.25:1);
 // Damped suspension, integrated in small steps for low-FPS stability.
 const count=Math.ceil(dt/.008),h=dt/count;
 for(let i=0;i<count;i++){s.velocity+=(105*(target-s.pitch)-17*s.velocity)*h;s.pitch+=s.velocity*h;}
 b.rotation.x=s.pitch;b.position.y=s.height-Math.max(0,s.pitch)*.25;
}
