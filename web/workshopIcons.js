// Small original product illustrations; no external image services.
// Actual geometry is previewed on the car. Wheel mesh thumbnails can replace
// the schematic when the existing WebGL renderer is available.
const svg=body=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 68"><defs><linearGradient id="m" x2="1" y2="1"><stop stop-color="#edf2f6"/><stop offset=".48" stop-color="#65717f"/><stop offset="1" stop-color="#bec9d4"/></linearGradient></defs>'+body+'</svg>');
const line=(d,fill='#aab7c4')=>'<path d="'+d+'" fill="'+fill+'" stroke="#414d59" stroke-width="1.5" stroke-linejoin="round"/>';
export function partIcon(group,id){
 const stock=['stock','original'].includes(id),dark=id==='black'||id==='dark'||id==='smoke',metal='url(#m)',trim=dark?'#323d48':metal;
 if(group==='rim-style'){
  const n=({'classic-mesh':12,'basketweave':16,'deep-dish':5,'dish-four':4,'motorsport':6,'split-spoke':10,'turbofan':18,'steelie':10,'stock-steel':12,'rally-eight':8,'directional':7})[id]||5;
  let body='<circle cx="50" cy="34" r="30" fill="#11151b" stroke="#8793a0" stroke-width="2"/><circle cx="50" cy="34" r="25" fill="#222c36" stroke="url(#m)" stroke-width="3"/>';
  for(let i=0;i<n;i++)body+='<path d="M47 29 L46 11 L54 11 L53 29Z" fill="'+(id==='classic-mesh'?'#c7a56c':metal)+'" transform="rotate('+i*360/n+' 50 34)"/>';
  return svg(body+'<circle cx="50" cy="34" r="8" fill="url(#m)"/><circle cx="50" cy="34" r="3" fill="#27323d"/>');
 }
 if(group==='interior-style'){const c=({red:'#b43b48',tan:'#b98c60',blue:'#4267a0',black:'#35373b'})[id]||'#76787c';return svg(line('M29 12 Q29 6 43 7 L51 33 L66 39 L69 54 L29 54 L22 43 L29 32Z',c)+line('M32 53H70L72 60H28Z','#4b545e'));}
 if(group==='bonnet-style'||group==='mod-roof'){let body=line('M26 9H74L87 58H13Z',id==='carbon'?'#242c33':metal);if(!stock){if(group==='mod-roof')body+=line('M31 18H69L73 40H27Z','#203849')+(id==='double'?line('M29 44H71L74 53H26Z','#203849'):'');else if(id==='vented')body+=line('M29 28H42V46H29Z','#263039')+line('M58 28H71V46H58Z','#263039');else if(id==='scoop')body+=line('M38 25H62L67 43H33Z','#263039');}return svg(body);}
 if(group==='mod-exhaust'||group==='engine-exhaust')return svg(line('M11 42L55 20L67 38L23 56Z',metal)+'<ellipse cx="66" cy="29" rx="13" ry="15" fill="url(#m)" transform="rotate(-22 66 29)"/><ellipse cx="66" cy="29" rx="8" ry="10" fill="#171e26"/>'+(id==='twin'?'<ellipse cx="83" cy="38" rx="10" ry="12" fill="url(#m)"/><ellipse cx="83" cy="38" rx="6" ry="8" fill="#171e26"/>':''));
 if(group==='mod-lamps'||group==='mod-tails')return svg(line('M13 18H87V49H13Z',dark?'#444b54':group==='mod-tails'?'#a32932':'#d6e3ed')+'<path d="M20 24H80M20 32H80M20 40H80" stroke="#7d8996" stroke-width="2"/>');
 if(group==='mod-tint')return svg(line('M27 15H71L87 51H13Z',({original:'#b7cbd8',light:'#8399ab',medium:'#556574',dark:'#212c38'})[id]||trim));
 if(group==='mod-spoiler')return svg(stock?line('M13 40L86 35V44L13 49Z','#65717a'):line('M13 18L88 15V24L13 30Z',trim)+line('M28 29L36 26V49H28ZM69 25L77 23V49H69Z',trim));
 if(group==='mod-mirrors')return svg(line('M16 40L29 18Q68 8 81 28L77 43L36 48Z',trim)+line('M29 45L15 55L36 55L47 45Z','#39454e'));
 if(group==='engine-swap')return svg(line('M17 24L28 14H72L83 24V51H17Z',metal)+'<path d="M25 26H75M25 33H75M25 40H75" stroke="#b63543" stroke-width="5"/>');
 if(group==='engine-cooling')return svg(line('M18 14H82V54H18Z',metal)+'<path d="M26 20V49M34 20V49M42 20V49M50 20V49M58 20V49M66 20V49M74 20V49" stroke="#263039" stroke-width="3"/>');
 if(group==='engine-fuel')return svg(line('M15 24H85V32H15Z',metal)+'<path d="M25 32V51M42 32V51M59 32V51M76 32V51" stroke="#b63543" stroke-width="8"/>');
 if(group==='engine-flywheel')return svg('<circle cx="50" cy="34" r="25" fill="url(#m)"/><circle cx="50" cy="34" r="12" fill="#263039"/>');
 if(group==='engine-intake')return svg(line('M17 20H58L83 33V49H17Z',stock?'#39454e':metal)+'<path d="M24 24V45M31 24V45M38 24V45M45 24V45M52 24V45" stroke="#d49c54" stroke-width="3"/>');
 if(group==='engine-ecu')return svg(line('M18 18H82V50H18Z',metal)+'<path d="M30 24H70V43H30Z" fill="#263d36"/><path d="M34 29H64M34 35H64M34 40H55" stroke="#c7aa6c" stroke-width="2"/>');
 if(group==='engine-internals')return svg('<path d="M15 34H85" stroke="url(#m)" stroke-width="9"/>'+[23,40,57,74].map(x=>'<ellipse cx="'+x+'" cy="34" rx="6" ry="15" fill="url(#m)" transform="rotate(30 '+x+' 34)"/>').join(''));
 return svg(line('M9 23L30 17H70L91 23L87 49H13Z',trim)+line(stock?'M17 40H83V47H17Z':'M15 35H85L89 48H11Z','#222b34')+'<path d="M21 27H79" stroke="#c4d0d9" stroke-width="2"/>');
}
