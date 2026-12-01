// Individual original pressure-exhaust voices; no bright continuous oscillator tone.
const voice=(label,exhaust,tail,body,bark,edge,balance,cutoff,boost=false)=>({label,engine:'performance',boost,limiter:12000,gears:6,config:{cylinders:4,banks:[0,0,1,1],displacement:2,exhaust,tail,body,bark,edge,balance,cutoff,turbo:0}});
export const HONDA_HILUX_VOICES={
 'dc5-k20':voice('Integra DC5 · K-series exhaust bark',[104,280,790],.0087,1.86,1.08,.14,.36,[360,570]),
 'ek9-b16':voice('Civic EK9 2000 · B-series four',[115,315,840],.008,1.8,1.12,.15,.38,[380,590]),
 'si-b16':voice('Civic Si 1999 · rounded B-series four',[94,255,710],.0095,1.96,.94,.11,.34,[330,510]),
 'ek9-98-b16':voice('Civic Type R 1998 · dry B-series bark',[109,295,805],.0084,1.88,1.04,.13,.35,[350,560]),
 'db8-b18':voice('Integra DB8 · deeper B-series four',[87,235,675],.010,2.0,.99,.12,.31,[320,510]),
 's2000-f20':voice('S2000 Pandem · F-series high-rev exhaust',[119,330,910],.0075,1.86,1.18,.18,.37,[390,660]),
 'fk8-k20t':voice('Civic FK8 · K-series turbo exhaust',[82,225,640],.0105,2.04,.96,.12,.32,[320,500],'single'),
 'hilux-diesel':voice('Hilux · low turbo-diesel clatter',[57,145,390],.015,2.20,.74,.09,.24,[250,350],'single')
};

// Game-tuned cam crossover points: stronger intake/exhaust resonance on the
// naturally aspirated B/K/F engines; subtler exhaust-cam change on the turbo FK8.
for(const [id,rpm,strength] of [['dc5-k20',5800,1],['ek9-b16',5800,1],['si-b16',5500,.95],['ek9-98-b16',5800,1],['db8-b18',5700,1],['s2000-f20',6000,1.05],['fk8-k20t',4800,.36]])Object.assign(HONDA_HILUX_VOICES[id].config,{camRpm:rpm,camStrength:strength});
