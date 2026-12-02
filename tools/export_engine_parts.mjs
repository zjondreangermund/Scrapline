// Export the same original runtime mesh models as independently inspectable GLBs.
// Run with npm dependencies installed: node tools/export_engine_parts.mjs
import {mkdirSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {createEngineAssembly} from '../web/engineModels.js';
import {ENGINE_FAMILIES,enginePartPreview} from '../web/enginePartPreview.js';
import {INTERNAL_PART_KEYS} from '../web/engineUpgrades.js';
globalThis.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(r=>{this.result=r;this.onloadend?.();});}readAsDataURL(blob){blob.arrayBuffer().then(r=>{this.result='data:'+blob.type+';base64,'+Buffer.from(r).toString('base64');this.onloadend?.();});}};
mkdirSync('game/assets/parts',{recursive:true});const exporter=new GLTFExporter();
const dispose=root=>{const g=new Set(),m=new Set();root.traverse(o=>{if(o.isMesh){g.add(o.geometry);m.add(o.material);}});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());};
async function save(name,object){const bytes=await exporter.parseAsync(object,{binary:true});writeFileSync('game/assets/parts/'+name+'.glb.gz',gzipSync(Buffer.from(bytes),{level:9,mtime:0}));dispose(object);}
for(const [id,spec] of Object.entries(ENGINE_FAMILIES)){
 await save('engine-'+id,createEngineAssembly({},spec));
 for(const key of INTERNAL_PART_KEYS)for(const variant of ['stock','sport','race']){
  const root=createEngineAssembly({[key]:variant},spec);
  for(const node of [...root.children])if(node.userData.internalPart!==key){node.removeFromParent();}
  await save(id+'-'+key+'-'+variant,root);
 }
}
console.log('EXPORTED_ENGINE_PARTS six assemblies and 162 internal component group GLBs');
