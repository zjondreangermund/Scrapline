"""Build recorded RPM banks from licensed sources. Playback RPMs are approximate
calibration values, not telemetry. Input: /tmp/<name>-original.mp3.
python tools/prepare_engine_banks.py /tmp
"""
import sys,pathlib,subprocess,json,wave
import numpy as np
from scipy.signal import butter,sosfilt,resample_poly
from fractions import Fraction
base=pathlib.Path(sys.argv[1]);sr=24000;outdir=pathlib.Path('game/assets/audio/rpm-banks');outdir.mkdir(exist_ok=True)
# source, time, duration, estimated native RPM, playback reference RPM, role
banks={
 'golf': [('golf',.5,.9,1500,1200,'idle'),('golf',2.7,.65,2200,2400,'load'),('golf',29.8,.65,3300,3800,'load'),('golf',14.55,.5,4600,5800,'load')],
 'supra':[('supra',30,.9,1650,1200,'idle'),('supra',3,.8,3000,2800,'load'),('supra',8,.9,3200,4000,'load'),('supra',21,.75,4600,6200,'load')],
 'bmw':[('bmw',33,.9,1050,1100,'idle'),('bmw',3.1,.75,2200,2500,'load'),('bmw',12,.9,4700,4600,'load'),('bmw',87,.75,5000,6800,'load')],
 'porsche':[('porsche',6,.9,750,1000,'idle'),('porsche',33,.75,1900,2500,'load'),('porsche',38.8,.65,2800,4200,'load'),('porsche-high',0,.245,5200,5200,'load')]
}
cache={};result={}
for name,configs in banks.items():
 result[name]=[]
 for i,(source,start,duration,native,rpm,role) in enumerate(configs):
  if source not in cache:
   raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(base/(source+'-original.mp3') if (base/(source+'-original.mp3')).exists() else base/(source+'-original.wav')),'-f','f32le','-ac','1','-ar',str(sr),'-']);a=np.frombuffer(raw,dtype='<f4').copy()
   cache[source]=sosfilt(butter(2,[45,7800],btype='bandpass',fs=sr,output='sos'),a)
  a=cache[source][round(start*sr):round((start+duration)*sr)].copy();a-=a.mean()
  ratio=Fraction(native/rpm).limit_denominator(1000);a=resample_poly(a,ratio.numerator,ratio.denominator)
  n=0 if source=='porsche-high' else min(round(.055*sr),len(a)//5);r=np.linspace(0,1,n)
  b=a[:-n].copy() if n else a.copy()
  if n:b[:n]=a[-n:]*(1-r)+a[:n]*r
  # Endpoints and their slope join quietly; no fade-to-silence repeating pulse.
  correction=b[-1]-b[0];b-=np.linspace(0,correction,len(b));b-=b.mean()
  b*=min(.22/max(np.sqrt(np.mean(b*b)),1e-8),.72/max(abs(b)))
  path=outdir/f'{name}-{i}.wav'
  with wave.open(str(path),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(b,-.8,.8)*32767).astype('<i2').tobytes())
  result[name].append({'url':'/'+str(path),'baseRpm':rpm,'role':role})
  print(path,round(len(b)/sr,3),round(float(np.sqrt(np.mean(b*b))),3),flush=True)
pathlib.Path('/tmp/engine-bank-config.json').write_text(json.dumps(result,indent=2))
