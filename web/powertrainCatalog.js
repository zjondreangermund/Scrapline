// Private simulation estimates include fluids/accessories, not manufacturer claims.
// No client-supplied masses or multipliers are accepted here.
const vw=['golf-mk1','golf-gti-mk1-1976','golf-gti-mk2','golf-gti-mk5','golf-mk7','golf-clubsport-mk7','golf-r32-mk4','golf-r-2025'];
const honda=['honda-dc5','honda-ek9-2000','honda-civic-si-1999','honda-ek9-1998','honda-db8','honda-fk8-2018'];
const bmw=['bmw-m3-e30','bmw-e36','bmw-m3-e46','bmw-m3-e92','bmw-e39','bmw-m4-f82','bmw-z4-35is'];
const rear=['toyota-ae86','supra-mk4','mazda-rx7','nissan-300zx','honda-s2000',...bmw];
const engine=(name,donor,power,massKg,layout,cars,description)=>Object.freeze({name,donor,power,massKg,layout,cars:Object.freeze(cars),description});
export const ENGINE_SWAPS=Object.freeze({
 'vw-20t':engine('VW 2.0 turbo inline-four','golf-gti-mk5',1.28,165,'turbo-four',vw.filter(c=>!['golf-gti-mk5','golf-mk7','golf-clubsport-mk7','golf-r-2025'].includes(c)),'Compact turbo conversion. Strong midrange; boost adds heat and installation hardware adds weight.'),
 'vw-32vr6':engine('VW 3.2 VR6','golf-r32-mk4',1.40,205,'vr6',vw.filter(c=>c!=='golf-r32-mk4'),'Narrow-angle six-cylinder conversion. Broad delivery with more front-end weight than a four-cylinder.'),
 'honda-b16a2':engine('Honda B16A2 1.6 VTEC','honda-civic-si-1999',1.06,135,'b16',[...vw,...honda.filter(c=>c!=='honda-civic-si-1999'),'toyota-ae86'],'Road-focused B-series conversion. Light, responsive and lower in peak output than the Type R B16B; high-RPM power needs shorter gearing.'),
 'honda-b16b':engine('Honda B16B 1.6 VTEC','honda-ek9-2000',1.12,135,'b16',[...vw,...honda.filter(c=>!['honda-ek9-1998','honda-ek9-2000'].includes(c)),'toyota-ae86'],'Compact naturally aspirated B-series conversion. High-RPM response with less low-speed pull; lighter than most turbo conversions.'),
 'honda-b18c':engine('Honda B18C 1.8 VTEC','honda-db8',1.16,140,'b18',[...vw,...honda.filter(c=>c!=='honda-db8'),'toyota-ae86'],'Larger B-series conversion. More midrange than the 1.6 with a small weight increase; retains naturally aspirated response.'),
 'honda-k20c1':engine('Honda K20C1 2.0 VTEC Turbo','honda-fk8-2018',1.50,160,'turbo-four',[...vw,...honda.filter(c=>c!=='honda-fk8-2018'),'toyota-ae86','toyota-runx-2001'],'Modern turbo four conversion. Strong boost delivery with additional cooling demand and conversion hardware mass.'),
 'honda-k20':engine('Honda K20 2.0 VTEC','honda-dc5',1.18,145,'k20',[...vw,...honda.filter(c=>c!=='honda-dc5'),'toyota-runx-2001','toyota-ae86'],'Light four-cylinder conversion. Responsive at high RPM; less low-speed pull than a large turbo engine.'),
 'toyota-2jz':engine('Toyota 2JZ-GTE 3.0 twin turbo','supra-mk4',1.55,280,'turbo-six',['golf-mk1',...rear.filter(c=>c!=='supra-mk4'),'toyota-hilux-2022'],'Heavy turbo-six conversion. Strong upper-range pull with a substantial mass penalty. The legacy Golf build retains its custom conversion.'),
 'bmw-s54':engine('BMW S54 3.2 inline-six','bmw-e36',1.42,215,'inline-six',[...bmw.filter(c=>c!=='bmw-m3-e46'),'toyota-ae86'],'Naturally aspirated six with a high-RPM bias. Retains the recipient car’s driven axle and transmission choice.'),
 'bmw-s65':engine('BMW S65 4.0 V8','bmw-m3-e92',1.60,225,'v8',bmw.filter(c=>c!=='bmw-m3-e92'),'High-revving V8 conversion. More peak output with extra installation mass and cooling demand.'),
 'nissan-rb26':engine('Nissan RB26DETT 2.6 twin turbo','skyline-r33',1.48,255,'turbo-six',['nissan-300zx','toyota-ae86','bmw-e36','bmw-m3-e30','mazda-rx7'],'Twin-turbo six. Strong boost delivery; heavier than a small four-cylinder or rotary.'),
 'nissan-vr38':engine('Nissan VR38DETT 3.8 twin turbo V6','skyline-r35',1.85,285,'turbo-v6',['skyline-r33','nissan-300zx','supra-mk4'],'Large twin-turbo V6 conversion. High output, considerable added mass and heat. Does not grant an AWD conversion.'),
 'honda-f20c':engine('Honda F20C 2.0','honda-s2000',1.25,155,'inline-four',['toyota-ae86','mazda-rx7','bmw-m3-e30'],'Light longitudinal four-cylinder. High-revving response with modest low-RPM delivery.'),
 'audi-25t':engine('Audi 2.5 turbo inline-five','audi-rs3-2018',1.52,195,'turbo-five',['audi-tt-rs-2010','golf-mk7','golf-r-2025','golf-clubsport-mk7','ford-focus-st-2006'],'Turbo five-cylinder conversion. Broad boost delivery with more weight than a compact turbo four.'),
 'mazda-13b':engine('Mazda 13B-REW twin-turbo rotary','mazda-rx7',1.35,145,'rotary',['toyota-ae86','bmw-m3-e30','nissan-300zx'],'Compact twin-turbo rotary. Low installed mass; boost delivery and cooling need attention.'),
 'chevrolet-v8':engine('Chevrolet 5.7 pushrod V8','camaro-ss-1967',1.58,255,'v8',['bmw-m3-e30','bmw-e36','bmw-m3-e46','mazda-rx7','toyota-ae86','toyota-hilux-2022'],'Large naturally aspirated V8 conversion. Low-end delivery suits longer gearing, with a meaningful weight penalty.')
});
// [vehicle running mass, original engine installed mass]. Gameplay estimates.
const masses=Object.freeze({
 'golf-mk1':[900,115],'golf-gti-mk1-1976':[850,115],'golf-gti-mk2':[1000,125],
 'golf-gti-mk5':[1350,165],'golf-mk7':[1380,165],'golf-clubsport-mk7':[1400,165],'golf-r32-mk4':[1500,205],'golf-r-2025':[1550,165],
 'honda-dc5':[1200,145],'honda-ek9-2000':[1080,135],'honda-civic-si-1999':[1150,135],'honda-ek9-1998':[1080,135],'honda-db8':[1150,140],'honda-fk8-2018':[1400,160],'honda-s2000':[1270,155],
 'bmw-m3-e30':[1250,150],'bmw-e36':[1400,195],'bmw-m3-e46':[1570,215],'bmw-m3-e92':[1650,225],'bmw-e39':[1750,235],'bmw-m4-f82':[1600,205],'bmw-z4-35is':[1580,205],
 'supra-mk4':[1550,280],'toyota-ae86':[1000,120],'toyota-runx-2001':[1150,125],'toyota-hilux-2022':[2100,230],
 'mazda-rx7':[1280,145],'nissan-300zx':[1550,240],'skyline-r33':[1550,255],'skyline-r35':[1750,285],
 'porsche-gt3-rs':[1450,210],'porsche-930':[1300,210],'ford-raptor':[2600,250],'camaro-ss-1967':[1500,255],
 'audi-rs4-2008':[1750,220],'audi-r8-gt-2011':[1600,260],'audi-rs7-r-2022':[2100,245],'audi-rs3-2018':[1550,195],'audi-tt-rs-2010':[1450,195],
 'mercedes-g63-amg':[2550,260],'mercedes-a45-2018':[1550,165],'ford-focus-st-2006':[1450,190],'ford-fiesta-st-2014':[1200,130]
});
export function availableSwaps(car){return Object.entries(ENGINE_SWAPS).filter(([,s])=>s.cars.includes(car));}
// [description, effects]. The legacy stock/sport/race IDs are kept in saved builds.
const details={
 intake:[['Factory airbox keeps the original intake response.',{}],['Panel filter preserves low-speed response with a small flow gain.',{low:.01}],['Cold-air intake favours upper-RPM airflow; low-speed response is slightly softer.',{low:-.015,high:.035,mass:-1}]],
 exhaust:[['Factory exhaust retains the original delivery curve.',{}],['Free-flow road exhaust gives a modest broad-range gain and saves a little weight.',{low:.01,high:.015,mass:-3}],['Long-tube headers favour high RPM over low-speed pull; lighter than the original system.',{low:-.02,high:.055,mass:-6}]],
 ecu:[['Factory calibration keeps the original output and heat balance.',{}],['Road calibration adds broad pull with a small increase in engine heat.',{low:.015,heat:2}],['Standalone competition calibration adds upper-range output with greater thermal demand.',{high:.04,heat:6}]],
 fuel:[['Factory pump and injectors retain their original flow capacity.',{}],['High-flow pump supports sustained delivery with a small power gain.',{high:.01}],['Larger injectors and rail support more upper-range output; add fuel-system mass.',{high:.025,mass:1}]],
 cooling:[['Factory radiator and oil cooling retain the original thermal response.',{}],['Alloy radiator reduces heat buildup without adding horsepower.',{heat:-5,cooling:.10,mass:1}],['Radiator and oil cooler improve sustained cooling; extra plumbing adds weight, not horsepower.',{heat:-10,cooling:.22,mass:5}]],
 flywheel:[['Factory flywheel and clutch keep normal rev response and shift recovery.',{}],['Lightened flywheel picks up revs faster and removes rotating mass; no peak-power gain.',{rev:.13,mass:-3}],['Light flywheel and reinforced clutch improve rev response and clean shift recovery; no peak-power gain.',{rev:.20,shift:.12,mass:-2}]],
 internals:[['Original rotating assembly and cylinder head.',{}],['Fast-road head rebuild improves high-RPM breathing while softening low-speed response.',{low:-.02,high:.035,durability:.08}],['Forged competition rebuild improves upper-range delivery and durability; does not stack with separate internal packages.',{low:-.025,high:.06,durability:.35}]],
 pistons:[['Factory cast pistons retain the original compression and thermal balance.',{}],['Higher-compression pistons improve low/midrange delivery but increase heat.',{low:.025,heat:3,durability:.02}],['Forged pistons withstand more abuse and favour upper-range delivery with less low-speed gain.',{high:.02,durability:.14}]],
 rods:[['Factory rods retain the original strength and weight.',{}],['Strengthened rods resist sustained abuse; slightly heavier and add no horsepower.',{durability:.07,mass:.4}],['Forged H-beam rods offer greater abuse resistance with more rotating weight; no horsepower gain.',{durability:.14,mass:.8}]],
 crankshaft:[['Factory crankshaft retains normal rotating response.',{}],['Balanced crankshaft improves rev response and reduces wear; no peak-power gain.',{rev:.025,durability:.04}],['Forged crankshaft improves durability at high load with a small rotating-mass penalty.',{durability:.12,mass:1}]],
 camshafts:[['Factory cams preserve the original low/high RPM balance.',{}],['Fast-road cams add upper-range breathing with a small low-speed tradeoff.',{low:-.015,high:.03}],['Long-duration race cams favour high RPM with a larger low-speed torque penalty.',{low:-.045,high:.07}]],
 valves:[['Factory valves and springs retain the original high-RPM durability.',{}],['Uprated springs reduce high-RPM abuse wear without creating horsepower.',{durability:.06}],['Performance valves and springs increase high-RPM durability; peak power is unchanged.',{durability:.11}]],
 bearings:[['Factory bearings retain the original wear behaviour.',{}],['Uprated bearings reduce sustained-load wear; output is unchanged.',{durability:.04}],['Competition bearings further reduce abuse wear; output is unchanged.',{durability:.08}]],
 gasket:[['Factory head gasket retains the original thermal tolerance.',{}],['Multi-layer steel gasket improves resistance to heat-related damage; no power gain.',{durability:.05}],['Reinforced head gasket offers greater thermal durability; no power gain.',{durability:.10}]],
 oilpump:[['Factory oil pump retains the original lubrication and thermal balance.',{}],['High-flow oil pump improves lubrication and slightly reduces operating heat.',{durability:.05,heat:-1}],['Competition oil pump improves sustained lubrication and oil temperature control; no power gain.',{durability:.09,heat:-2}]],
 timing:[['Factory timing drive retains normal high-RPM reliability.',{}],['Uprated timing set reduces high-RPM wear without increasing output.',{durability:.04}],['Competition timing set further reduces high-RPM wear; peak output stays unchanged.',{durability:.08}]]
};
// Fictional in-game makes. Each specialist has an explicit downside; no manufacturer performance claims.
export const PART_ALTERNATIVES=Object.freeze({
 "intake": [
  [
   "aerovex-velocity",
   "Aerovex · Velocity stacks",
   0.025,
   "Strong launch and midrange; less top-end breathing and hotter intake charge.",
   {
    "low": 0.085,
    "high": -0.025,
    "heat": 3,
    "mass": -1
   },
   "sport"
  ],
  [
   "redline-ram",
   "Redline Works · Ram-air manifold",
   0.075,
   "High-speed airflow and peak output; weak low-RPM response.",
   {
    "low": -0.075,
    "high": 0.075,
    "heat": 2,
    "mass": 1
   },
   "race"
  ],
  [
   "torquelab-plenum",
   "TorqueLab · Long-runner plenum",
   0.04,
   "Broad middle-range delivery for heavier cars; extra weight and restricted high-RPM flow.",
   {
    "low": 0.06,
    "high": -0.025,
    "mass": 2
   },
   "sport"
  ],
  [
   "fluxline-sealed",
   "Fluxline · Insulated cold-air box",
   0.045,
   "Cooler inlet temperatures and steady delivery; heavier enclosure and softer initial torque.",
   {
    "low": -0.02,
    "high": 0.025,
    "heat": -5,
    "mass": 2.5
   },
   "race"
  ],
  [
   "veloforge-alpha-intake",
   "VeloForge · Short-runner plenum",
   0.012,
   "Short-runner plenum: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.065,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-intake",
   "Ironforge · Reinforced boost manifold",
   0.008,
   "Reinforced boost manifold: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-intake",
   "TorqueLab · Variable-length runners",
   0.006,
   "Variable-length runners: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ],
 "exhaust": [
  [
   "ironforge-torque",
   "Ironforge · Long primary torque headers",
   0.035,
   "More midrange and cooler sustained operation; heavier and less peak output.",
   {
    "low": 0.07,
    "high": -0.025,
    "heat": -2,
    "mass": 1
   },
   "sport"
  ],
  [
   "redline-equal",
   "Redline Works · Equal-length race headers",
   0.09,
   "Strong top-end flow at the cost of launch torque and additional heat.",
   {
    "low": -0.08,
    "high": 0.075,
    "heat": 4,
    "mass": -4
   },
   "race"
  ],
  [
   "torquelab-stepped",
   "TorqueLab · Stepped primary headers",
   0.06,
   "Balanced flow and strong midrange; extra mass and warmer running than a simple road system.",
   {
    "low": 0.035,
    "high": 0.025,
    "mass": 2,
    "heat": 3
   },
   "sport"
  ],
  [
   "fluxline-titanium",
   "Fluxline · Thin-wall titanium exhaust",
   0.055,
   "Lightweight high-RPM exhaust; reduced thermal durability under repeated abuse.",
   {
    "mass": -9,
    "high": 0.04,
    "low": -0.015,
    "durability": -0.06
   },
   "race"
  ],
  [
   "veloforge-alpha-exhaust",
   "VeloForge · Short primary header",
   0.012,
   "Short primary header: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.065,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-exhaust",
   "Ironforge · High-flow turbo manifold",
   0.008,
   "High-flow turbo manifold: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-exhaust",
   "TorqueLab · Stepped street header",
   0.006,
   "Stepped street header: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ],
 "ecu": [
  [
   "aerovex-sprint",
   "Aerovex · Launch map ECU",
   0.035,
   "Aggressive early torque and rapid recovery; reduced top end and higher heat.",
   {
    "low": 0.105,
    "high": -0.035,
    "heat": 7,
    "shift": 0.045
   },
   "sport"
  ],
  [
   "ironforge-endurance",
   "Ironforge · Endurance ECU",
   0.035,
   "Conservative high-load map reduces heat and wear but limits peak output.",
   {
    "low": 0.012,
    "high": -0.035,
    "heat": -8,
    "durability": 0.09
   },
   "race"
  ],
  [
   "pulsegrid-precision",
   "PulseGrid · Precision fuel-map ECU",
   0.06,
   "Stable high-RPM fueling and cooler running; slightly slower low-RPM response.",
   {
    "high": 0.045,
    "low": -0.035,
    "heat": -3
   },
   "sport"
  ],
  [
   "torquelab-transition",
   "TorqueLab · Progressive torque ECU",
   0.05,
   "Broad torque delivery with smooth shift recovery; less peak output and increased heat.",
   {
    "low": 0.055,
    "high": -0.025,
    "shift": 0.06,
    "heat": 4
   },
   "race"
  ],
  [
   "veloforge-alpha-ecu",
   "VeloForge · High-RPM calibration",
   0.012,
   "High-RPM calibration: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.065,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-ecu",
   "Ironforge · Boost protection calibration",
   0.008,
   "Boost protection calibration: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-ecu",
   "TorqueLab · Adaptive torque calibration",
   0.006,
   "Adaptive torque calibration: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ],
 "fuel": [
  [
   "aerovex-pulse",
   "Aerovex · Pulse injection",
   0.018,
   "Improves low-speed mixture response; modest upper-RPM delivery and heat penalty.",
   {
    "low": 0.045,
    "high": -0.015,
    "heat": 2,
    "mass": 0.2
   },
   "sport"
  ],
  [
   "ironforge-return",
   "Ironforge · Return-flow fuel rail",
   0.012,
   "Cooler fuel delivery for repeat runs; heavier and less peak gain.",
   {
    "high": 0.008,
    "heat": -6,
    "durability": 0.06,
    "mass": 2
   },
   "race"
  ],
  [
   "pulsegrid-staged",
   "PulseGrid · Staged injector rail",
   0.04,
   "Improved high-RPM fuel delivery; extra heat and weaker low-RPM response.",
   {
    "high": 0.06,
    "low": -0.045,
    "heat": 4,
    "mass": 1
   },
   "race"
  ],
  [
   "fluxline-compact",
   "Fluxline · Compact low-mass fuel system",
   0.01,
   "Lighter fuel hardware and improved initial response; reduced high-RPM flow.",
   {
    "mass": -1.5,
    "low": 0.035,
    "high": -0.03
   },
   "sport"
  ],
  [
   "veloforge-alpha-fuel",
   "VeloForge · Fast pulse injectors",
   0.012,
   "Fast pulse injectors: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.065,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-fuel",
   "Ironforge · High-capacity fuel rail",
   0.008,
   "High-capacity fuel rail: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-fuel",
   "TorqueLab · Progressive staged injectors",
   0.006,
   "Progressive staged injectors: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ],
 "cooling": [
  [
   "aerovex-sprint",
   "Aerovex · Lightweight sprint radiator",
   0,
   "Saves mass for short races but has less thermal capacity during repeated pulls.",
   {
    "mass": -4,
    "heat": 3,
    "cooling": -0.04
   },
   "sport"
  ],
  [
   "ironforge-endurance",
   "Ironforge · Triple-core endurance cooler",
   0,
   "Excellent heat rejection and thermal durability; extra coolant and metal add weight.",
   {
    "mass": 13,
    "heat": -19,
    "cooling": 0.12,
    "durability": 0.08
   },
   "race"
  ],
  [
   "frostline-dual",
   "Frostline · Dual-pass alloy radiator",
   0,
   "Balanced sustained cooling; adds coolant weight and no extra peak power.",
   {
    "heat": -12,
    "cooling": 0.06,
    "mass": 7
   },
   "race"
  ],
  [
   "frostline-compact",
   "Frostline · Compact race radiator",
   0,
   "Low-mass cooler with modest heat reduction; reduced thermal response compared with factory.",
   {
    "mass": -2.5,
    "heat": -3,
    "cooling": -0.035
   },
   "sport"
  ],
  [
   "veloforge-alpha-cooling",
   "VeloForge · Lightweight radiator",
   0,
   "Lightweight radiator: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.04,
    "mass": -0.7,
    "heat": 3,
    "durability": -0.04,
    "cooling": 0.03
   },
   "sport"
  ],
  [
   "ironforge-alpha-cooling",
   "Ironforge · Large endurance radiator",
   0,
   "Large endurance radiator: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "heat": -6,
    "durability": 0.12,
    "mass": 1.5,
    "low": -0.02,
    "cooling": 0.12
   },
   "race"
  ],
  [
   "torquelab-alpha-cooling",
   "TorqueLab · Variable-flow cooling",
   0,
   "Variable-flow cooling: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "heat": -3,
    "durability": 0.04,
    "mass": 0.4,
    "rev": -0.01,
    "cooling": 0.07
   },
   "sport"
  ]
 ],
 "flywheel": [
  [
   "aerovex-ultralight",
   "Aerovex · Ultralight flywheel",
   0,
   "Fast response and less rotating mass; less stored launch energy and clutch tolerance.",
   {
    "rev": 0.36,
    "low": -0.055,
    "high": 0.012,
    "mass": -5,
    "durability": -0.08,
    "shift": 0.03
   },
   "sport"
  ],
  [
   "ironforge-twinplate",
   "Ironforge · Twin-plate launch clutch",
   0,
   "Stronger launch and shift recovery; slower free revs and extra mass.",
   {
    "low": 0.045,
    "rev": -0.035,
    "shift": 0.22,
    "mass": 3,
    "durability": 0.09
   },
   "race"
  ],
  [
   "torquelab-damped",
   "TorqueLab · Damped launch flywheel",
   0,
   "Stores more launch energy and tolerates abuse; heavier and slower rev pickup.",
   {
    "low": 0.075,
    "rev": -0.12,
    "mass": 4,
    "durability": 0.055
   },
   "sport"
  ],
  [
   "veloforge-multi",
   "VeloForge · Compact multi-plate clutch",
   0,
   "Quick shift recovery and low mass; more wear during sustained abuse.",
   {
    "shift": 0.28,
    "rev": 0.08,
    "mass": -1.5,
    "durability": -0.1
   },
   "race"
  ],
  [
   "veloforge-alpha-flywheel",
   "VeloForge · Low inertia flywheel",
   0,
   "Low inertia flywheel: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.02,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6,
    "shift": 0.12
   },
   "sport"
  ],
  [
   "ironforge-alpha-flywheel",
   "Ironforge · Reinforced steel flywheel",
   0,
   "Reinforced steel flywheel: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04,
    "shift": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-flywheel",
   "TorqueLab · Medium inertia flywheel",
   0,
   "Medium inertia flywheel: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015,
    "shift": 0.05
   },
   "sport"
  ]
 ],
 "pistons": [
  [
   "aerovex-highcomp",
   "Aerovex · Domed high-compression pistons",
   0.022,
   "Strong low-RPM delivery but increased combustion heat and wear.",
   {
    "low": 0.065,
    "high": -0.02,
    "heat": 7,
    "durability": -0.05,
    "mass": -0.3
   },
   "sport"
  ],
  [
   "ironforge-dished",
   "Ironforge · Dished boost pistons",
   0.012,
   "Resists heat and abuse during sustained boost; lower compression softens launch torque.",
   {
    "low": -0.025,
    "high": 0.035,
    "heat": -3,
    "durability": 0.23,
    "mass": 0.7
   },
   "race"
  ],
  [
   "veloforge-short",
   "VeloForge · Short-skirt forged pistons",
   0.015,
   "Reduced reciprocating inertia and brisk response; less thermal margin.",
   {
    "rev": 0.1,
    "mass": -0.8,
    "heat": 5,
    "durability": -0.025
   },
   "sport"
  ],
  [
   "sealcore-coated",
   "SealCore · Thermal-coated pistons",
   0.008,
   "Thermal protection and durability; added mass and lower low-RPM torque.",
   {
    "heat": -7,
    "durability": 0.16,
    "mass": 1,
    "low": -0.035
   },
   "race"
  ],
  [
   "veloforge-alpha-pistons",
   "VeloForge · Light forged pistons",
   0,
   "Light forged pistons: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.02,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-pistons",
   "Ironforge · Reinforced low-compression pistons",
   0,
   "Reinforced low-compression pistons: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-pistons",
   "TorqueLab · Balanced forged pistons",
   0,
   "Balanced forged pistons: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ],
 "rods": [
  [
   "aerovex-i-beam",
   "Aerovex · Lightweight I-beam rods",
   0,
   "Low inertia and strong response; less tolerance of prolonged high-load abuse.",
   {
    "rev": 0.09,
    "low": 0.025,
    "mass": -1.2,
    "durability": -0.045
   },
   "sport"
  ],
  [
   "ironforge-hd",
   "Ironforge · Heavy-duty H-beam rods",
   0,
   "Maximum load tolerance; additional rotating mass and slightly softer response.",
   {
    "rev": -0.055,
    "low": -0.02,
    "mass": 2,
    "durability": 0.25
   },
   "race"
  ],
  [
   "veloforge-titanium",
   "VeloForge · Titanium sprint rods",
   0,
   "Low rotating weight and sharp response; lower sustained-load tolerance.",
   {
    "mass": -2,
    "rev": 0.14,
    "durability": -0.1
   },
   "sport"
  ],
  [
   "torquelab-xbeam",
   "TorqueLab · X-beam balanced rods",
   0,
   "Good strength and modest high-RPM stability; slightly increased mass and slower response.",
   {
    "durability": 0.12,
    "high": 0.015,
    "mass": 1.1,
    "rev": -0.025
   },
   "race"
  ],
  [
   "veloforge-alpha-rods",
   "VeloForge · Light tapered rods",
   0,
   "Light tapered rods: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.02,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-rods",
   "Ironforge · Reinforced forged rods",
   0,
   "Reinforced forged rods: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-rods",
   "TorqueLab · Balanced steel rods",
   0,
   "Balanced steel rods: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ],
 "crankshaft": [
  [
   "aerovex-knife",
   "Aerovex · Knife-edge lightweight crank",
   0,
   "Fast pickup and reduced rotating mass for short sprints; reduced high-load wear tolerance.",
   {
    "rev": 0.16,
    "low": 0.045,
    "high": -0.015,
    "mass": -3.5,
    "durability": -0.09
   },
   "sport"
  ],
  [
   "ironforge-billet",
   "Ironforge · Full-counterweight billet crank",
   0,
   "Excellent high-RPM load tolerance; heavier rotating assembly and slower pickup.",
   {
    "rev": -0.065,
    "low": -0.03,
    "high": 0.018,
    "mass": 3.5,
    "durability": 0.24
   },
   "race"
  ],
  [
   "veloforge-hollow",
   "VeloForge · Hollow-journal sprint crank",
   0,
   "Light rotating assembly and rapid pickup; reduced durability at sustained high load.",
   {
    "mass": -4.5,
    "rev": 0.22,
    "high": 0.015,
    "durability": -0.16,
    "low": -0.025
   },
   "sport"
  ],
  [
   "torquelab-stroker",
   "TorqueLab · Long-stroke torque crank",
   0.012,
   "Stronger low-RPM torque; slower high-RPM response, additional weight and heat.",
   {
    "low": 0.095,
    "high": -0.07,
    "rev": -0.09,
    "mass": 2.5,
    "heat": 4
   },
   "race"
  ],
  [
   "veloforge-alpha-crankshaft",
   "VeloForge · Light balanced crank",
   0,
   "Light balanced crank: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.02,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-crankshaft",
   "Ironforge · Reinforced forged crank",
   0,
   "Reinforced forged crank: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-crankshaft",
   "TorqueLab · Medium stroke crank",
   0,
   "Medium stroke crank: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ],
 "camshafts": [
  [
   "aerovex-torque",
   "Aerovex · Short-duration torque cams",
   0.008,
   "Early torque for shorter gears and 400 m starts; less high-RPM breathing.",
   {
    "low": 0.1,
    "high": -0.065,
    "heat": -2
   },
   "sport"
  ],
  [
   "redline-highlift",
   "Redline Works · High-lift long-duration cams",
   0.045,
   "Maximum high-RPM breathing; loses low-speed torque and adds thermal and wear stress.",
   {
    "low": -0.095,
    "high": 0.12,
    "heat": 5,
    "durability": -0.055
   },
   "race"
  ],
  [
   "pulsegrid-split",
   "PulseGrid · Split-duration cams",
   0.025,
   "Balanced midrange and high-RPM breathing; extra heat during sustained power pulls.",
   {
    "low": 0.03,
    "high": 0.035,
    "heat": 5,
    "durability": -0.02
   },
   "sport"
  ],
  [
   "veloforge-sprint",
   "VeloForge · Lightweight sprint cams",
   0.014,
   "Fast pickup and low-speed response; sacrifices top-end delivery.",
   {
    "rev": 0.1,
    "low": 0.045,
    "high": -0.045,
    "mass": -0.5
   },
   "race"
  ],
  [
   "veloforge-alpha-camshafts",
   "VeloForge · High-RPM profile cams",
   0.012,
   "High-RPM profile cams: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.065,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-camshafts",
   "Ironforge · Boost overlap cams",
   0.008,
   "Boost overlap cams: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-camshafts",
   "TorqueLab · Progressive lift cams",
   0.006,
   "Progressive lift cams: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ],
 "valves": [
  [
   "aerovex-titanium",
   "Aerovex · Titanium lightweight valves",
   0,
   "Quick high-RPM response; lighter but less tolerant of prolonged high temperatures.",
   {
    "rev": 0.05,
    "high": 0.025,
    "mass": -0.4,
    "heat": 3,
    "durability": -0.045
   },
   "sport"
  ],
  [
   "ironforge-nimonic",
   "Ironforge · Heat-resistant valve set",
   0,
   "Improved hot-running durability; heavier valvetrain and slightly reduced upper-RPM response.",
   {
    "rev": -0.025,
    "high": -0.015,
    "heat": -3,
    "durability": 0.17,
    "mass": 0.4
   },
   "race"
  ],
  [
   "sealcore-sodium",
   "SealCore · Sodium-cooled valve set",
   0,
   "Reduced operating heat and wear; heavier moving components and slower response.",
   {
    "heat": -5,
    "durability": 0.12,
    "rev": -0.04,
    "mass": 0.6
   },
   "race"
  ],
  [
   "veloforge-hollow",
   "VeloForge · Hollow-stem valves",
   0,
   "Fast response and lighter valvetrain; reduced endurance margin.",
   {
    "rev": 0.08,
    "high": 0.015,
    "mass": -0.6,
    "durability": -0.06
   },
   "sport"
  ],
  [
   "veloforge-alpha-valves",
   "VeloForge · Light alloy valves",
   0.012,
   "Light alloy valves: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.065,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-valves",
   "Ironforge · High-temperature valves",
   0.008,
   "High-temperature valves: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-valves",
   "TorqueLab · Balanced flow valves",
   0.006,
   "Balanced flow valves: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ],
 "bearings": [
  [
   "aerovex-lowdrag",
   "Aerovex · Low-drag bearings",
   0,
   "Lower friction and faster pickup; reduced margin under sustained abusive load.",
   {
    "low": 0.018,
    "rev": 0.04,
    "heat": -2,
    "durability": -0.04
   },
   "sport"
  ],
  [
   "ironforge-trimetal",
   "Ironforge · Tri-metal load bearings",
   0,
   "Resists long high-load runs; extra friction slightly reduces response.",
   {
    "low": -0.012,
    "rev": -0.025,
    "durability": 0.15,
    "heat": 1
   },
   "race"
  ],
  [
   "sealcore-coated",
   "SealCore · Coated endurance bearings",
   0,
   "High-load wear resistance and cooler running; more drag than low-friction bearings.",
   {
    "durability": 0.19,
    "heat": -3,
    "low": -0.02,
    "rev": -0.02
   },
   "race"
  ],
  [
   "veloforge-sprint",
   "VeloForge · Narrow sprint bearings",
   0,
   "Reduced drag and improved response; increased wear during prolonged abuse.",
   {
    "low": 0.025,
    "rev": 0.065,
    "durability": -0.09
   },
   "sport"
  ],
  [
   "veloforge-alpha-bearings",
   "VeloForge · Low friction shells",
   0,
   "Low friction shells: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.04,
    "mass": -0.7,
    "heat": 3,
    "durability": -0.04
   },
   "sport"
  ],
  [
   "ironforge-alpha-bearings",
   "Ironforge · High-load shells",
   0,
   "High-load shells: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "heat": -6,
    "durability": 0.12,
    "mass": 1.5,
    "low": -0.02
   },
   "race"
  ],
  [
   "torquelab-alpha-bearings",
   "TorqueLab · Balanced coated shells",
   0,
   "Balanced coated shells: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "heat": -3,
    "durability": 0.04,
    "mass": 0.4,
    "rev": -0.01
   },
   "sport"
  ]
 ],
 "gasket": [
  [
   "aerovex-thin",
   "Aerovex · Thin compression gasket",
   0.006,
   "Slightly stronger low-RPM delivery; reduced tolerance for heat and abuse.",
   {
    "low": 0.028,
    "heat": 4,
    "durability": -0.06
   },
   "sport"
  ],
  [
   "ironforge-fire-ring",
   "Ironforge · Fire-ring sealing gasket",
   0,
   "Improved sealing and heat tolerance; thicker gasket reduces low-end delivery.",
   {
    "low": -0.025,
    "heat": -2,
    "durability": 0.18
   },
   "race"
  ],
  [
   "sealcore-multilayer",
   "SealCore · Multi-layer endurance seal",
   0,
   "Improved thermal sealing; added mass and slightly lower compression response.",
   {
    "durability": 0.14,
    "heat": -4,
    "low": -0.018,
    "mass": 0.3
   },
   "race"
  ],
  [
   "torquelab-shim",
   "TorqueLab · Compression shim gasket",
   0.01,
   "Better launch torque; more heat and reduced sealing margin under abuse.",
   {
    "low": 0.04,
    "heat": 5,
    "durability": -0.08
   },
   "sport"
  ],
  [
   "veloforge-alpha-gasket",
   "VeloForge · Thin steel gasket",
   0,
   "Thin steel gasket: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.04,
    "mass": -0.7,
    "heat": 3,
    "durability": -0.04
   },
   "sport"
  ],
  [
   "ironforge-alpha-gasket",
   "Ironforge · Reinforced boost gasket",
   0,
   "Reinforced boost gasket: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "heat": -6,
    "durability": 0.12,
    "mass": 1.5,
    "low": -0.02
   },
   "race"
  ],
  [
   "torquelab-alpha-gasket",
   "TorqueLab · Composite sealing gasket",
   0,
   "Composite sealing gasket: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "heat": -3,
    "durability": 0.04,
    "mass": 0.4,
    "rev": -0.01
   },
   "sport"
  ]
 ],
 "oilpump": [
  [
   "aerovex-lowdrag",
   "Aerovex · Low-drag oil pump",
   0,
   "Reduced parasitic drag and rapid pickup; lower lubrication margin during abuse.",
   {
    "low": 0.025,
    "rev": 0.045,
    "heat": 3,
    "durability": -0.07,
    "mass": -0.3
   },
   "sport"
  ],
  [
   "ironforge-dry",
   "Ironforge · High-capacity oil system",
   0,
   "Cooler oil and better sustained load durability; additional drag and weight.",
   {
    "low": -0.025,
    "heat": -7,
    "durability": 0.17,
    "mass": 3
   },
   "race"
  ],
  [
   "fluxline-variable",
   "Fluxline · Variable-flow oil pump",
   0,
   "Reduced drag and cooler running; less maximum-load protection than heavy-duty systems.",
   {
    "low": 0.02,
    "rev": 0.025,
    "heat": -2,
    "durability": -0.035
   },
   "sport"
  ],
  [
   "frostline-scavenge",
   "Frostline · High-flow scavenge pump",
   0,
   "Greater thermal protection and durability; increased weight and parasitic loss.",
   {
    "heat": -10,
    "durability": 0.12,
    "mass": 4,
    "low": -0.035
   },
   "race"
  ],
  [
   "veloforge-alpha-oilpump",
   "VeloForge · Compact oil pump",
   0,
   "Compact oil pump: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.04,
    "mass": -0.7,
    "heat": 3,
    "durability": -0.04
   },
   "sport"
  ],
  [
   "ironforge-alpha-oilpump",
   "Ironforge · High-pressure oil pump",
   0,
   "High-pressure oil pump: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "heat": -6,
    "durability": 0.12,
    "mass": 1.5,
    "low": -0.02
   },
   "race"
  ],
  [
   "torquelab-alpha-oilpump",
   "TorqueLab · Regulated oil pump",
   0,
   "Regulated oil pump: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "heat": -3,
    "durability": 0.04,
    "mass": 0.4,
    "rev": -0.01
   },
   "sport"
  ]
 ],
 "timing": [
  [
   "aerovex-light",
   "Aerovex · Lightweight timing drive",
   0,
   "Sharper pickup and lower mass; less high-load wear tolerance.",
   {
    "rev": 0.065,
    "low": 0.015,
    "durability": -0.04,
    "mass": -0.4
   },
   "sport"
  ],
  [
   "ironforge-chain",
   "Ironforge · Reinforced timing drive",
   0,
   "Stronger timing under sustained load; slightly slower response and extra mass.",
   {
    "rev": -0.035,
    "durability": 0.16,
    "mass": 0.7
   },
   "race"
  ],
  [
   "pulsegrid-vernier",
   "PulseGrid · Vernier timing drive",
   0,
   "Improved upper-RPM delivery and response; less low-speed torque and increased wear.",
   {
    "high": 0.035,
    "rev": 0.04,
    "low": -0.03,
    "durability": -0.035
   },
   "sport"
  ],
  [
   "sealcore-duplex",
   "SealCore · Duplex endurance timing",
   0,
   "High-load reliability; added rotating mass and slower response.",
   {
    "durability": 0.2,
    "mass": 1.2,
    "rev": -0.055
   },
   "race"
  ],
  [
   "veloforge-alpha-timing",
   "VeloForge · Light sprocket drive",
   0,
   "Light sprocket drive: Sprint response with reduced low-speed or endurance margin; supporting components matter.",
   {
    "rev": 0.07,
    "high": 0.02,
    "low": -0.035,
    "durability": -0.045,
    "mass": -0.6
   },
   "sport"
  ],
  [
   "ironforge-alpha-timing",
   "Ironforge · Heavy-duty chain drive",
   0,
   "Heavy-duty chain drive: Sustained load protection with added inertia or parasitic loss; supporting components matter.",
   {
    "high": 0.025,
    "heat": -2,
    "durability": 0.14,
    "mass": 1.2,
    "rev": -0.04
   },
   "race"
  ],
  [
   "torquelab-alpha-timing",
   "TorqueLab · Adjustable timing drive",
   0,
   "Adjustable timing drive: Midrange balance with a modest response or thermal compromise; supporting components matter.",
   {
    "low": 0.045,
    "high": 0.015,
    "heat": 2,
    "rev": -0.015
   },
   "sport"
  ]
 ]
});
export const specialistPart=(key,id)=>Object.hasOwn(PART_ALTERNATIVES,key)?PART_ALTERNATIVES[key].find(row=>row[0]===id):undefined;
export const partVisualGrade=(key,id)=>specialistPart(key,id)?.[5]||id;
export const partTradeoff=(key,id)=>{const e=partEffects(key,id),labels={low:'Launch / low RPM',high:'High RPM',rev:'Rev response',shift:'Shift recovery',durability:'Wear resistance',heat:'Heat',mass:'Mass',cooling:'Thermal response'};return Object.entries(e).filter(([,n])=>n!==0).map(([k,n])=>({label:labels[k]||k,value:(n>0?'+':'')+(k==='mass'?n.toFixed(1)+' kg':k==='heat'?n+' game °C':Math.round(n*100)+'%'),beneficial:k==='mass'||k==='heat'?n<0:k==='cooling'?n>0:n>0}));};
const index=id=>id==='sport'?1:id==='race'?2:0;
export const partDescription=(key,id)=>specialistPart(key,id)?.[3]||details[key]?.[index(id)]?.[0]||'';
export const partEffects=(key,id)=>({...((specialistPart(key,id)?.[4])||details[key]?.[index(id)]?.[1])});
export function buildEffects(raw={}){
 const effects={low:0,high:0,heat:0,cooling:0,rev:0,shift:0,durability:0,mass:0};
 const swap=typeof raw.swap==='string'&&Object.hasOwn(ENGINE_SWAPS,raw.swap)?ENGINE_SWAPS[raw.swap]:null;
 const traits={b16:{low:-.04,high:.045,rev:.07},b18:{low:-.025,high:.05,rev:.06},'turbo-four':{low:-.025,high:.035,heat:2},'turbo-six':{low:-.07,high:.08,heat:4,rev:-.04},'turbo-v6':{low:-.045,high:.07,heat:5},'turbo-five':{low:-.035,high:.05,heat:3},vr6:{low:.035},k20:{low:-.035,high:.05,rev:.08},'inline-six':{high:.035},'inline-four':{low:-.025,high:.05,rev:.06},v8:{low:.05,heat:2},rotary:{low:-.055,high:.075,heat:5,rev:.08}};
 Object.assign(effects,traits[swap?.layout]||{});
 for(const key of Object.keys(details)){
  // A package is a legacy alternative to its constituent internal upgrades.
  if(raw.internals==='race'&&['pistons','rods','crankshaft','camshafts','valves','bearings','gasket','oilpump','timing'].includes(key))continue;
  if(raw.internals==='sport'&&key==='camshafts')continue;
  for(const [effect,value] of Object.entries(partEffects(key,raw[key])))effects[effect]+=value;
 }
 // Component matching uses selected part characteristics, not catalogue order.
 const p=k=>partEffects(k,raw[k]);
 const high=k=>Math.max(0,p(k).high||0);
 const strength=k=>Math.max(0,p(k).durability||0);
 const internal=raw.internals!=='race';
 const boost=swap?.layout?.startsWith('turbo')||false;
 const airflow=Math.min(high('intake'),high('exhaust'),high('ecu'));
 const demand=internal?high('camshafts'):0;
 effects.high+=Math.min(airflow,demand)*.65;
 effects.high-=Math.max(0,demand-airflow-.025)*.55;
 const fuel=Math.max(0,high('fuel')+(p('fuel').low||0));
 effects.high-=Math.max(0,airflow-fuel-.025)*.45;
 if(internal){
 const load=(boost?.10:0)+Math.max(0,effects.high)*.25;
 const support=(strength('rods')+strength('crankshaft')+strength('bearings')+strength('gasket'))/4;
 const mismatch=Math.max(0,load-support-.045);
 effects.durability-=mismatch*.7;effects.heat+=mismatch*35;
 const compression=Math.max(0,p('pistons').low||0)+Math.max(0,p('gasket').low||0);
 if(boost){effects.heat+=compression*45;effects.durability-=compression*.4;}
 else effects.low+=compression*.25;
 const valveSupport=high('valves')+Math.max(0,p('timing').rev||0);
 effects.high-=Math.max(0,demand-valveSupport-.04)*.35;
 }
 effects.durability=Math.max(-.40,Math.min(.65,effects.durability));effects.cooling=Math.max(-.12,effects.cooling);return effects;
}
export function vehicleMass(car,raw={}){
 const [stockKg,originalEngineKg]=masses[car]||[1500,180],candidate=typeof raw.swap==='string'&&Object.hasOwn(ENGINE_SWAPS,raw.swap)?ENGINE_SWAPS[raw.swap]:null;
 const swap=candidate?.cars.includes(car)?candidate:null,conversionKg=swap?20:0,engineKg=swap?.massKg??originalEngineKg;
 const massKg=Math.round((stockKg-originalEngineKg+engineKg+conversionKg+buildEffects(raw).mass)*10)/10;
 return {massKg,stockKg,engineKg,conversionKg,deltaKg:Math.round((massKg-stockKg)*10)/10,estimated:true};
}
