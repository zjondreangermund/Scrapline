import {partIcon} from './workshopIcons.js';
import {ENGINE_PARTS,engineMultiplier,partDescription} from './engineUpgrades.js';
// Preserve the existing fitting controls and event handlers. Move their cells
// into category panels and make each select a visual, horizontally scrollable row.
export function createWorkshop(doc,{focus=()=>{},renderRim=()=>null,renderPart=()=>null,onCategory=()=>{},onEngineFilter=()=>{},onReassemble=()=>{}}={}){
 const $=id=>doc.getElementById(id),editor=$('customization'),tabs=$('workshop-tabs'),host=$('workshop-panels');
 const groups=[
  ['wheels','Wheels',['rim-style','wheels-btn','mod-height'],'side'],
  ['body','Body kits',['bonnet-style','mod-front','mod-rear','mod-skirts','mod-spoiler','mod-exhaust','mod-mirrors','mod-mouldings','mod-roof','bonnet-btn'],'side'],
  ['cabin','Interior',['interior-style','mod-tint'],'side'],
  ['lights','Lights',['lights-btn','mod-lamps','mod-tails'],'front'],
  ['paint','Paint & livery',['paint-swatches','airbrush-open'],null],
  ['engine','Engine',[...Object.keys(ENGINE_PARTS).map(k=>'engine-'+k),'engine-swap'], 'front'],
  ['settings','Settings',['render-quality'],null]
 ];
 const rows=[],panels=new Map(),buttons=new Map();let active='wheels',thumbnailRun=0,thumbnailFamily='',engineFilter='tools';const engineFields=new Map();let engineNav;
 function optionCard(el,option){const card=doc.createElement('button');card.type='button';card.className='part-card';card.dataset.part=option.value;const img=doc.createElement('img');img.alt='';img.src=partIcon(el.id,option.value);const title=doc.createElement('span');title.textContent=option.textContent;card.append(img,title);card.onclick=()=>{if(el.disabled)return;el.value=option.value;el.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}));sync();};return card;}
 function wrapSelect(el){
  const row=doc.createElement('div');row.className='part-row';row.setAttribute('role','group');row.setAttribute('aria-label',el.getAttribute('aria-label')||el.closest('.custom-cell')?.querySelector('label')?.textContent||el.id);
  for(const option of el.options)row.append(optionCard(el,option));
  const detail=doc.createElement('p');detail.className='engine-part-description';detail.style.cssText='font:400 12px/1.5 system-ui;margin:8px 0;color:#d9e2e9;white-space:normal';detail.hidden=!el.id.startsWith('engine-');el.classList.add('workshop-native');el.after(row,detail);rows.push({el,row,detail});
 }
 for(const [id,title,ids,view] of groups){
  const tab=doc.createElement('button');tab.type='button';tab.textContent=title;tab.className='workshop-tab';tab.onclick=()=>{select(id);if(view)focus(view);};tabs.append(tab);buttons.set(id,tab);
  const panel=doc.createElement('section');panel.className='workshop-category';panel.dataset.category=id;host.append(panel);panels.set(id,panel);
  for(const field of ids){const el=$(field);if(!el)continue;const cell=el.closest('.custom-cell')||el.closest('.graphics-setting')||el;panel.append(cell);if(el.tagName==='SELECT'&&field!=='render-quality')wrapSelect(el);}
  if(id==='engine'){
   const groups=[['tools','Engine bay',[$('engine-summary')]],['swap','Swap',[$('engine-swap')?.closest('.custom-cell')]],['external','Intake / fuel', ['intake','exhaust','fuel','cooling','ecu','flywheel'].map(k=>$('engine-'+k)?.closest('.custom-cell'))],['internals','Internals',['internals','pistons','rods','crankshaft','camshafts','valves','bearings','gasket','oilpump','timing'].map(k=>$('engine-'+k)?.closest('.custom-cell'))],['gearbox','Gearbox',[editor.querySelector('.gearbox-upgrade')]],['tune','Tune',[$('tuning-studio')]]];
   engineNav=doc.createElement('nav');engineNav.className='engine-subfilters';engineNav.setAttribute('aria-label','Engine filters');
   for(const [key,label,cells] of groups){engineFields.set(key,cells.filter(Boolean));const button=doc.createElement('button');button.type='button';button.dataset.engineFilter=key;button.textContent=label;button.onclick=()=>{filterEngine(key);thumbnails();};engineNav.append(button);for(const cell of cells.filter(Boolean))panel.append(cell);}
   const assemble=doc.createElement('button');assemble.type='button';assemble.className='engine-reassemble';assemble.textContent='REASSEMBLE';assemble.onclick=()=>onReassemble();engineNav.append(assemble);panel.prepend(engineNav);filterEngine('tools');
  }
  if(id==='settings'){panel.append(editor.querySelector('.editor-foot'),$('audio-status'),$('audio-credit'));}
 }
 for(const node of [...editor.querySelectorAll(':scope > .custom-grid,:scope > .modular-editor,:scope > .local-note')])node.hidden=true;
 function filterEngine(key){engineFilter=key;for(const [k,cells] of engineFields)for(const cell of cells)cell.hidden=k!==key;for(const b of engineNav?.children||[])b.setAttribute('aria-pressed',String(b.dataset.engineFilter===key));if(active==='engine')onEngineFilter(key);}
 function showField(field){const el=$(field)?.closest('.custom-cell');select(el?.closest('.workshop-category')?.dataset.category||'engine');for(const [k,cells] of engineFields)if(cells.includes(el)){filterEngine(k);break;}thumbnails();el?.scrollIntoView?.({block:'nearest'});}
 function sync(){for(const {el,row,detail} of rows){if(detail&&!detail.hidden)detail.textContent=el.selectedOptions[0]?.dataset.description||partDescription(el.id.replace(/^engine-/,''),el.value);const cards=new Map([...row.children].map(card=>[card.dataset.part,card]));for(const option of el.options){let card=cards.get(option.value);if(!card){card=optionCard(el,option);row.append(card);}card.querySelector('span').textContent=option.textContent;}for(const card of row.children){card.hidden=![...el.options].some(option=>option.value===card.dataset.part);card.disabled=el.disabled||card.hidden;card.setAttribute('aria-pressed',String(card.dataset.part===el.value));}}}

 function select(id){active=id;for(const [k,p] of panels){p.hidden=k!==id;buttons.get(k).setAttribute('aria-pressed',String(k===id));}sync();onCategory(id);}
 function refreshEngineThumbnails(family){if(family===thumbnailFamily)return;thumbnailFamily=family;for(const {el,row} of rows)if(el.id.startsWith('engine-'))for(const card of row.children){delete card.dataset.rendered;card.querySelector('img').src=partIcon(el.id,card.dataset.part);}thumbnails();}
 function thumbnails(){const run=++thumbnailRun,category=active;const queue=rows.filter(r=>r.row.closest('.workshop-category')?.dataset.category===category&&!r.row.closest('.custom-cell')?.hidden&&(r.el.id==='rim-style'||r.el.id.startsWith('engine-'))).flatMap(r=>[...r.row.children].filter(c=>!c.dataset.rendered&&c.dataset.part!=='original').map(card=>({card,field:r.el.id})));const next=()=>{if(run!==thumbnailRun||!queue.length||!doc.body.classList.contains('editor-open')||active!==category)return;const {card,field}=queue.shift();try{const src=field==='rim-style'?renderRim(card.dataset.part):renderPart(field,card.dataset.part);if(src){card.querySelector('img').src=src;card.dataset.rendered='1';}}catch{}if(queue.length&&doc.body.classList.contains('editor-open'))doc.defaultView.requestAnimationFrame?.(next);};if(queue.length&&doc.body.classList.contains('editor-open'))doc.defaultView.requestAnimationFrame?.(next);}
 select('wheels');return {sync,select,showField,thumbnails,refreshEngineThumbnails};
}
