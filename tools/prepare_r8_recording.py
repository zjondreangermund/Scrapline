"""Trim and loop the CC BY 4.0 R8 field recording; RPM is estimated, not telemetry.
Run: python tools/prepare_r8_recording.py [/path/to/downloaded-preview.mp3]
"""
import pathlib,sys,urllib.request,subprocess,wave,json,hashlib
import numpy as np
from scipy.signal import butter,sosfiltfilt
url='https://cdn.freesound.org/previews/457/457733_1900571-hq.mp3'
source=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/scrapline-r8-source.mp3')
if not source.exists():urllib.request.urlretrieve(url,source)
sr=24000
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(source),'-ac','1','-ar',str(sr),'-f','f32le','-'])
a=np.frombuffer(raw,'<f4').astype(float);assert len(a)>120*sr
sos=butter(3,[45,9500],fs=sr,btype='bandpass',output='sos')
clean=sosfiltfilt(sos,a)
# The source has two different microphones. Its second channel becomes almost
# a sine wave at held revs. A mono downmix let that channel dominate all the
# derived high-RPM banks. Keep the richer first microphone for loaded ranges.
engineRaw=subprocess.check_output(['ffmpeg','-v','error','-i',str(source),'-af','pan=mono|c0=c0','-ar',str(sr),'-f','f32le','-'])
engine=sosfiltfilt(sos,np.frombuffer(engineRaw,'<f4').astype(float))
root=pathlib.Path('game/assets/audio/r8-recorded');root.mkdir(exist_ok=True);layers=[];regions=[]
# Match the measured firing-harmonic trend across the quiet source excerpts.
# Higher ranges are derived offline with formants preserved, rather than speeding
# one low-RPM loop up 4x during gameplay. Calibration remains estimated.
configs=[(9,850,850),(20,984,1300),(34,1392,1900),(50,2052,2800),(50,2052,4100),(50,2052,5800),(50,2052,7600),(50,2052,8700)]
for i,(start,sourceRpm,rpm) in enumerate(configs):
 begin=round(start*sr);native=(engine if i else clean)[begin:begin+round(.65*sr)].copy();pitch=rpm/sourceRpm
 processed=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','pipe:0','-af',f'rubberband=pitch={pitch}:formant=preserved:pitchq=quality','-f','f32le','pipe:1'],input=np.tile(native,16).astype('<f4').tobytes()),'<f4').astype(float)
 begin=2*sr;overlap=384;head=processed[begin:begin+overlap];best=None
 for end in range(begin+12000-600,begin+12000+600):
  tail=processed[end-overlap:end];score=np.dot(head,tail)/max(1e-12,np.linalg.norm(head)*np.linalg.norm(tail))
  if best is None or score>best[0]:best=(score,end)
 b=processed[begin:best[1]].copy();w=.5-.5*np.cos(np.linspace(0,np.pi,overlap));loop=b[:-overlap].copy();loop[:overlap]=b[-overlap:]*(1-w)+b[:overlap]*w
 loop[-48:]+=(loop[0]-loop[-1])*(.5-.5*np.cos(np.linspace(0,np.pi,48)))
 gain=min(.18/max(1e-9,np.sqrt(np.mean(loop*loop))),.65/max(1e-9,max(abs(loop))));loop*=gain
 path=root/f'r8-{i}.wav'
 with wave.open(str(path),'wb') as out:out.setnchannels(1);out.setsampwidth(2);out.setframerate(sr);out.writeframes((loop*32767).astype('<i2').tobytes())
 layers.append(dict(url='/'+str(path),baseRpm=rpm,role='idle' if i==0 else 'load'))
 regions.append(dict(path=str(path),sourceStart=start,sourceEnd=start+.65,sourceChannel=0 if i else 'mono',sourceBaseRpmEstimate=sourceRpm,baseRpmEstimate=rpm,offlinePitchRatio=pitch,processing=('First microphone preserves multiple exhaust harmonics; ' if i else '')+'Rubber Band formant-preserved pitch bank; phase-matched seam and endpoint correction',seamCorrelation=best[0],gain=gain,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
pathlib.Path('web/r8RecordedBank.js').write_text('// Real Audi R8 PCM; exact model year/engine trim is not verified by the recorder.\nexport const R8_RECORDED_BANK='+json.dumps(layers,indent=2)+';\n')
(root/'provenance.json').write_text(json.dumps(dict(title='Audi R8 Idling Reving Backfire.wav',author='Jonas_Jocys (Jonas Jocys)',source='https://freesound.org/people/Jonas_Jocys/sounds/457733/',download=url,license='CC BY 4.0',licenseUrl='https://creativecommons.org/licenses/by/4.0/',sourceSha256=hashlib.sha256(source.read_bytes()).hexdigest(),engineTrimVerified=False,changes='Idle retains original mono mix; loaded ranges select source channel 0 to avoid the near-sinusoidal second microphone dominating acceleration. Bandpass, stable excerpts, formant-preserved derived RPM ranges, phase-matched crossfade seams and gain normalization. RPM calibration estimated; high ranges are derived, not native recordings.',regions=regions),indent=2)+'\n')
