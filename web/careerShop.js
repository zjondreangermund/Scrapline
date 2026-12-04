import {STARTER_CARS} from './careerCatalog.js';
export const DEALER=Object.freeze([...STARTER_CARS.map(c=>({...c,xp:0})),{id:'golf-gti-mk5',name:'Golf GTI Mk5',price:18500,xp:1000},{id:'honda-dc5',name:'Honda Integra DC5',price:22000,xp:1000},{id:'supra-mk4',name:'Toyota Supra Mk4',price:65000,xp:3500},{id:'skyline-r35',name:'Nissan GT-R R35',price:110000,xp:8000},{id:'porsche-gt3-rs',name:'Porsche GT3 RS',price:150000,xp:8000}]);
export const PART_PRICES={intake:650,exhaust:1200,ecu:1600,fuel:900,cooling:950,flywheel:1400,internals:4800,pistons:1200,rods:900,crankshaft:1400,camshafts:1250,valves:650,bearings:350,gasket:450,oilpump:550,timing:500};
export const SWAP_PRICES={'vw-20t':11500,'vw-32vr6':16000,'honda-k20':13500,'toyota-2jz':25000};
export const GEARBOX_PRICES={'manual-5':2500,'manual-6':4200,'sequential-6':8000,'sequential-7':10500,'dsg-6':9500,'dsg-7':12000,'automatic-8':11500,'automatic-conversion':5000};
