import {cloneEngineReplica} from './engineReplicas.js';
import {INTERNAL_COMPONENTS} from './engineInternals3D.js';
import {createEngineAssembly} from './engineModels.js';
import {ENGINE_PARTS,ENGINE_SWAPS,engineSetup} from './engineUpgrades.js';
// Stylized original reference models, not dimensionally verified factory replicas.
export const ENGINE_FAMILIES=Object.freeze({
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
 const root=createEngineAssembly(engineSetup({[key]:id}),family),pattern=Object.hasOwn(INTERNAL_COMPONENTS,key)?INTERNAL_COMPONENTS[key]:componentNames[key];
 const kept=new Set(root.children.filter(o=>pattern.test(o.name))),materials=new Set([...kept].map(o=>o.material));
 for(const o of [...root.children])if(!kept.has(o)){o.removeFromParent();o.geometry?.dispose();if(!materials.has(o.material))o.material?.dispose();}
 return kept.size?root:null;
}
