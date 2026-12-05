import {VEHICLE_CATALOG} from '/vehicleCatalog.js';
// Development inventory only. These do not enter the race/garage catalogue.
const r6={url:'./motorcycles/yamaha-r6-recording.mp3',label:'Real Yamaha R6 recording · model year and race exhaust unverified',source:'https://freesound.org/people/bodhistone/sounds/855305/',author:'bodhistone',license:'CC0'};
export const MOTORSHOW_ADDITIONS=[
 {id:'suzuki_gsxr_750',title:'Suzuki GSX-R750',kind:'Motorcycle',spec:'750 cc inline-four · four-stroke',author:'Silyboy',source:'https://sketchfab.com/3d-models/suzuki-gsxr-750-3e05cd872ef0458ca3d6b0770bb03622'},
 {id:'suzuki_hayabusa',title:'Suzuki Hayabusa',kind:'Motorcycle',spec:'GSX1300 · inline-four · four-stroke',author:'JUSTGAME',source:'https://sketchfab.com/3d-models/suzuki-hayabusa-121f40c2c0974fb08823f3bd93c578fe',audio:{url:'./motorcycles/hayabusa-recording.mp3',label:'Real Suzuki GSX1300 Hayabusa startup and departure',source:'https://freesound.org/people/Heigh-hoo/sounds/49326/',author:'Heigh-hoo',license:'CC0'}},
 {id:'yamaha_yzf-r6_race',title:'Yamaha YZF-R6 Race',kind:'Motorcycle',spec:'600 cc inline-four · race bodywork',author:'dragos12_',source:'https://sketchfab.com/3d-models/yamaha-yzf-r6-race-3cb4c772d831451ca034fc6274306930',audio:r6},
 {id:'yamaha_banshee_350',title:'Yamaha Banshee 350',kind:'ATV',spec:'347 cc twin · two-stroke',author:'Ritowelchapio',source:'https://sketchfab.com/3d-models/yamaha-banshee-350-f4853d97007a4da9b0e86fa39c55577d'},
 {id:'yamaha_yzf-r1_race',title:'Yamaha YZF-R1 Race',kind:'Motorcycle',spec:'998 cc inline-four · exact year and crank layout unverified',author:'dragos12_',source:'https://sketchfab.com/3d-models/yamaha-yzf-r1-race-8a020dc63e3e41139a4d5eea651bdcbc'},
 {id:'2015_yamaha_yzf-r6',title:'2015 Yamaha YZF-R6',kind:'Motorcycle',spec:'600 cc inline-four · four-stroke',author:'dragos12_',source:'https://sketchfab.com/3d-models/2015-yamaha-yzf-r6-123ac3a3757d4143944fa09f59ec341d',audio:r6},
].map(v=>({...v,path:'./motorcycles/'+v.id+'.glb',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'}));
export const MOTORSHOW_CATALOG=[...MOTORSHOW_ADDITIONS,...VEHICLE_CATALOG.map(v=>({...v,kind:'Car',spec:'Existing CRANK vehicle'}))];
