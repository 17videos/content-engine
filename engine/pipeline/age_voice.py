"""Make a finished take sound like an old throat: drifting tremor in pitch and loudness, a little air. Usage: age_voice.py in.wav out.wav [seed] [speed]"""
import sys,subprocess,parselmouth,numpy as np,soundfile as sf
from parselmouth.praat import call
f,out=sys.argv[1:3];seed=int(sys.argv[3]) if len(sys.argv)>3 else 4;speed=sys.argv[4] if len(sys.argv)>4 else '1.06'
s=parselmouth.Sound(f);sr=int(s.sampling_frequency);m=call(s,'To Manipulation',.01,60,260);pt=call(m,'Extract pitch tier');rng=np.random.default_rng(seed)
t=np.arange(0,s.duration,.01);lpn=lambda n,k:np.convolve(rng.standard_normal(n+k),np.hanning(k)/np.sqrt((np.hanning(k)**2).sum()),'valid')[:n]
rate=5.1+.5*lpn(len(t),150);ph=2*np.pi*np.cumsum(rate)*.01;dep=np.clip(.36+.16*lpn(len(t),120),.12,.62)
trem=dep*np.sin(ph)+.10*lpn(len(t),7)
q=call('Create PitchTier','a',0,s.duration)
for i in range(1,call(pt,'Get number of points')+1):
    x=call(pt,'Get time from index',i);call(q,'Add point',x,call(pt,'Get value at index',i)*2**(np.interp(x,t,trem)/12))
call([m,q],'Replace pitch tier');o=call(m,'Get resynthesis (overlap-add)').values[0]
T=np.arange(len(o))/sr;o=o*(1-.11*np.interp(T,t,.5+.5*np.sin(ph+.6)))
w=np.hanning(int(.03*sr));env=np.convolve(np.abs(o),w/w.sum(),'same');z=np.convolve(np.diff(rng.standard_normal(len(o)),prepend=0),np.ones(3)/3,'same');o=o+z/np.std(z)*env*.045
sf.write(out+'.tmp.wav',o/np.abs(o).max()*.9,sr)
subprocess.run(['ffmpeg','-v','error','-y','-i',out+'.tmp.wav','-af','atempo='+speed,out],check=True);subprocess.run(['rm',out+'.tmp.wav'])
