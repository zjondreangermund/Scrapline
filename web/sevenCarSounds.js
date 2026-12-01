// Original engine-layout-inspired exhaust designs; no factory recordings claimed.
const inline4=[0,0,1,1],v8=[0,1,0,1,1,0,1,0];
const voice=(label,cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,boost=false)=>({label,engine:'performance',boost,limiter:12000,gears:6,config:{cylinders,banks,displacement,exhaust,tail,body,bark,edge,balance,cutoff,turbo:0}});
export const SEVEN_CAR_VOICES={
 'mk1-1600':voice('1976 Golf GTI · 1.6 four-cylinder',4,inline4,1.6,[105,285,760],.008,1.65,1.0,.13,.48,[360,520]),
 'mk2-16v':voice('Golf GTI Mk2 · crisp four-cylinder',4,inline4,1.8,[119,325,870],.007,1.6,1.10,.17,.51,[400,590]),
 'r32-vr6':voice('Golf R32 · deep VR6 growl',6,[0,0,1,0,1,1],3.2,[68,185,530],.012,2.0,.88,.10,.31,[300,420]),
 'mk5-turbo4':voice('Golf GTI Mk5 · rounded turbo four',4,inline4,2,[87,240,650],.010,1.86,.86,.10,.42,[330,440],'single'),
 'clubsport-turbo4':voice('Golf Clubsport · sharp turbo-four bark',4,inline4,2,[102,290,785],.008,1.78,1.12,.18,.44,[390,600],'single'),
 'turbo4-r':voice('2025 Golf R · deep turbo-four exhaust',4,inline4,2,[76,210,600],.011,1.98,.97,.13,.36,[330,510],'single'),
 'camaro-v8':voice('Camaro SS drag · heavy V8 lope',8,v8,6.5,[58,145,410],.014,2.15,.86,.12,.27,[290,450])
};
