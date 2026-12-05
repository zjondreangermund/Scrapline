// Development assets never enter the public garage or race allowlists.
export const PRIVATE_CARS=[{id:'bmw-i8-preview',title:'BMW i8 · private test',file:'bmw_i8.glb',path:'./motorcycles/bmw_i8.glb',length:4.689,privateWorld:true}];
export const privateCarEntry=id=>PRIVATE_CARS.find(v=>v.id===id);
