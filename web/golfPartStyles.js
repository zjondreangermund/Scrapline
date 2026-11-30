export const BONNET_STYLES=Object.freeze([{id:'original',name:'Factory bonnet'},{id:'carbon',name:'Carbon weave'},{id:'vented',name:'Twin vent trim'},{id:'scoop',name:'Raised intake scoop'}]);
export const INTERIOR_STYLES=Object.freeze([{id:'original',name:'Factory interior'},{id:'black',name:'Black sport trim'},{id:'red',name:'Red sport trim'},{id:'tan',name:'Tan leather-style trim'},{id:'blue',name:'Blue sport trim'}]);
export const bonnetStyle=v=>BONNET_STYLES.some(x=>x.id===v)?v:'original';
export const interiorStyle=v=>INTERIOR_STYLES.some(x=>x.id===v)?v:'original';
