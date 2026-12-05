import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,KHRDracoMeshCompression} from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
const base=process.argv[2]||'web/track-test/motorcycles',manifest=JSON.parse(await fs.readFile((process.argv[2]||'web/track-test/motorcycles')+'/provenance.json','utf8')),io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.encoder':await draco3d.createEncoderModule(),'draco3d.decoder':await draco3d.createDecoderModule()});
for(const file of (await fs.readdir(base)).filter(f=>f.endsWith('.glb.gz'))){
 const doc=await io.readBinary(gunzipSync(await fs.readFile(base+'/'+file)));
 doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({method:KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,encodeSpeed:5,decodeSpeed:5,quantizationBits:{POSITION:16,NORMAL:12,TEXCOORD:14,COLOR:10,GENERIC:14}});
 const bytes=gzipSync(await io.writeBinary(doc),{level:9});await fs.writeFile(base+'/'+file,bytes);console.log(file,bytes.length);
 const entry=manifest.find(v=>v.id===file.replace('.glb.gz',''));if(entry)Object.assign(entry,{downloadBytes:bytes.length,hostedSha256:createHash('sha256').update(bytes).digest('hex'),meshCompression:'Draco; position 16, normal 12, UV 14 bits; no simplification'});
}
await fs.writeFile(base+'/provenance.json',JSON.stringify(manifest,null,2)+'\n');
