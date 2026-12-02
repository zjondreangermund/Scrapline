// Engine-layout-specific synthesis. These are not recordings of the original cars.
const voice=(label,cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,boost=false,extra={})=>({label,engine:'performance',boost,limiter:12000,gears:8,config:{cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,turbo:0,...extra}});
export const AUDI_RUNX_VOICES={
 'rs4-v8':voice('RS4 · 4.2 naturally aspirated V8',8,[0,1,0,1,1,0,1,0],4.2,[83,245,740],.0088,1.88,1.09,.17,.43,[390,650]),
 'r8-v10':voice('R8 GT · 5.2 naturally aspirated V10',10,[0,1,0,1,0,1,0,1,0,1],5.2,[112,310,920],.0068,1.73,1.16,.20,.56,[440,760],false,{firingIntervals:[.75,1.25,.75,1.25,.75,1.25,.75,1.25,.75,1.25],pulseStrengths:[1,.94,1.04,.97,1.02,.96,1.06,.93,1.01,.98]}),
 'rs7-v8tt':voice('ABT RS7-R · 4.0 twin-turbo V8',8,[0,1,0,1,1,0,1,0],4,[62,174,490],.0128,2.15,.91,.09,.36,[290,460],true),
 'rs3-i5':voice('RS3 · 2.5 turbo five-cylinder',5,[0,1,0,1,0],2.5,[89,238,700],.0099,1.96,1.10,.16,.48,[370,620],'single',{firingOrder:[1,2,4,5,3]}),
 'ttrs-i5':voice('TT RS · 2.5 turbo five-cylinder',5,[0,1,0,1,0],2.5,[76,209,615],.0112,2.04,1.04,.13,.43,[340,560],'single',{firingOrder:[1,2,4,5,3]}),
 'runx-2zz':voice('RunX · 1.8 VVTL-i four-cylinder',4,[0,0,1,1],1.8,[108,294,850],.0082,1.88,1.13,.16,.35,[375,610],false,{camRpm:6200,camStrength:1.05})
};
