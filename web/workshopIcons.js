import {partIcon as originalIcon} from '/workshopIcons.js';
export function partIcon(group,id){
 if(!id.startsWith('e36-'))return originalIcon(group,id);
 let body='';const stroke=' stroke="#cad6df" stroke-width="2" fill="#27343e"';
 if(group==='mod-rear')body='<path d="M8 22Q50 8 92 22L88 52H12Z"'+stroke+'/><path d="M17 32H34V39H17ZM66 32H83V39H66Z" fill="#080e13"/><path d="M12 '+(id==='e36-aero'?'44':'40')+'H88V51H12Z" fill="#101920"/>';
 else if(group==='mod-front')body='<path d="M8 22Q50 8 92 22L88 52H12Z"'+stroke+'/>'+(id==='e36-aero'?'<path d="M18 33H82L78 46H22Z" fill="#080e13"/>':'<path d="M13 32H32V47H13ZM38 30H62V47H38ZM68 32H87V47H68Z" fill="#080e13"/>');
 else if(group==='mod-skirts')body='<path d="M10 32Q50 '+(id==='e36-blade'?'55':'18')+' 90 30L85 45Q50 52 12 43Z"'+stroke+'/>';
 else if(group==='mod-lamps')body='<path d="M8 17H92V51H8Z"'+stroke+'/>'+[33,68].map(x=>'<circle cx="'+x+'" cy="34" r="'+(id==='e36-halo'?'13':'10')+'" fill="#7696ad" stroke="#ecf8ff" stroke-width="3"/>').join('');
 else if(group==='mod-tails')body='<path d="M8 17H92V51H8Z" fill="'+(id==='e36-clear'?'#c4d5da':'#52181d')+'" stroke="#92a4b0"/><path d="M12 37H88" stroke="#bb4d5a" stroke-width="9"/>';
 else if(group==='mod-spoiler')body=id==='e36-lip'||id==='e36-ducktail'?'<path d="M10 42Q50 '+(id==='e36-lip'?'34':'8')+' 90 37L87 49H12Z"'+stroke+'/>':'<path d="M8 19Q50 10 92 19L90 27H10ZM28 27L36 26V52H28ZM66 26H74V52H66Z"'+stroke+'/>';
 return body?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 68">'+body+'</svg>'):originalIcon(group,id);
}
