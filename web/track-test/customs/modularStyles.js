import {hasBumperFit,replacementBumperOptions} from './bodyBumperCatalog.js';
// Stable cosmetic IDs; used by both client and server.
export const MODULAR_OPTIONS=Object.freeze({
 roof:[['original','Solid roof'],['single','Single glass sunroof'],['double','Double glass sunroof']],
 tint:[['original','Factory glass'],['light','Light smoke'],['medium','Medium smoke'],['dark','Dark privacy']],
 front:[['original','Original front bumper'],['street','Street bumper · replaces factory'],['sport','Sport front lip'],['track','Track splitter'],...replacementBumperOptions],
 rear:[['original','Original rear bumper'],['street','Street bumper · replaces factory'],['sport','Sport rear valance'],['track','Rear diffuser'],...replacementBumperOptions],
 skirts:[['original','Slim restoration sills · preview'],['imported','Imported oversized skirts'],['sport','Sport skirts'],['track','Track side extensions']],
 exhaust:[['original','Original exhaust'],['single','Single polished tip'],['twin','Twin polished tips'],['burnt','Burnt titanium tip']],
 lamps:[['original','Original lights'],['clear','Clear headlight lenses'],['smoke','Smoked headlight lenses']],
 tails:[['original','Original rear lights'],['red','Red tail lights'],['smoke','Smoked tail lights']],
 spoiler:[['original','No spoiler (stock)'],['imported','Original imported spoiler'],['lip','Hatch lip extension'],['wing','Track wing']],
 mirrors:[['original','Original mirrors'],['paint','Body colour'],['black','Gloss black']]
});
export const stockSetup=()=>({roof:'original',tint:'original',front:'original',rear:'original',skirts:'original',exhaust:'original',lamps:'original',tails:'original',spoiler:'original',mirrors:'original',height:0});
export function modularSetup(value,defaultHeight=0){
 const src=value&&typeof value==='object'?value:{},out={};
 for(const [key,options] of Object.entries(MODULAR_OPTIONS))out[key]=options.some(([id])=>src[key]===id)?src[key]:'original';
 out.height=Number.isFinite(src.height)?Math.max(-20,Math.min(65,Math.round(src.height/5)*5)):defaultHeight;return out;
}

export function modularOptionsFor(id,key){return MODULAR_OPTIONS[key].map(([value,label])=>[value,key==='skirts'&&value==='original'&&id!=='bmw-e36'?'Original source sills':label]).filter(([value])=>(value!=='imported'||id==='bmw-e36'||key==='spoiler')&&(!['touring','circuit'].includes(value)||hasBumperFit(id,key)));}
