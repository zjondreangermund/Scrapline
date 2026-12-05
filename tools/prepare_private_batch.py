"""Optimize an uploaded GLB batch without changing existing hosted models.
Usage: python tools/prepare_private_batch.py SOURCE_DIR OUTPUT_DIR
Retains geometry/materials and source credits. Only textures above 2048px resize;
other images use lossless WebP when smaller, retaining their original pixels.
Run compress_motorshow.mjs on OUTPUT_DIR afterwards for Draco compression.
"""
import gzip, hashlib, io, json, pathlib, struct, sys
from PIL import Image
src,out=map(pathlib.Path,sys.argv[1:3]);out.mkdir(parents=True,exist_ok=True)
manifest=[]
for path in sorted(src.glob('*.glb')):
 if path.name=='engine-reference.glb':continue
 raw=path.read_bytes();magic,version,total=struct.unpack_from('<III',raw)
 assert (magic,version,total)==(0x46546c67,2,len(raw))
 size=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+size]);binary=raw[28+size:]
 images={im['bufferView']:i for i,im in enumerate(doc.get('images',[])) if 'bufferView' in im}
 rebuilt=bytearray();webps=set();original_sizes=[];hosted_sizes=[]
 for i,view in enumerate(doc.get('bufferViews',[])):
  data=binary[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']]
  if i in images:
   im=Image.open(io.BytesIO(data));original_sizes.append(im.size);resize=max(im.size)>2048
   if resize:im.thumbnail((2048,2048),Image.Resampling.LANCZOS)
   hosted_sizes.append(im.size);sink=io.BytesIO();im.save(sink,format='WEBP',lossless=True,method=6,exact=True)
   if resize or len(sink.getvalue())<len(data):
    data=sink.getvalue();doc['images'][images[i]]['mimeType']='image/webp';webps.add(images[i])
  rebuilt.extend(b'\0'*((-len(rebuilt))%4));view['byteOffset']=len(rebuilt);view['byteLength']=len(data);rebuilt.extend(data)
 if webps:
  for texture in doc.get('textures',[]):
   if texture.get('source') in webps:texture.setdefault('extensions',{})['EXT_texture_webp']={'source':texture.pop('source')}
  for key in ['extensionsUsed','extensionsRequired']:
   if 'EXT_texture_webp' not in doc.setdefault(key,[]):doc[key].append('EXT_texture_webp')
 rebuilt.extend(b'\0'*((-len(rebuilt))%4));doc['buffers'][0]['byteLength']=len(rebuilt)
 encoded=json.dumps(doc,separators=(',',':')).encode();encoded+=b' '*((-len(encoded))%4)
 glb=struct.pack('<III',magic,version,28+len(encoded)+len(rebuilt))+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+struct.pack('<II',len(rebuilt),0x004e4942)+rebuilt
 compressed=gzip.compress(glb,compresslevel=9,mtime=0);(out/(path.name+'.gz')).write_bytes(compressed)
 manifest.append(dict(id=path.stem,originalBytes=len(raw),downloadBytes=len(compressed),originalSha256=hashlib.sha256(raw).hexdigest(),hostedSha256=hashlib.sha256(compressed).hexdigest(),texturePolicy='2048px maximum; smaller images retain dimensions; lossless WebP',originalImageDimensions=original_sizes,imageDimensions=hosted_sizes,**doc['asset']['extras']))
 print(path.name,len(raw),'->',len(compressed),flush=True)
(out/'provenance.json').write_text(json.dumps(manifest,indent=2)+'\n')
