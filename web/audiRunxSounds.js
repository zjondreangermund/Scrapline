// Engine-layout-specific synthesis. These are not recordings of the original cars.
const voice=(label,cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,boost=false,extra={})=>({label,engine:'performance',boost,limiter:12000,gears:8,config:{cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,turbo:0,...extra}});
export const AUDI_RUNX_VOICES={
 'rs4-v8':voice('RS4 · 4.2 naturally aspirated V8',8,[0,1,0,1,1,0,1,0],4.2,[83,245,740],.0088,1.88,1.09,.17,.43,[390,650]),
 'rs7-v8tt':voice('ABT RS7-R · 4.0 twin-turbo V8',8,[0,1,0,1,1,0,1,0],4,[62,174,490],.0128,2.15,.91,.09,.36,[290,460],true),
 'rs3-i5':voice('RS3 · 2.5 turbo five-cylinder',5,[0,1,0,1,0],2.5,[89,238,700],.0099,1.96,1.10,.16,.48,[370,620],'single',{firingOrder:[1,2,4,5,3]}),
 'ttrs-i5':voice('TT RS · 2.5 turbo five-cylinder',5,[0,1,0,1,0],2.5,[76,209,615],.0112,2.04,1.04,.13,.43,[340,560],'single',{firingOrder:[1,2,4,5,3]}),
 'runx-2zz':voice('RunX · 1.8 VVTL-i four-cylinder',4,[0,0,1,1],1.8,[108,294,850],.0082,1.88,1.13,.16,.35,[375,610],false,{camRpm:6200,camStrength:1.05})
};

// Requested RS3-inspired R8 voicing: two five-cylinder banks, a deeper outlet
// and stronger low exhaust body. Original game synthesis, not a factory recording.
const rs3=AUDI_RUNX_VOICES['rs3-i5'];
AUDI_RUNX_VOICES['r8-v10']={...rs3,label:'R8 GT · RS3-inspired V10 roar',boost:false,config:{...rs3.config,cylinders:10,banks:[0,1,0,1,0,1,0,1,0,1],displacement:5.2,exhaust:[78,225,650],tail:.0105,body:2.12,bark:1.23,edge:.12,balance:.43,cutoff:[350,710],firingOrder:undefined,firingIntervals:[.75,1.25,.75,1.25,.75,1.25,.75,1.25,.75,1.25],pulseStrengths:[1,.94,1.04,.97,1.02,.96,1.06,.93,1.01,.98],rs3Roar:true}};
