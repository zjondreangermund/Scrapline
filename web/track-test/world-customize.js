import * as T from 'three';
import {saveWorldTransfer} from '/worldGarageTransfer.js';
export const CUSTOMIZE_BAY={x:38,z:15,entryZ:30,width:16,depth:23};
export function inCustomizeBay(p,speed){return Math.abs(p.x-CUSTOMIZE_BAY.x)<5&&p.z>5&&p.z<25&&speed<.4;}
export function buildCustomizeShop(scene,obstacles){
 const root=new T.Group();root.name='CRANK Customs';root.position.set(CUSTOMIZE_BAY.x,0,CUSTOMIZE_BAY.z);scene.add(root);
 const metal=new T.MeshStandardMaterial({color:'#293b49',metalness:.6,roughness:.42}),concrete=new T.MeshStandardMaterial({color:'#7b8388',roughness:.85}),gold=new T.MeshStandardMaterial({color:'#dfa862',metalness:.45,roughness:.3}),light=new T.MeshBasicMaterial({color:'#d9f4ff'});
 const box=(name,x,y,z,w,h,d,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.name=name;o.position.set(x,y,z);root.add(o);return o;};
 box('Customs access road',-19,-.012,15,38,.08,11,new T.MeshStandardMaterial({color:'#34383c',roughness:.9}));box('Customs polished floor',0,.012,0,16,.04,23,concrete);box('Customs apron',0,-.012,15,16,.08,12,concrete);
 for(const side of [-1,1]){box('Workshop wall',side*8,2.4,0,.22,4.8,23,metal);obstacles.push({x:CUSTOMIZE_BAY.x+side*8,z:CUSTOMIZE_BAY.z,w:.22,d:23,margin:1.7});for(const z of [-9,-4,1,6]){const pole=new T.Mesh(new T.CylinderGeometry(.11,.11,4.8,10),gold);pole.position.set(side*7.65,2.4,z);root.add(pole);}box('Light strip',side*7.7,3.8,0,.04,.1,20,light);}
 box('Rear wall',0,2.4,-11.5,16,4.8,.22,metal);obstacles.push({x:CUSTOMIZE_BAY.x,z:CUSTOMIZE_BAY.z-11.5,w:16,d:.22,margin:1.7});
 // Open central roof bay keeps orbit/top views clear; steel ribs frame the shop.
 for(const z of [-10,0,10]){box('Roof truss',0,4.85,z,16,.18,.17,metal);for(const side of [-1,1])box('Roof canopy',side*6.5,4.9,z,3,.13,3,metal);}
 for(const side of [-1,1])box('Service rail',side*1.1,.08,0,.32,.12,6,gold);
 for(const z of [-3,3])for(const side of [-1,1]){const o=new T.Mesh(new T.CylinderGeometry(.25,.3,.16,16),metal);o.position.set(side*1.5,.16,z);root.add(o);}
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192;const c=canvas.getContext('2d');c.fillStyle='#111c27';c.fillRect(0,0,1024,192);c.fillStyle='#e9b979';c.font='italic 900 83px system-ui';c.textAlign='center';c.fillText('CRANK CUSTOMS',512,103);c.fillStyle='#d4e5ee';c.font='25px system-ui';c.fillText('BODY • WHEELS • AIRBRUSH',512,156);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(13,2.44),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));sign.position.set(0,4.9,11.6);root.add(sign);
 return root;
}
export function createCustomizeShop({entry,getModel,getReturnState,beforeNavigate,flush,document:doc=globalThis.document}){
 const enter=doc.createElement('button');enter.id='customs-enter';enter.textContent='ENTER ORIGINAL GARAGE';enter.hidden=true;Object.assign(enter.style,{position:'fixed',bottom:'150px',left:'50%',transform:'translateX(-50%)',zIndex:'8',borderColor:'#e6b678',background:'#1c2b38ef',color:'#f6cf98'});doc.body.append(enter);let leaving=false;
 async function open(){if(leaving||!getModel())return;leaving=true;enter.disabled=true;enter.textContent='OPENING GARAGE…';try{await flush?.();saveWorldTransfer({...getReturnState(),path:location.pathname,car:entry.id});await beforeNavigate?.();location.assign(location.pathname.replace(/world\.html$/,'garage/')+'?screen=customize&from=world&car='+encodeURIComponent(entry.id));}catch(e){leaving=false;enter.disabled=false;enter.textContent='RETRY GARAGE · '+e.message;}}
 enter.onclick=open;return {get active(){return leaving;},open,frame(){return false;},refresh(p,speed){enter.hidden=leaving||!getModel()||!inCustomizeBay(p,speed);}};
}
