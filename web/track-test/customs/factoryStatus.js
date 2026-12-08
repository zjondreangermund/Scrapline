const BMW_PREVIEW_MODELS=new Set(['bmw-m3-e30','bmw-m3-e46','bmw-e39','bmw-m4-f82','bmw-z4-35is']);
// Source-asset audit, not an assertion that an untouched import is factory.
export const MODIFIED_SOURCE_MODELS=Object.freeze({
 'golf-mk1':'tuned Golf body and wheels',
 'bmw-m3-e92':'stanced E92',
 'bmw-e36':'street E36 bodywork and wheels',
 'bmw-m3-e46':'AC Schnitzer / GTR-style E46',
 'camaro-ss-1967':'drag Camaro',
 'honda-s2000':'Pandem widebody S2000',
 'audi-rs7-r-2022':'ABT RS7-R'
});
export function factoryStatus(id){
 if(id==='bmw-e36')return 'FACTORY RESTORATION IN PROGRESS · Standard coupe exterior: plain bumpers, glass-covered headlights, 15-inch wheels, black mouldings, clear glass, amber/red rear lights and no wing. Visual verification pending.';
 if(id==='bmw-m3-e92')return 'FACTORY RESTORATION IN PROGRESS · Matching painted subpanels and corrected front/rear Style 260M wheel trial. Imported panel finish remains in Body kits. Body, stance and cabin review pending.';
 if(id==='bmw-m3-e30')return 'FACTORY RESTORATION IN PROGRESS · Curved red / amber / white rear lenses installed; imported lenses remain in Lights. Style 5 wheel trial in Wheels. Cabin, brakes and remaining body review pending.';
 if(BMW_PREVIEW_MODELS.has(id))return 'FACTORY RESTORATION IN PROGRESS · Model-specific wheel fit trial in Wheels; original bodywork and imported wheels retained. Full body, trim, suspension and interior verification pending.';
 if(MODIFIED_SOURCE_MODELS[id])return 'FACTORY BASE PENDING · Current '+MODIFIED_SOURCE_MODELS[id]+' retained for modification options.';
 return 'FACTORY REVIEW PENDING · Reset clears game upgrades; the source model still needs factory verification.';
}

export function factoryReadiness(id){
 const parts=id==='bmw-e36'?['front','rear','lamps','tails','skirts','wheels','spoiler','mouldings','tint']:id==='bmw-m3-e30'?['tails']:id==='bmw-m3-e92'?['panel-finish']:[];
 const stage=id==='bmw-e36'?'standard-exterior-review':id==='bmw-m3-e30'?'rear-lenses-and-wheel-review':id==='bmw-m3-e92'?'paint-and-wheel-review':BMW_PREVIEW_MODELS.has(id)?'wheel-fit-preview':'factory-base-pending';
 return {vehicle:id,factoryReady:false,stage,parts,modifiedSource:!!MODIFIED_SOURCE_MODELS[id]};
}
