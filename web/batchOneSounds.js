// Original synthesis matching engine layout, not factory recordings.
const voice=(label,cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,boost,limiter,gears,extra={})=>({label,engine:'performance',boost,limiter,gears,config:{cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,turbo:0,...extra}});
export const BATCH_ONE_VOICES={
 'g63-v8tt':voice('G63 AMG · twin-turbo V8',8,[0,1,0,1,1,0,1,0],4,[65,185,545],.013,2.2,.98,.12,.38,[300,490],'parallel',6500,7),
 'a45-turbo4':voice('A45 AMG · 2.0 turbo four',4,[0,0,0,0],2,[119,338,1010],.009,1.9,1.15,.23,.45,[400,690],'single',7000,7),
 'z4-n54':voice('Z4 sDrive35is · 3.0 twin-turbo inline-six',6,[0,0,0,0,0,0],3,[98,285,835],.010,2,1.04,.17,.46,[360,600],'parallel',7000,7),
 'focus-turbo5':voice('Focus ST · 2.5 turbo five-cylinder',5,[0,0,0,0,0],2.5,[79,225,670],.011,2.1,1.11,.19,.43,[340,580],'single',6800,6,{firingOrder:[1,2,4,5,3]})
};
