"""Make dry short PCM loops from the licensed public previews listed in docs/FLEET_ASSETS.md.
python tools/prepare_engine_audio.py /tmp  (requires ffmpeg, numpy, scipy)
"""
import sys,subprocess,wave,pathlib
import numpy as np
from scipy.signal import butter,sosfilt
base=pathlib.Path(sys.argv[1]);sr=24000
for name,start in [('supra',8.0),('bmw',12.0),('porsche',5.5)]:
 raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(base/(name+'-engine.mp3')),'-f','f32le','-ac','1','-ar',str(sr),'-'])
 a=np.frombuffer(raw,dtype='<f4').copy();a=sosfilt(butter(2,[90,6500],btype='bandpass',fs=sr,output='sos'),a)
 a=a[int(start*sr):int((start+.28)*sr)];a-=a.mean();n=int(.035*sr)
 # Equal-amplitude overlap gives a continuous seam without an impulse or long reverb tail.
 out=a[:-n].copy();ramp=np.linspace(0,1,n);out[:n]=a[-n:]*(1-ramp)+a[:n]*ramp
 out*=min(.25/max(np.sqrt(np.mean(out*out)),1e-6),.7/max(abs(out)))
 # Smooth residual sample discontinuity while preserving all the recorded texture.
 correction=out[-1]-out[0];out-=np.linspace(0,correction,len(out));out-=out.mean()
 dest=pathlib.Path('game/assets/audio')/(name+'-engine.wav')
 with wave.open(str(dest),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(out,-.85,.85)*32767).astype('<i2').tobytes())
 print(dest,len(out)/sr,'RMS',round(float(np.sqrt(np.mean(out*out))),3),'seam',round(float(abs(out[0]-out[-1])),6))
