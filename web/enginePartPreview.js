import * as T from 'three';
import {cloneEngineReplica} from './engineReplicas.js';
import {INTERNAL_COMPONENTS} from './engineInternals3D.js';
import {createEngineAssembly} from './engineModels.js';
import {ENGINE_PARTS,ENGINE_SWAPS,engineSetup,specialistPart,partVisualGrade} from './engineUpgrades.js';
// Stylized original reference models, not dimensionally verified factory replicas.
export const ENGINE_FAMILIES=Object.freeze({
 'bmw-s54':{name:'BMW six-cylinder reference',layout:'inline-six'},
 'bmw-s65':{name:'BMW V8 reference',layout:'v8'},
 'nissan-vr38':{name:'Nissan turbo V6 reference',layout:'turbo-v6'},
 'audi-five':{name:'Audi turbo-five reference',layout:'turbo-five'},
 'mazda-rotary':{name:'Mazda rotary reference',layout:'rotary'},
 'vw-8v':{name:'VW 1.8 8V reference',layout:'inline-four'},
 'vw-vr6':{name:'VW VR6 reference',layout:'vr6'},
 'honda-b16':{name:'Honda B-series VTEC reference',layout:'b16'},
 'honda-k20':{name:'Honda K20 reference',layout:'k20'},
 'toyota-2jz':{name:'Toyota 2JZ turbo reference',layout:'turbo-six'},
 'vw-20t':{name:'VW 2.0 turbo reference',layout:'turbo-four'}
});
export function familyForCar(id){
 if(id==='golf-mk1'||id==='golf-gti-mk1-1976'||id==='golf-gti-mk2')return 'vw-8v';
 if(id==='golf-r32-mk4')return 'vw-vr6';
 if(id==='golf-gti-mk5'||id==='golf-mk7'||id==='golf-clubsport-mk7'||id==='golf-r-2025')return 'vw-20t';
 if(['honda-ek9-2000','honda-civic-si-1999','honda-ek9-1998','honda-db8'].includes(id))return 'honda-b16';
 if(id==='honda-dc5')return 'honda-k20';
 if(['bmw-m3-e92','bmw-e39','camaro-ss-1967'].includes(id))return 'bmw-s65';
 if(['bmw-e36','bmw-m3-e30','bmw-m3-e46'].includes(id))return 'bmw-s54';
 if(['bmw-m4-f82','bmw-z4-35is','skyline-r33'].includes(id))return 'toyota-2jz';
 if(id==='skyline-r35')return 'nissan-vr38';
 if(['audi-rs3-2018','audi-tt-rs-2010','ford-focus-st-2006'].includes(id))return 'audi-five';
 if(id==='mazda-rx7')return 'mazda-rotary';
 if(id==='supra-mk4')return 'toyota-2jz';
 return null;
}
const componentNames={
 intake:/^(FactoryAirbox|ConeAirFilter|FilterPleat|IntakePipe|IntakeRunner|IntakePlenum)/,
 exhaust:/^(ExhaustHeader|TurboCompressor|TurboInlet|TurboTurbine|ChargePipe)/,
 fuel:/^(FuelRail|Injector)/,
 cooling:/^(RadiatorCore|RadiatorFin|CoolantHose|OilCooler|OilHose)/,
 ecu:/^ECU/,
 flywheel:/^(Flywheel|ClutchHousing)/,
 internals:/^(Piston|ConnectingRod|Camshaft|CamLobe|Crankshaft|Valve|Bearing|HeadGasket|OilPump|Timing)/
};
export function enginePartPreview(field,id,carId='golf-mk1',mods={}){
 const key=field.replace(/^engine-/,'');
 if(key==='swap'){const replica=cloneEngineReplica(id);if(replica)return replica;const spec=id==='stock'?ENGINE_FAMILIES[familyForCar(carId)]:Object.hasOwn(ENGINE_SWAPS,id)?ENGINE_SWAPS[id]:null;return spec?createEngineAssembly(engineSetup({}),spec):null;}
 if(!Object.hasOwn(ENGINE_PARTS,key))return null;
 const family=Object.hasOwn(ENGINE_SWAPS,mods.swap)?ENGINE_SWAPS[mods.swap]:ENGINE_FAMILIES[familyForCar(carId)]||ENGINE_FAMILIES['vw-8v'];
 const root=createEngineAssembly(engineSetup({[key]:partVisualGrade(key,id)}),family),pattern=Object.hasOwn(INTERNAL_COMPONENTS,key)?INTERNAL_COMPONENTS[key]:componentNames[key];
 const kept=new Set(root.children.filter(o=>pattern.test(o.name))),materials=new Set([...kept].map(o=>o.material));
 for(const o of [...root.children])if(!kept.has(o)){o.removeFromParent();o.geometry?.dispose();if(!materials.has(o.material))o.material?.dispose();}
 const specialist=specialistPart(key,id);if(specialist){const brand=id.split('-')[0],finishes={aerovex:'#86a7bb',ironforge:'#7d7c75',redline:'#b55f57',torquelab:'#bba77c',fluxline:'#7397a5',pulsegrid:'#a39ac6',frostline:'#a7d2d4',veloforge:'#c3c7cc',sealcore:'#8b9e82'},tint=finishes[brand]||'#929da4',materials=new Map();for(const o of kept){const old=o.material;if(!materials.has(old)){const m=old.clone();m.color.lerp(new T.Color(tint),id.includes('-alpha-')?.67:.38);materials.set(old,m);}o.material=materials.get(old);}for(const m of materials.keys())m.dispose();root.userData.partVariant=id;root.userData.partBrand=brand;root.userData.referenceFinish=true;}return kept.size?root:null;
}
