import * as T from 'three';
const parts=[
 ['pistons',/piston|rings/i,'Pistons & rings','Compress the air-fuel mixture and transfer combustion force to the rods.'],
 ['rods',/connecting.?rod/i,'Connecting rods','Transfer piston force to the crankshaft.'],
 ['crankshaft',/crankshaft/i,'Crankshaft','Converts piston motion into rotating torque.'],
 ['camshafts',/camshaft/i,'Camshafts','Control when the intake and exhaust valves open.'],
 ['valves',/valve(?!cover)|spring/i,'Valves & springs','Control airflow through the cylinder head.'],
 ['bearings',/bearing/i,'Bearings','Support rotating shafts and reduce friction.'],
 ['gasket',/gasket/i,'Head gasket','Seals combustion chambers, coolant and oil passages.'],
 ['oilpump',/oil.?pump/i,'Oil pump','Circulates pressurized lubricant through the engine.'],
 ['timing',/timing|sprocket|drivebelt/i,'Timing drive','Synchronizes crankshaft and camshaft motion.'],
 ['intake',/intake|airbox|filter|turbo|compressor|throttlebody/i,'Intake / induction','Supplies air to the engine; upgraded parts can change power delivery.'],
 ['exhaust',/exhaust|header|manifold/i,'Exhaust','Routes exhaust gases away from the cylinders.'],
 ['fuel',/fuel|injector/i,'Fuel system','Supplies and meters fuel to the engine.'],
 ['cooling',/radiator|coolant|cooler/i,'Cooling system','Removes heat to maintain engine temperature.'],
 ['flywheel',/flywheel|clutch/i,'Clutch / flywheel','Transfers torque to the drivetrain and stores rotational energy.'],
 ['ecu',/ecu/i,'Engine control unit','Controls the engine’s fuel and ignition calibration.'],
 ['internals',/block|cylinderhead|valvecover|headbolt|sumpflange|sumpbolt|oilfillercap/i,'Engine assembly','Houses and protects the rotating assembly and valve train.']
];
export function classifyEnginePart(node,root){
 for(let o=node;o&&o!==root;o=o.parent){
  const key=o.userData?.internalPart;
  const part=parts.find(p=>p[0]===key)||parts.find(p=>p[1].test(o.name||''));
  if(part)return {key:part[0],title:part[2],description:part[3]};
 }
 return null;
}
function ancestors(node){const a=[];for(let o=node;o;o=o.parent)a.push(o);return a;}
export function bindWorkshopTouch({canvas,getCar,getCamera,getBonnet,isOpen,enabled,openEditor,selectCategory,showField,toggleBonnet,onEngineAction,isInstalled}){
 const doc=canvas.ownerDocument,ray=new T.Raycaster(),point=new T.Vector2();
 const overlay=doc.createElement('div');overlay.className='workshop-touch-overlay';overlay.hidden=true;
 const box=doc.createElement('section');box.className='workshop-touch-card';box.setAttribute('role','dialog');box.setAttribute('aria-label','Workshop part');
 const title=doc.createElement('h3'),detail=doc.createElement('p'),actions=doc.createElement('div'),hint=doc.createElement('small');hint.textContent='Tap anywhere outside to close';
 box.append(title,detail,actions,hint);overlay.append(box);doc.querySelector('.game').append(overlay);
 const close=()=>{overlay.hidden=true;};
 overlay.addEventListener('pointerdown',e=>e.stopPropagation());overlay.addEventListener('click',close);
 doc.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
 function show(t,d,choices){title.textContent=t;detail.textContent=d;actions.replaceChildren();for(const [label,fn] of choices){const b=doc.createElement('button');b.type='button';b.textContent=label;b.onclick=e=>{e.stopPropagation();close();fn();};actions.append(b);}overlay.hidden=false;}
 let start=null;
 canvas.addEventListener('pointerdown',e=>{if(start){start=null;return;}start={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};});
 canvas.addEventListener('pointercancel',()=>{start=null;});
 canvas.addEventListener('pointerup',e=>{
  const p=start;start=null;if(!p||p.id!==e.pointerId||Math.hypot(p.x-e.clientX,p.y-e.clientY)>8||performance.now()-p.t>550||!enabled())return;
  const car=getCar(),camera=getCamera();if(!car||!camera)return;
  const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
  point.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
  ray.setFromCamera(point,camera);car.updateWorldMatrix(true,true);
  const hit=ray.intersectObject(car,true).find(h=>ancestors(h.object).every(o=>o.visible!==false));if(!hit)return;
  const chain=ancestors(hit.object),bonnet=getBonnet();
  if(bonnet&&chain.includes(bonnet)){toggleBonnet();return;}
  const motor=chain.find(o=>o.name==='EngineAssembly');
  if(motor){
   if(isInstalled()){if(!isOpen())return;const part=classifyEnginePart(hit.object,motor);show(part?.title||'Engine',(part?part.description+' ':'')+'Remove the installed engine using the workshop hoist before rebuilding or swapping it.',[['Remove engine',()=>{openEditor();selectCategory('engine');onEngineAction();}]]);return;}
   const part=classifyEnginePart(hit.object,motor);
   if(part){show(part.title,part.description,[['View upgrades',()=>{openEditor();showField('engine-'+part.key);}]]);}
   else show('Engine on stand','Select a component to inspect it, or install the selected engine.',[['Install engine',()=>{openEditor();selectCategory('engine');onEngineAction();}],['View engine parts',()=>{openEditor();selectCategory('engine');}]]);
  }
 });
 return {close};
}

// Only recognized upgrade components are accented; no whole-car glow.
// Cache originals and restore when leaving the workshop.
export function createEngineHighlights(){
 let current=null,selected=null,records=[];
 function clear(){for(const {mesh,original,highlight} of records){if(mesh.material===highlight)mesh.material=original;highlight.dispose();}records=[];current=null;selected=null;}
 function update(motor){
  const key=motor?.userData.inspectedPart||null;if(motor===current&&key===selected)return false;clear();current=motor;selected=key;if(!motor||motor.userData.layout==='authored-stock')return true;
  motor.traverse(mesh=>{if(!mesh.isMesh||Array.isArray(mesh.material)||!mesh.material?.emissive)return;const part=classifyEnginePart(mesh,motor);if(!part)return;
   const original=mesh.material,highlight=original.clone();highlight.emissive.set('#d1ac64');highlight.emissiveIntensity=selected?(part.key===selected?0.65:0.035):.12;mesh.material=highlight;records.push({mesh,original,highlight});
  });return true;
 }
 return {update,clear};
}
