export const RANKING_METRICS=Object.freeze([
 {id:'quarter',label:'¼ mile',group:'splits',key:'quarter'},
 {id:'eightHundred',label:'800 m',group:'splits',key:'eightHundred'},
 {id:'zero100',label:'0–100 km/h',key:'zero100'},
 {id:'hundred200',label:'100–200 km/h',key:'hundred200'},
 {id:'zero200',label:'0–200 km/h',key:'zero200'},
 {id:'sixty',label:'60 ft',group:'splits',key:'sixty'},
 {id:'eighth',label:'⅛ mile',group:'splits',key:'eighth'}
].map(Object.freeze));
export const rankingMetric=id=>RANKING_METRICS.find(m=>m.id===id)||RANKING_METRICS[0];
export const metricSeconds=(stats,m)=>m.group?stats?.[m.group]?.[m.key]:stats?.[m.key];
export function rankingMonth(date=new Date(),offset=0){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Windhoek',year:'numeric',month:'2-digit'}).formatToParts(date),year=Number(parts.find(p=>p.type==='year').value),month=Number(parts.find(p=>p.type==='month').value);const d=new Date(Date.UTC(year,month-1+offset,1));return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0');}
