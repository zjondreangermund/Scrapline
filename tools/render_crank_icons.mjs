// Keep the supplied Golf artwork and use the owner's original graffiti lettering.
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const source=readFileSync(new URL('../web/assets/crank-golf.webp',import.meta.url));
if(createHash('sha256').update(source).digest('hex')!=='221e0220e4c80e5f3441a64d9f1f2effed807cad7389410d82dc88d6386993ad')throw Error('Unexpected Golf icon source');
const photo=await loadImage(source);
const graffiti=await loadImage(new URL('../web/assets/crank-graffiti.webp',import.meta.url));
for(const [size,mask] of [[192,false],[512,false],[512,true]]){
 const canvas=createCanvas(size,size),c=canvas.getContext('2d');c.scale(size/512,size/512);
 c.fillStyle='#090f18';c.fillRect(0,0,512,512);if(mask){c.translate(76.8,76.8);c.scale(.7,.7);}
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(photo,0,165,512,347);
 c.fillStyle='#c5953d';c.beginPath();c.moveTo(12,160);c.lineTo(500,137);c.lineTo(490,149);c.lineTo(16,172);c.closePath();c.fill();
 // Fit the same wildstyle wordmark used in the game into the existing header.
 c.drawImage(graffiti,0,315,1024,490,12,12,488,135);
 c.strokeStyle='#e4b768';c.lineWidth=10;c.strokeRect(5,5,502,502);
 writeFileSync(new URL('../web/icon-'+(mask?'maskable':size)+'.png',import.meta.url),canvas.toBuffer('image/png'));
}
console.log('CRANK_GOLF_ICONS_OK');
