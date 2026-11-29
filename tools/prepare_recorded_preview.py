"""Prepare real-recording test banks. Run from repo root. No pitch warping or
harmonic resynthesis: trim, wind/DC and upper-band filtering, seam overlap, constant gain.
RPM references are listening/calibration estimates, not recorded telemetry.
"""
import pathlib,subprocess,json,wave,hashlib
import numpy as np
from scipy.signal import butter,sosfiltfilt
sr=24000;root=pathlib.Path('game/assets/audio/recorded-preview');root.mkdir(exist_ok=True)
# id, source, cylinder count, (source time, nominal duration, playback RPM)
configs=[('golf-mk1','golf',4,[(.30,.65,1780),(6.40,.55,2380),(45.05,.40,3350),(45.80,.40,3850)]),
 ('bmw-m4-f82','m4',6,[(175.15,.65,850),(164.45,.38,1900),(185.40,.38,2350)])]
banks={};manifest=[]
for vid,name,cylinders,regions in configs:
 path=pathlib.Path('game/assets/audio/references',name+'-original.mp3');raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','f32le','-ac','1','-ar',str(sr),'-']);a=np.frombuffer(raw,'<f4').astype(float)
 if name=='m4':assert len(a)/sr>200,'M4 source is truncated'
 filtered=sosfiltfilt(butter(4,[35,10000],fs=sr,btype='bandpass',output='sos'),a)
 banks[vid]=[]
 for i,(start,duration,rpm) in enumerate(regions):
  n=round(sr*.012);begin=round(start*sr);length=round(duration*sr);head=filtered[begin:begin+n]
  # Select a similar waveform phase near the nominal end; it is not retimed.
  best=None
  for end in range(begin+length-round(sr*.025),begin+length+round(sr*.025),2):
   tail=filtered[end-n:end];corr=np.dot(head,tail)/max(1e-12,np.linalg.norm(head)*np.linalg.norm(tail));delta=abs(np.sqrt(np.mean(head*head))-np.sqrt(np.mean(tail*tail)))/max(1e-9,np.sqrt(np.mean(head*head)));score=corr-.2*delta
   if best is None or score>best[0]:best=(score,end,float(corr))
  end=best[1];b=filtered[begin:end].copy();w=.5-.5*np.cos(np.linspace(0,np.pi,n));loop=b[:-n].copy();loop[:n]=b[-n:]*(1-w)+b[:n]*w
  gain=min(.22/max(1e-9,np.sqrt(np.mean(loop*loop))),.75/max(1e-9,max(abs(loop))));loop*=gain
  dest=root/f'{name}-{i}.wav'
  with wave.open(str(dest),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes((loop*32767).astype('<i2').tobytes())
  banks[vid].append(dict(url='/'+str(dest),baseRpm=rpm,role='idle' if i==0 else 'load'))
  manifest.append(dict(vehicle=vid,path=str(dest),source=str(path),sourceSha256=hashlib.sha256(path.read_bytes()).hexdigest(),sourceStart=start,sourceEnd=end/sr,overlapFrames=n,gain=gain,seamCorrelation=best[2],baseRpm=rpm,frames=len(loop),rms=float(np.sqrt(np.mean(loop*loop))),peak=float(max(abs(loop)))))
pathlib.Path('web/recordedBanks.js').write_text('// Real PCM from the user-approved references; estimated RPM calibration.\nexport const RECORDED_BANKS='+json.dumps(banks,indent=2)+';\n')
root.joinpath('provenance.json').write_text(json.dumps(manifest,indent=2)+'\n')
# M4 uses drift-corrected, formant-preserved banks; keep this the full rebuild entry point.
subprocess.run(['python','tools/prepare_m4_recording.py'],check=True)
print(root.joinpath('provenance.json').read_text())
