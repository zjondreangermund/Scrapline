// Protected E36-only options. Shared with private room validation, never public rooms.
export const E36_OPTIONS=Object.freeze({
 front:[['e36-aero','Aero bumper · wide intake'],['e36-mesh','Three-vent mesh bumper']],
 rear:[['e36-aero','Aero twin-vent rear bumper'],['e36-mesh','Deep sport rear bumper']],
 skirts:[['e36-sculpt','Sculpted curved skirts'],['e36-blade','Carbon blade skirts']],
 lamps:[['e36-projector','Clear projector headlights'],['e36-halo','Halo projector headlights']],
 tails:[['e36-clear','Clear rear light clusters'],['e36-dark','Dark red rear clusters']],
 spoiler:[['e36-lip','Low boot lip'],['e36-ducktail','Curved ducktail'],['e36-club','Club sport wing'],['e36-gt','Carbon GT wing']]
});
export const isE36Option=(slot,id)=>!!E36_OPTIONS[slot]?.some(([value])=>value===id);
