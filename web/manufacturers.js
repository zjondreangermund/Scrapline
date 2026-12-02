export function manufacturer(car){
 if(car.manufacturer)return car.manufacturer;
 if(/^golf-|^Golf|^Volkswagen/.test(car.id+' '+car.title))return 'Volkswagen';
 const name=car.title||'';return /Mercedes|Brabus/i.test(name)?'Mercedes-Benz':/Jeep/i.test(name)?'Jeep':/Audi/i.test(name)?'Audi':/BMW/i.test(name)?'BMW':/Porsche/i.test(name)?'Porsche':/Nissan/i.test(name)?'Nissan':/Toyota/i.test(name)?'Toyota':/Honda/i.test(name)?'Honda':/Mazda/i.test(name)?'Mazda':/Ford/i.test(name)?'Ford':/Chevrolet|Camaro/i.test(name)?'Chevrolet':'Other';
}
export function manufacturerGroups(cars){const groups=new Map();for(const c of cars){const make=manufacturer(c);if(!groups.has(make))groups.set(make,[]);groups.get(make).push(c);}return [...groups].sort(([a],[b])=>a.localeCompare(b));}
