export const BIKES=[
 {id:'gsxr750',title:'Suzuki GSX-R750',file:'suzuki_gsxr_750.glb',length:2.05,yaw:Math.PI,seat:[0,.78,.34],grip:[.29,.93,-.36],peg:[.19,.36,.11],limit:14500,power:1.55},
 {id:'hayabusa',title:'Suzuki Hayabusa',file:'suzuki_hayabusa.glb',length:2.18,yaw:Math.PI,seat:[0,.77,.32],grip:[.31,.91,-.35],peg:[.22,.34,.06],limit:11000,power:1.9},
 {id:'r6-2015',title:'Yamaha YZF-R6 2015',file:'2015_yamaha_yzf-r6.glb',length:2.04,yaw:Math.PI/2,seat:[0,.77,.35],grip:[.22,.84,-.48],peg:[.18,.38,.08],limit:15500,power:1.48},
 {id:'r6-race',title:'Yamaha YZF-R6 Race',file:'yamaha_yzf-r6_race.glb',length:2.04,yaw:Math.PI/2,seat:[0,.82,.35],grip:[.30,.98,-.43],peg:[.19,.39,.10],limit:16000,power:1.6},
 {id:'r1-race',title:'Yamaha YZF-R1 Race',file:'yamaha_yzf-r1_race.glb',length:2.06,yaw:Math.PI/2,seat:[0,.77,.36],grip:[.29,.92,-.43],peg:[.19,.36,.08],limit:14000,power:1.86},
 {id:'banshee350',title:'Yamaha Banshee 350 · ATV',file:'yamaha_banshee_350.glb',length:1.86,yaw:Math.PI,seat:[0,.76,.19],grip:[.39,1.02,-.40],peg:[.34,.34,.02],limit:9500,power:1.08,atv:true}
];
export const bikeEntry=id=>BIKES.find(b=>b.id===id);
export function bikeProfile(b){const gears=b.atv?[0,24,41,60,79,98,120]:[0,95,145,187,220,249,280].map((v,i)=>i?v*Math.min(1.08,b.power/1.65):v);return {name:b.title,gearboxLabel:'6-SPEED · PREVIEW',equippedGearbox:'factory',engine:{power:b.power},traction:{drivenAxle:'rear'},drivetrain:{gears,idle:b.atv?1400:1300,limiter:b.limit,rpmAtTop:b.limit,shiftAt:b.limit-350,maxSpeed:gears.at(-1),earlyRpm:b.limit*.58,lateRpm:b.limit-100,shiftSeconds:.09},audio:{mode:'combustion',limiter:b.limit,cylinders:b.atv?2:4,synthesis:{cylinders:b.atv?2:4,banks:b.atv?[0,1]:[0,1,0,1],displacement:b.atv?.35:b.id==='hayabusa'?1.34:b.id==='r1-race'?1:b.id==='gsxr750'?.75:.6,exhaust:b.atv?[130,530,1600]:[180,720,2100],intake:[350,1800],pulse:.0018,rasp:.3,turbo:0,limiter:b.limit},label:'Generated preview — not a verified recording'}};}
