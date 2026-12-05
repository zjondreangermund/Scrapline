"""Build labelled layout previews and ZX-6R excerpts; never claim generated audio is a recording.
Usage: python tools/prepare_private_audio.py /path/to/decoded-zx6r-audio
ZX6R sources: Sclolex 211668 and Hurry_Joe33 428191 on Freesound, both CC0.
"""
import hashlib,json,pathlib,wave,sys
import numpy as np
out=pathlib.Path('web/track-test/motorcycles');sr=24000
manifest=json.loads((out/'world-audio-provenance.json').read_text())
def write(name,a,entry):
 a=a-np.mean(a);a=a*min(.88/max(.0001,float(np.max(np.abs(a)))),.22/max(.0001,float(np.sqrt(np.mean(a*a)))))
 path=out/name
 with wave.open(str(path),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
 entry.update(file=name,sha256=hashlib.sha256(path.read_bytes()).hexdigest());manifest[:]=[v for v in manifest if v['file']!=name];manifest.append(entry)
# Two revolutions per period: four firings for either an inline-four 4T or twin 2T.
# CP4 uses uneven 270/180/90/180 degree intervals, rather than an inline-four buzz.
voices=[('gsxr-layout-preview.wav',5000,[0,.25,.5,.75],.0025,[175,580,1750],.23,False),('r1-crossplane-preview.wav',5000,[0,.375,.625,.75],.0041,[130,410,1400],.33,False),('banshee-two-stroke-preview.wav',5000,[0,.25,.5,.75],.0009,[300,1100,2600],.62,False),('s1000rr-layout-preview.wav',5000,[0,.25,.5,.75],.0022,[205,740,2150],.34,False),('zx10r-layout-preview.wav',5000,[0,.25,.5,.75],.0030,[155,650,1850],.39,False),('h2-supercharged-preview.wav',5000,[0,.25,.5,.75],.0027,[160,560,1550],.27,True),('i8-layout-preview.wav',4000,[0,1/3,2/3],.0045,[115,360,1100],.13,True)]
for name,rpm,fires,decay,bands,rasp,whine in voices:
 cycles=125 if rpm==5000 else 100;n=round(sr*120/rpm*cycles);pulse=np.zeros(n);rng=np.random.default_rng(119)
 # Periodic impulse response: it has no sampled engine/audio dependency.
 k=np.arange(round(sr*.07))/sr;noise=rng.normal(size=len(k));kernel=(np.exp(-k/decay)-np.exp(-k/.00012))*(1+rasp*noise*.38)
 for hz,gain in zip(bands,[.7,.35,.12]):kernel+=gain*np.sin(2*np.pi*hz*k)*np.exp(-k/(decay*2.2))
 for c in range(cycles):
  for j,f in enumerate(fires):
   start=round((c+f)*sr*120/rpm);idx=(start+np.arange(len(k)))%n;pulse[idx]+=kernel*(1+(j%2)*.025)
 if whine:
  # Deterministic shaft/electric harmonics; generated, not a recorded supercharger.
  t=np.arange(n)/sr;ratio=12 if name.startswith('h2') else 18;pulse+=.045*np.sin(2*np.pi*(rpm/60*ratio)*t)
 write(name,pulse,dict(type='generated engine-layout preview, NOT an authentic vehicle recording',baseRpm=rpm,firingsPerTwoRevolutions=fires,changes='Original deterministic pulse/resonator synthesis; DC removal; normalized PCM'))
source=pathlib.Path(sys.argv[1]);parts=[('zx6r-start.wav','zx6r-source.wav',6.3,8.2,None,'Sclolex','211668'),('zx6r-idle.wav','zx6r-source.wav',8.3,10.6,2280,'Sclolex','211668'),('zx6r-mid.wav','zx6r-load-source.wav',5.9,6.4,9000,'Hurry_Joe33','428191'),('zx6r-load.wav','zx6r-load-source.wav',18.0,18.7,14300,'Hurry_Joe33','428191')]
for name,sourcefile,start,end,rpm,author,sid in parts:
 with wave.open(str(source/sourcefile)) as w:assert w.getframerate()==sr;a=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768
 a=a[round(start*sr):round(end*sr)]
 if rpm:
  fade=min(round(.03*sr),len(a)//4);u=np.arange(fade)/fade;a[:fade]=a[:fade]*u+a[-fade:]*(1-u);a=a[:-fade]
 write(name,a,dict(type='real Kawasaki ZX-6R recording excerpt',baseRpm=rpm,sourceSeconds=[start,end],author=author,source='https://freesound.org/people/'+author+'/sounds/'+sid+'/',license='CC0',licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/',changes='Mono 24 kHz; trim, DC removal, RMS/peak normalization; 30ms crossfade on loops; estimated RPM',identity='ZX-6R family; exact year/exhaust unverified'))
(out/'world-audio-provenance.json').write_text(json.dumps(manifest,indent=2)+'\n')
