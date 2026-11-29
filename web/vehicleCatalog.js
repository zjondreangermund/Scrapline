// Asset provenance is shipped with each selection, not inferred from filenames.
export const VEHICLE_CATALOG=[
 {id:'golf-mk1',title:'Golf Mk1',badge:'MK1',heading:'GOLF',path:'/game/assets/golf_mk1_black_snow.glb',length:4.15,source:'https://sketchfab.com/3d-models/volkswagen-golf-mk1-tuning-191d4905f1274cee8539a39a0a672fd9'},
 {id:'supra-mk4',title:'Toyota Supra Mk4',badge:'MK4',heading:'SUPRA',path:'/game/assets/supra_mk4.glb',length:4.52,source:'https://sketchfab.com/3d-models/toyota-supra-mk4-8bebdee25b774067929bb33e648533ac'},
 {id:'bmw-m3-e92',title:'BMW M3 E92',badge:'E92',heading:'BMW M3',path:'/game/assets/bmw_m3_e92.glb',length:4.615,source:'https://sketchfab.com/3d-models/bmw-m3-e92-stance-c35a14d811b042d792a6da69381f7f80'},
 {id:'porsche-gt3-rs',title:'Porsche 911 GT3 RS',badge:'GT3 RS',heading:'911',path:'/game/assets/porsche_gt3_rs.glb',length:4.572,source:'https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d'}
];
export const catalogVehicle=id=>VEHICLE_CATALOG.find(v=>v.id===id);
