"""python tools/prepare_motorshow.py /path/to/uploads
Preserve geometry, rig, materials and provenance; cap heavy texture sets at 512px.
Writes deterministic gzip GLBs for the private motorshow, not the race catalogue.
"""
import gzip, hashlib, io, json, pathlib, struct, sys
from PIL import Image
out = pathlib.Path('web/track-test/motorcycles');out.mkdir(parents=True, exist_ok=True)
manifest=[]
for source in sorted(pathlib.Path(sys.argv[1]).glob('*.glb')):
 raw=source.read_bytes(); magic,version,total=struct.unpack_from('<III',raw)
 assert magic==0x46546c67 and version==2 and total==len(raw)
 size=struct.unpack_from('<I',raw,12)[0]; doc=json.loads(raw[20:20+size]);binary=raw[28+size:]
 images={im['bufferView']:im for im in doc.get('images',[])};rebuilt=bytearray();limit=512 if len(images)>16 else 1024
 for i,view in enumerate(doc.get('bufferViews',[])):
  data=binary[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']]
  if i in images:
   im=Image.open(io.BytesIO(data));im.thumbnail((limit,limit),Image.Resampling.LANCZOS)
   sink=io.BytesIO();im.save(sink,format='PNG',optimize=True);data=sink.getvalue();images[i]['mimeType']='image/png'
  rebuilt.extend(b'\0'*((-len(rebuilt))%4));view['byteOffset']=len(rebuilt);view['byteLength']=len(data);rebuilt.extend(data)
 rebuilt.extend(b'\0'*((-len(rebuilt))%4));doc['buffers'][0]['byteLength']=len(rebuilt)
 encoded=json.dumps(doc,separators=(',',':')).encode();encoded+=b' '*((-len(encoded))%4)
 glb=struct.pack('<III',magic,version,28+len(encoded)+len(rebuilt))+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+struct.pack('<II',len(rebuilt),0x004e4942)+rebuilt
 compressed=gzip.compress(glb,compresslevel=9,mtime=0);(out/(source.name+'.gz')).write_bytes(compressed)
 entry=dict(id=source.stem,originalBytes=len(raw),downloadBytes=len(compressed),originalSha256=hashlib.sha256(raw).hexdigest(),hostedSha256=hashlib.sha256(compressed).hexdigest(),textureLimit=limit,**doc['asset'].get('extras',{}));manifest.append(entry)
 print(source.name,round(len(raw)/1e6,2),'->',round(len(compressed)/1e6,2),'MB',flush=True)
(out/'provenance.json').write_text(json.dumps(manifest,indent=2)+'\n')
