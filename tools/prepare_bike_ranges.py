"""Private-world RPM banks. Source recordings are CC0; synthesis stays labelled.
Usage: python tools/prepare_bike_ranges.py /path/to/decoded-audio
Input files: hayabusa.wav (existing recording), s1000.wav (first 1,800,000
bytes of https://cdn.freesound.org/previews/578/578059_13039933-hq.mp3),
r6-ride.wav (bytes 20,000,000..21,499,999 of existing R6 source preview).
"""
from pathlib import Path
import json,hashlib,sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt
out=Path('web/track-test/motorcycles');source=Path(sys.argv[1]);sr=24000
manifest=json.loads((out/'world-audio-provenance.json').read_text())
def write(name,a,metadata):
 a=sosfiltfilt(butter(2,30,fs=sr,btype='highpass',output='sos'),a)
 a-=np.mean(a);a*=min(.84/max(.001,np.max(np.abs(a))),.20/max(.001,np.sqrt(np.mean(a*a))))
 path=out/name;wavfile.write(path,sr,(np.clip(a,-1,1)*32767).astype('<i2'))
 entry=dict(file=name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),**metadata);manifest[:]=[m for m in manifest if m['file']!=name];manifest.append(entry)
def excerpt(name,filename,start,end,rpm,author,sid,identity,byteRange=None):
 rate,a=wavfile.read(source/filename);assert rate==sr;a=a.astype(float)/32768;a=a[round(start*sr):round(end*sr)]
 fade=min(round(.025*sr),len(a)//5);u=np.linspace(0,1,fade);a[:fade]=a[:fade]*u+a[-fade:]*(1-u);a=a[:-fade]
 meta=dict(type='real recording excerpt',baseRpm=rpm,sourceSeconds=[start,end],sourceFile=filename,author=author,source=f'https://freesound.org/people/{author}/sounds/{sid}/',license='CC0',licenseUrl='https://creativecommons.org/publicdomain/zero/1.0/',identity=identity,changes='Mono 24 kHz; 30 Hz highpass, trim, DC removal, peak/RMS normalization, 25 ms loop crossfade; RPM estimated from harmonics')
 if byteRange:meta['downloadByteRange']=byteRange
 write(name,a,meta)
for name,start,end,rpm in [('hayabusa-mid.wav',14.0,14.4,4050),('hayabusa-load.wav',17.3,17.75,5580)]:excerpt(name,'hayabusa.wav',start,end,rpm,'Heigh-hoo','49326','Suzuki Hayabusa family; exact year/exhaust unverified')
for name,start,end,rpm in [('s1000-idle.wav',3.4,4.3,1620),('s1000-mid.wav',57.3,58.2,4530),('s1000-load.wav',13.7,14.2,6960)]:excerpt(name,'s1000.wav',start,end,rpm,'Joe.L85','578059','2021 BMW S1000R Sport with Black Widow exhaust; related recording, NOT an exact S1000RR match',[0,1799999])
for name,filename,start,end,rpm,byteRange in [('r6-low.wav','r6-ride.wav',52.0,53.1,2820,[20000000,21499999]),('r6-mid.wav','r6-58000000.wav',23.0,23.6,4290,[58000000,58799999]),('r6-load.wav','r6-58000000.wav',13.6,14.15,6750,[58000000,58799999])]:excerpt(name,filename,start,end,rpm,'bodhistone','855305','Yamaha R6 family; exact year/exhaust unverified',byteRange)
# Multi-RPM engine-layout synthesis retains fixed exhaust formants; do not pitch
# a single 5,000 RPM sound down to idle or up through the limiter.
voices=[('gsxr', [0,.25,.5,.75],.0025,[175,580,1750],.23,False,14500),('r1',[0,.375,.625,.75],.0041,[130,410,1400],.33,False,14000),('banshee',[0,.25,.5,.75],.0009,[300,1100,2600],.62,False,9500),('zx10r',[0,.25,.5,.75],.003,[155,650,1850],.39,False,13000),('h2',[0,.25,.5,.75],.0027,[160,560,1550],.27,True,14000)]
for prefix,fires,decay,bands,rasp,whine,limit in voices:
 for label,rpm in [('idle',1400 if prefix=='banshee' else 1300),('low',3000),('mid',6000),('load',9000 if prefix=='banshee' else 11500)]:
  cycles=round(3*rpm/120);n=round(sr*120/rpm*cycles);pulse=np.zeros(n);rng=np.random.default_rng(771+rpm)
  k=np.arange(round(sr*.07))/sr
  # Small, non-repeating per-combustion variations remove the buzzy exact repeat.
  for c in range(cycles):
   for j,f in enumerate(fires):
    kernel=(np.exp(-k/decay)-np.exp(-k/.00012))*(1+rasp*rng.normal(size=len(k))*.38)
    for hz,gain in zip(bands,[.7,.35,.12]):kernel+=gain*np.sin(2*np.pi*hz*k)*np.exp(-k/(decay*2.2))
    start=round((c+f+rng.uniform(-.002,.002))*sr*120/rpm);idx=(start+np.arange(len(k)))%n;pulse[idx]+=kernel*rng.uniform(.97,1.03)
  if whine:pulse+=.045*np.sin(2*np.pi*rpm/60*12*np.arange(n)/sr)
  write(prefix+'-range-'+label+'.wav',pulse,dict(type='generated engine-layout RPM bank, NOT an authentic vehicle recording',baseRpm=rpm,firingsPerTwoRevolutions=fires,changes='Original deterministic combustion/resonator synthesis at native RPM; fixed exhaust formants, seeded cycle variation; DC removal and normalized PCM'))
(out/'world-audio-provenance.json').write_text(json.dumps(manifest,indent=2)+'\n')
