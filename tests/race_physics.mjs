import assert from "node:assert/strict";
import { QUARTER_MILE, PERFECT_SHIFT_MIN, PERFECT_SHIFT_MAX, newVehicle, beginLaunch, shift, advanceVehicle, advanceSteering, engineRpm } from "../web/racePhysics.js";
import { evaluateNativeTyres } from "../web/nativeTyreModel.js";

function simulate(kind) {
  const v=newVehicle();
  beginLaunch(v,kind);
  let time=0, to100=0;
  while(time<35 && v.distance<QUARTER_MILE) {
    advanceVehicle(v,.016,1,true);
    time+=.016;
    if(!to100 && v.speed*3.6>=100)to100=time;
  }
  return {v,time,to100};
}
const ideal=simulate("perfect"), spinning=simulate("spin"), slow=simulate("late");
assert.ok(ideal.time>12 && ideal.time<17,`Quarter mile should feel like a tuned street car, got ${ideal.time}`);
assert.ok(ideal.to100>4 && ideal.to100<7,`0-100 km/h unrealistic: ${ideal.to100}`);
assert.ok(spinning.time>ideal.time+.45,"Wheelspin must noticeably lose time");
assert.ok(slow.time>ideal.time+.15,"Late reaction must lose time");
assert.ok(ideal.v.distance>=QUARTER_MILE,"Racing time must come from distance, not an artificial bar");
const second=newVehicle();beginLaunch(second,"perfect");
second.speed=16;second.gear=2;
assert.ok(engineRpm(second.speed,second.gear)>1500,"Gear-two RPM must not collapse to 900");
second.rpm=(PERFECT_SHIFT_MIN+PERFECT_SHIFT_MAX)/2;
assert.equal(shift(second,true),"perfect");
assert.ok(second.shiftBoost>.5);
const poor=newVehicle();beginLaunch(poor,"perfect");poor.rpm=2500;
assert.equal(shift(poor,true),"early");
assert.ok(poor.shiftPenalty>.4);
const dry=evaluateNativeTyres({requestedDrive:8,speed:12,drivenAxle:"front"});
const wet=evaluateNativeTyres({requestedDrive:8,speed:12,wetness:1,drivenAxle:"front"});
const gravel=evaluateNativeTyres({requestedDrive:8,speed:12,surface:"gravel",drivenAxle:"front"});
const rear=evaluateNativeTyres({requestedDrive:8,speed:12,drivenAxle:"rear"});
assert.ok(dry.driveLimit>wet.driveLimit,"Wet roads must reduce available drive grip");
assert.ok(dry.driveLimit>gravel.driveLimit,"Gravel must reduce available drive grip");
assert.ok(dry.driveLimit>rear.driveLimit,"FWD and RWD axle loads must differ");
assert.ok(dry.lateralResponse>0&&dry.lateralResponse<=10.5,"Tyre lateral response must remain bounded");
const steering=newVehicle();beginLaunch(steering,"perfect");steering.speed=18;
advanceSteering(steering,.05,1);
assert.ok(steering.lateral>0,"Right steering input must move the car laterally");
assert.ok(steering.steerYaw>0,"Steering must rotate the car body");
const straight=steering.lateral;
advanceSteering(steering,.05,-1);
assert.ok(steering.lateralVelocity<5.5,"Lateral velocity must remain bounded");
assert.ok(steering.lateral!==straight,"Opposite steering must change the car's lateral path");
console.log("SCRAPLINE_PHYSICS_OK",{
  quarter:ideal.time.toFixed(2),
  zeroTo100:ideal.to100.toFixed(2),
  spinning:spinning.time.toFixed(2),
  late:slow.time.toFixed(2)
});
