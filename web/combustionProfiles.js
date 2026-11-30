// Original sound design: engine-layout-inspired presets, not OEM recordings.
// Exhaust/intake resonances are artistic tuning, not measured pipe acoustics.
const preset=(cylinders,banks,displacement,exhaust,intake,pulse,rasp,turbo=0)=>({cylinders,banks,displacement,exhaust,intake,pulse,rasp,turbo});
export const COMBUSTION_PROFILES={
 'golf-mk1':preset(4,[0,0,0,0],1.8,[145,520,1450],[320,1250],.0021,.42),
 'supra-mk4':preset(6,[0,0,0,0,0,0],3.0,[112,390,980],[250,950],.0027,.20,.65),
 'bmw-m3-e92':preset(8,[0,1,0,1,1,0,1,0],4.0,[175,610,1800],[410,1650],.00145,.48),
 'porsche-gt3-rs':{...preset(6,[0,1,0,1,0,1],4.0,[320,645,1930],[460,2250],.00105,.39),gt3Exhaust:true},
 'bmw-e39':preset(8,[0,1,0,1,1,0,1,0],4.9,[93,275,840],[220,850],.0031,.19),
 'bmw-m4-f82':preset(6,[0,0,0,0,0,0],3.0,[180,640,1700],[360,1350],.0016,.46,.45),
 'skyline-r33':preset(6,[0,0,0,0,0,0],2.6,[155,545,1550],[440,1750],.00185,.34,.85),
 'bmw-e36':preset(6,[0,0,0,0,0,0],2.5,[135,455,1180],[290,1100],.00235,.28)
};
