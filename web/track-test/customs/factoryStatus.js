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
 if(id==='bmw-e36')return 'FACTORY RESTORATION IN PROGRESS · 17-inch wheels and slim sills preview. Bumpers and remaining bodywork still under review.';
 if(MODIFIED_SOURCE_MODELS[id])return 'FACTORY BASE PENDING · Current '+MODIFIED_SOURCE_MODELS[id]+' retained for modification options.';
 return 'FACTORY REVIEW PENDING · Reset clears game upgrades; the source model still needs factory verification.';
}
