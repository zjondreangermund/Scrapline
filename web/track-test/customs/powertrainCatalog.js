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
const index=id=>id==='sport'?1:id==='race'?2:0;
export const partDescription=(key,id)=>details[key]?.[index(id)]?.[0]||'';
export const partEffects=(key,id)=>({...details[key]?.[index(id)]?.[1]});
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
 effects.durability=Math.min(.65,effects.durability);return effects;
}
export function vehicleMass(car,raw={}){
 const [stockKg,originalEngineKg]=masses[car]||[1500,180],candidate=typeof raw.swap==='string'&&Object.hasOwn(ENGINE_SWAPS,raw.swap)?ENGINE_SWAPS[raw.swap]:null;
 const swap=candidate?.cars.includes(car)?candidate:null,conversionKg=swap?20:0,engineKg=swap?.massKg??originalEngineKg;
 const massKg=Math.round((stockKg-originalEngineKg+engineKg+conversionKg+buildEffects(raw).mass)*10)/10;
 return {massKg,stockKg,engineKg,conversionKg,deltaKg:Math.round((massKg-stockKg)*10)/10,estimated:true};
}
