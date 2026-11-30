import {UPLOADED_FLEET} from './uploadedFleet.js';
// Asset provenance is shipped with each selection, not inferred from filenames.
export const VEHICLE_CATALOG=[
 {id:'golf-mk1',title:'Golf Mk1',badge:'MK1',heading:'GOLF',path:'/game/assets/golf_mk1_black_snow.glb',length:4.15,source:'https://sketchfab.com/3d-models/volkswagen-golf-mk1-tuning-191d4905f1274cee8539a39a0a672fd9'},
 {id:'supra-mk4',title:'Toyota Supra Mk4',badge:'MK4',heading:'SUPRA',path:'/game/assets/supra_mk4.glb',length:4.52,source:'https://sketchfab.com/3d-models/toyota-supra-mk4-8bebdee25b774067929bb33e648533ac'},
 {id:'bmw-m3-e92',title:'BMW M3 E92',badge:'E92',heading:'BMW M3',path:'/game/assets/bmw_m3_e92.glb',length:4.615,source:'https://sketchfab.com/3d-models/bmw-m3-e92-stance-c35a14d811b042d792a6da69381f7f80'},
 {id:'porsche-gt3-rs',title:'Porsche 911 GT3 RS',badge:'GT3 RS',heading:'911',path:'/game/assets/porsche_gt3_rs.glb',length:4.572,source:'https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d'},
 {"id":"bmw-e39","title":"BMW E39","badge":"E39","heading":"BMW","path":"/game/assets/bmw_e39.glb","length":4.784,"source":"https://sketchfab.com/3d-models/bmw-e39-free-531a5a93da5d493d9918eb36f011c20d","bonnet":false},
 {"id":"bmw-m4-f82","title":"BMW M4 F82","badge":"F82","heading":"BMW M4","path":"/game/assets/bmw_m4_f82.glb","length":4.671,"source":"https://sketchfab.com/3d-models/bmw-m4-f82-8e87379f40fd40dcac0a751e22c1a188","bonnet":true},
 {"id":"skyline-r33","title":"Nissan Skyline GT-R R33","badge":"R33","heading":"SKYLINE","path":"/game/assets/skyline_r33.glb","length":4.675,"source":"https://sketchfab.com/3d-models/nissan-skyline-gtr-r33-6df98cc48f5a4c3192950e5a91e74b96","bonnet":true},
 {"id":"bmw-e36","title":"BMW E36","badge":"E36","heading":"BMW","path":"/game/assets/bmw_e36.glb","length":4.433,"source":"https://sketchfab.com/3d-models/bmw-3-series-e36-street-13d0a12ecda04317b96ce1e618300412","bonnet":false},
 {id:'mazda-rx7',title:'Mazda RX-7',badge:'RX-7',heading:'MAZDA',path:'/game/assets/mazda_rx7.glb',length:4.285,author:'wallon',license:'CC BY 4.0',bonnet:false,source:'https://sketchfab.com/3d-models/mazda-rx-7-45cb02e634ed477a9a04bb19813443f2'},
 ...UPLOADED_FLEET
];
export const catalogVehicle=id=>VEHICLE_CATALOG.find(v=>v.id===id);
