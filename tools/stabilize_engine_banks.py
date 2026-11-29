"""Pitch-stabilize the licensed recorded banks for one coherent firing clock.
Run prepare_engine_banks.py first, then this script. No AI model is trained.
"""
import pathlib,wave,json,math
import numpy as np
from scipy.signal import find_peaks,medfilt,fftconvolve
from scipy.ndimage import gaussian_filter1d
banks=json.load(open('/tmp/engine-bank-config.json'));cylinders={'golf':4,'supra':6,'bmw':8,'porsche':6}
stats=[]
for car,layers in banks.items():
 for layer in layers:
  path=pathlib.Path(layer['url'].lstrip('/'))
  with wave.open(str(path)) as w:sr=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float)/32768
  target=layer['baseRpm']*cylinders[car]/120
  # Estimate firing-period timing close to the calibrated range. A constrained
  # autocorrelation avoids treating turbo hiss as a pitched engine component.
  hop=round(sr*.012);win=round(sr*.12);centres=np.arange(0,len(a),hop);frequencies=[];confidence=[]
  for pos in centres:
   start=max(0,min(len(a)-win,pos-win//2));x=a[start:start+win].copy();x-=x.mean();x*=np.hanning(len(x))
   corr=fftconvolve(x,x[::-1],mode='full')[len(x)-1:];corr/=max(corr[0],1e-10)
   lo=max(2,round(sr/(target*1.5)));hi=min(len(corr)-2,round(sr/(target*.6)));peaks,_=find_peaks(corr[lo:hi]);peaks=peaks+lo
   if len(peaks):
    score=corr[peaks]-.15*np.abs(np.log((sr/peaks)/target));k=peaks[np.argmax(score)]
    d=.5*(corr[k+1]-corr[k-1])/max(1e-10,2*corr[k]-corr[k+1]-corr[k-1])
    frequencies.append(sr/(k+np.clip(d,-.5,.5)));confidence.append(float(corr[k]))
   else:frequencies.append(target);confidence.append(0.)
  f=gaussian_filter1d(medfilt(np.asarray(frequencies),5),1.5);f=np.clip(f,target*.6,target*1.5)
  clock=np.interp(np.arange(len(a)),centres,f);phase=np.cumsum(clock)/sr;phase-=phase[0]
  # Whole firing cycles in each loop. All layers are phase-aligned at start,
  # so crossfading does not create a second detuned engine note.
  cycles=max(3,int(phase[-1])-1);length=max(128,round(cycles*sr/target));q=np.arange(length)*cycles/length
  b=np.interp(q,phase,a)
  # Remove the source pass-by volume swell while retaining combustion texture.
  rms=np.sqrt(gaussian_filter1d(b*b,max(4,sr*.04))+1e-8);level=float(np.median(rms));b*=np.clip(level/rms,.5,2)
  ncycles=max(1,round(.025*target));n=min(len(b)//5,round(ncycles*sr/target));r=np.linspace(0,1,n)
  if n>2:b[-n:]=b[-n:]*(1-r)+b[:n]*r;b=b[n:]
  # Align the principal firing harmonic, preserving recorded higher harmonics.
  fundamental=round(len(b)*target/sr);spec=np.fft.rfft(b)
  angle=np.angle(spec[min(fundamental,len(spec)-1)]);shift=round((angle+math.pi/2)*sr/(2*math.pi*target));b=np.roll(b,shift)
  # A tiny seam correction, not a full-buffer slope/DC ramp.
  delta=b[-1]-b[0];count=min(24,len(b)//20);b[-count:]-=np.linspace(0,delta,count);b-=b.mean()
  b*=min(.21/max(np.sqrt(np.mean(b*b)),1e-8),.68/max(abs(b)))
  with wave.open(str(path),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((b*32767).astype('<i2').tobytes())
  stats.append({'file':str(path),'targetHz':round(target,2),'sourceHzMin':round(float(min(f)),2),'sourceHzMax':round(float(max(f)),2),'confidence':round(float(np.median(confidence)),3),'duration':round(len(b)/sr,3)})
print(json.dumps(stats,indent=2));pathlib.Path('/tmp/stable-bank-stats.json').write_text(json.dumps(stats,indent=2))
