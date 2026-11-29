"""Derive phase-coherent steady loops from the already licensed recordings.
No pass-by pitch ramp or room-decay modulation is repeated at steady throttle.
Run from repository root with Python/numpy/scipy; originals remain untouched.
This is periodic resynthesis of recordings, not a new authentic OEM sound set.
"""
import pathlib,json,wave,hashlib
import numpy as np
from scipy.signal import butter,sosfiltfilt,hilbert
from scipy.ndimage import gaussian_filter1d
configs={'golf':(3800,4),'supra':(4000,6),'bmw':(4600,8),'porsche':(4200,6)}
out=pathlib.Path('game/assets/audio/steady-engines');out.mkdir(exist_ok=True)
stats=[]
for name,(rpm,cylinders) in configs.items():
 source=pathlib.Path('game/assets/audio/rpm-banks',name+'-2.wav')
 with wave.open(str(source)) as w:
  sr=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768
 target=rpm*cylinders/120
 # Repeat for circular analysis, then discard the filter/Hilbert boundaries.
 x=np.tile(a,12)
 fundamental=sosfiltfilt(butter(3,[target*.75,target*1.25],btype='bandpass',fs=sr,output='sos'),x)
 phase=np.unwrap(np.angle(hilbert(fundamental)))/(2*np.pi)
 left,right=len(a)*3,len(a)*9
 x=x[left:right];phase=phase[left:right]
 # Reject an occasional local phase reversal near a weak fundamental.
 phase=np.maximum.accumulate(phase+np.arange(len(phase))*1e-12)
 size=1024;cycles=[]
 for turn in range(int(np.ceil(phase[0]))+1,int(np.floor(phase[-1]))-1):
  cycles.append(np.interp(turn+np.arange(size)/size,phase,x))
 assert len(cycles)>10
 template=np.mean(cycles,axis=0);template-=template.mean()
 # Band-limit for the current fleet (all redlines stay below 2.5x the
 # reference RPM), avoiding aliased harmonics as RPM rises.
 spectrum=np.fft.rfft(template)
 highest=max(4,min(24,int(sr/(2*target*2.5))))
 spectrum[highest+1:]=0
 template=np.fft.irfft(spectrum,n=size)
 # Integer cycles and sample count ensure exact loop phase. Small calibration
 # error is represented by baseRpm, never hidden as repeated pitch modulation.
 count=max(8,round(target*.2));frames=round(count*sr/target);actual_rpm=count*sr/frames*120/cylinders
 positions=(np.arange(frames)*count/frames)%1*size
 periodic=np.r_[template,template[0]];b=np.interp(positions,np.arange(size+1),periodic)
 b*=min(.21/max(1e-9,np.sqrt(np.mean(b*b))),.65/max(1e-9,max(abs(b))))
 dest=out/(name+'.wav')
 with wave.open(str(dest),'wb') as w:
  w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((b*32767).astype('<i2').tobytes())
 stats.append(dict(name=name,url='/'+str(dest),baseRpm=actual_rpm,cylinders=cylinders,cycles=count,frames=frames,source=str(source),sourceSha256=hashlib.sha256(source.read_bytes()).hexdigest(),harmonics=highest))
print(json.dumps(stats,indent=2))
pathlib.Path('web/steadyEngines.js').write_text('// Periodic resynthesis of credited recordings. See docs/STEADY_ENGINE_AUDIO.md.\nexport const STEADY_ENGINES='+json.dumps({r['name']:{'url':r['url'],'baseRpm':r['baseRpm'],'role':'load'} for r in stats},indent=2)+';\n')
out.joinpath('provenance.json').write_text(json.dumps(stats,indent=2)+'\n')
