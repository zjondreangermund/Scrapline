"""Rebuild M4-only banks from the complete CC0 reference. Preserve Golf assets.
Estimate and remove the source's short falling-rev drift; pre-render pitch banks
with Rubber Band's formant preservation, avoiding 3x real-time speed-up.
RPM estimates are game calibration, not recorded telemetry.
"""
import pathlib, subprocess, json, hashlib, wave
import numpy as np
from scipy.signal import butter, sosfiltfilt, fftconvolve, find_peaks
sr=24000;root=pathlib.Path('game/assets/audio/recorded-preview');source=pathlib.Path('game/assets/audio/references/m4-original.mp3')
a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(source),'-f','f32le','-ac','1','-ar',str(sr),'-']),'<f4').astype(float)
filtered=sosfiltfilt(butter(4,[35,10000],fs=sr,btype='bandpass',output='sos'),a)
track=sosfiltfilt(butter(3,[60,650],fs=sr,btype='bandpass',output='sos'),a)
start,end=184.20,184.62;times=np.arange(start,end+.001,.01);freq=[]
for t in times:
 x=track[round((t-.04)*sr):round((t+.04)*sr)];c=fftconvolve(x,x[::-1],mode='full')[len(x)-1:];lo,hi=round(sr/145),round(sr/90);peaks,_=find_peaks(c[lo:hi]);peaks+=lo
 assert len(peaks),'missing firing period'
 k=peaks[np.argmax(c[peaks])];delta=.5*(c[k-1]-c[k+1])/(c[k-1]-2*c[k]+c[k+1]);freq.append(sr/(k+delta))
fit=np.polyfit(times-start,freq,2);positions=np.arange(round(start*sr),round(end*sr))/sr;f=np.polyval(fit,positions-start);assert np.all((f>90)&(f<145))
# Map a constant 120 Hz firing phase onto the real recording's changing phase.
phase=np.cumsum(f)/sr;count=int(phase[-1]);outPhase=np.arange(round(count/120*sr))*120/sr
warped=np.interp(np.interp(outPhase,phase,np.arange(len(phase))),np.arange(len(phase)),filtered[round(start*sr):round(end*sr)])
# A short seam overlap removes the boundary; preserve the remaining real PCM.
n=round(sr*2/120);w=.5-.5*np.cos(np.linspace(0,np.pi,n));steady=warped[:-n].copy();steady[:n]=warped[-n:]*(1-w)+warped[:n]*w
banks=json.loads(pathlib.Path('web/recordedBanks.js').read_text().split('=',1)[1].rstrip(';\n'));manifest=json.loads(root.joinpath('provenance.json').read_text());manifest=[r for r in manifest if r['vehicle']!='bmw-m4-f82' or r['path'].endswith('m4-0.wav')];bank=[banks['bmw-m4-f82'][0]]
# Tiling before offline processing gives the pitch shifter a settled interior.
tiled=np.tile(steady,16).astype('<f4')
for i,rpm in enumerate([1600,2400,3400,4600,6000,7600],1):
 pitch=rpm/2400
 processed=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-af',f'rubberband=pitch={pitch}:formant=preserved:pitchq=quality','-f','f32le','pipe:1'],input=tiled.tobytes()),'<f4').astype(float)
 # Match a seam in the settled interior, keeping a longer, unmodulated loop.
 begin=round(sr*2);n=round(sr*.016);head=processed[begin:begin+n];nominal=round(sr*.65);best=None
 for finish in range(begin+nominal-round(sr*.04),begin+nominal+round(sr*.04),2):
  tail=processed[finish-n:finish];corr=np.dot(head,tail)/max(1e-12,np.linalg.norm(head)*np.linalg.norm(tail))
  if best is None or corr>best[0]:best=(corr,finish)
 b=processed[begin:best[1]];w=.5-.5*np.cos(np.linspace(0,np.pi,n));loop=b[:-n].copy();loop[:n]=b[-n:]*(1-w)+b[:n]*w
 gain=min(.22/np.sqrt(np.mean(loop**2)),.75/max(abs(loop)));loop*=gain;dest=root/f'm4-{i}.wav'
 with wave.open(str(dest),'wb') as out:out.setnchannels(1);out.setsampwidth(2);out.setframerate(sr);out.writeframes((loop*32767).astype('<i2').tobytes())
 bank.append(dict(url='/'+str(dest),baseRpm=rpm,role='load'));manifest.append(dict(vehicle='bmw-m4-f82',path=str(dest),source=str(source),sourceSha256=hashlib.sha256(source.read_bytes()).hexdigest(),sourceStart=start,sourceEnd=end,baseRpm=rpm,sourceBaseRpm=2400,pitchRatio=pitch,processing='quadratic firing-phase drift correction; Rubber Band formant-preserved offline pitch bank; seam overlap; constant gain',trackedHz=[float(min(f)),float(max(f))],gain=float(gain),frames=len(loop),rms=float(np.sqrt(np.mean(loop**2))),peak=float(max(abs(loop))),seamCorrelation=float(best[0])))
banks['bmw-m4-f82']=bank;pathlib.Path('web/recordedBanks.js').write_text('// Real PCM from the user-approved references; estimated RPM calibration.\nexport const RECORDED_BANKS='+json.dumps(banks,indent=2)+';\n');root.joinpath('provenance.json').write_text(json.dumps(manifest,indent=2)+'\n');print('M4 rebuilt; source firing Hz',round(min(f),1),round(max(f),1),'banks',[b['baseRpm'] for b in bank])
