// Dedicated, original swap voices; never mutate the stock fleet presets.
// Resonances are game sound-design estimates, not manufacturer recordings.
const voice=(label,cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,boost=false,extra={})=>({label,engine:'performance',boost,limiter:12000,gears:6,config:{cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,turbo:boost?.75:0,...extra}});
const four=[0,0,1,1],six=[0,0,1,0,1,1],v8=[0,1,0,1,1,0,1,0];
export const SWAP_VOICES=Object.freeze({
 'swap-vw-20t':voice('2.0 TFSI · turbo four',4,four,2,[91,248,715],.0095,1.92,1.03,.16,.4,[355,590],'single'),
 'swap-vw-32vr6':voice('3.2 VR6 · narrow-angle six',6,six,3.2,[73,192,555],.0116,2.12,1.12,.14,.34,[320,590]),
 'swap-honda-b16a2':voice('B16A2 · VTEC',4,four,1.6,[112,305,870],.008,1.76,1.14,.19,.39,[395,650],false,{camRpm:5500,camStrength:1.05,swapVtec:true,camIntakeHz:1250}),
 'swap-honda-b16b':voice('B16B Type R · VTEC',4,four,1.6,[128,365,1050],.0068,1.65,1.25,.23,.43,[445,780],false,{camRpm:5800,camStrength:1.15,swapVtec:true,camIntakeHz:1250}),
 'swap-honda-b18c':voice('B18C · VTEC',4,four,1.8,[98,275,805],.0089,1.96,1.12,.17,.34,[365,650],false,{camRpm:5700,camStrength:1.05,swapVtec:true,camIntakeHz:1250}),
 'swap-honda-k20':voice('K20A · i-VTEC',4,four,2,[108,310,920],.008,1.91,1.19,.20,.4,[400,730],false,{camRpm:5800,camStrength:1.08,swapVtec:true,camIntakeHz:1250}),
 'swap-honda-k20c1':voice('K20C1 · VTEC turbo',4,four,2,[80,228,670],.0103,2.10,1.07,.15,.35,[340,590],'single',{camRpm:4800,camStrength:.30}),
 'swap-honda-f20c':voice('F20C · high-rev VTEC',4,four,2,[143,395,1180],.0063,1.7,1.32,.24,.44,[465,840],false,{camRpm:6000,camStrength:1.2,swapVtec:true,camIntakeHz:1250}),
 'swap-toyota-2jz':voice('2JZ-GTE · twin-turbo inline-six',6,six,3,[83,245,745],.0108,2.08,1.05,.15,.37,[345,610],'parallel'),
 'swap-bmw-s54':voice('S54 · metallic naturally aspirated six',6,six,3.2,[152,440,1390],.0064,1.55,1.31,.32,.57,[490,930],false,{pulseStrengths:[1,.95,1.03,.93,1.04,.98]}),
 'swap-bmw-s65':voice('S65 · high-rev V8',8,v8,4,[112,335,1040],.0072,1.80,1.25,.23,.48,[450,820]),
 'swap-nissan-rb26':voice('RB26DETT · sharp twin-turbo six',6,six,2.6,[114,322,1030],.0078,1.87,1.25,.22,.48,[415,770],'parallel'),
 'swap-nissan-vr38':voice('VR38DETT · deep twin-turbo V6',6,[0,1,0,1,0,1],3.8,[65,175,480],.012,2.2,1.05,.12,.32,[295,550],'parallel'),
 'swap-audi-25t':voice('2.5 TFSI · five-cylinder',5,[0,1,0,1,0],2.5,[94,255,775],.0094,2.03,1.18,.19,.49,[390,710],'single',{pulseStrengths:[1,.88,1.08,.93,1.02]}),
 'swap-mazda-13b':{label:'13B-REW · twin-rotor turbo',engine:'rotary-13b',config:{rotors:2,turbo:.8},limiter:8000,gears:5},
 'swap-chevrolet-v8':voice('5.7 pushrod V8 · cross-plane rumble',8,v8,5.7,[60,162,455],.0138,2.22,1.02,.13,.29,[290,520],false,{pulseStrengths:[1,.72,1.12,.85,.96,1.13,.82,.97]})
});
export function swapAudioProfile(id,limiter){const voice=SWAP_VOICES['swap-'+id];if(!voice)throw Error('Missing dedicated swap sound '+id);return {mode:'synthesis',limiter,cylinders:voice.config.cylinders||2,forcedInduction:!!voice.boost||!!voice.config.turbo,gearClick:true,synthesis:{...voice.config,previewVoice:'swap-'+id,limiter},label:voice.label+' · original swap synthesis (approximation)'};}

// Engine-specific ignition-cut cadence (artistic estimates, not measured ECU maps).
export const SWAP_CUTS=Object.freeze({
 'swap-vw-20t':[10.5,.47], 'swap-vw-32vr6':[8,.47], 'swap-honda-b16a2':[13,.48], 'swap-honda-b16b':[15,.46], 'swap-honda-b18c':[12,.48], 'swap-honda-k20':[14,.47], 'swap-honda-k20c1':[11,.49], 'swap-honda-f20c':[16,.45], 'swap-toyota-2jz':[9.5,.45], 'swap-bmw-s54':[12.5,.49], 'swap-bmw-s65':[15,.48], 'swap-nissan-rb26':[10,.46], 'swap-nissan-vr38':[9,.49], 'swap-audi-25t':[10.8,.46], 'swap-mazda-13b':[12,.43], 'swap-chevrolet-v8':[7,.44]
});
