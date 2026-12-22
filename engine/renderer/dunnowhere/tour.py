"""Sound and timing for the town tour. /opt/tts/v/bin/python tour.py OUTDIR"""
import sys,json,numpy as np,soundfile as sf
from pathlib import Path
E=Path(__file__).resolve().parents[2];sys.path.insert(0,str(E/'pipeline'))
from talk import *
O=Path(sys.argv[1]);O.mkdir(parents=True,exist_ok=True);FPS=24;C=E/'assets/voices/cast';rng=np.random.default_rng(5);q=lambda t:round(t*12)/12
n=int(20*SR);P,K=Speaker(n),Speaker(n);T={}
T['l0']=1.7;w,e=P.line(C/'pam-tour-welcome.wav','welcome to dunnowhere population roughly',T['l0'],pk=.13)
T['s2']=q(w[2][2]+.12);T['pop']=w[3][1];T['rough']=w[4][1];T['s3']=q(e+.45)
T['say']=T['s3']+.65;w,e=K.line(C/'kevin-tour-six.wav',"where's number six there's a five and a seven",T['say'],pk=.15)
g=lambda k:w[[x[0] for x in w].index(k)][1]
T['six']=g('six');T['five']=g('five');T['seven']=g('seven');T['sayEnd']=e;T['s4']=q(e+.75)
T['l1']=T['s4']+.75;w,e=P.line(C/'pam-tour-no-six.wav','there is no number six',T['l1'],1.15,.13);T['no']=w[2][1];T['end']=q(e+1.35);end=T['end'];n=int(end*SR);fr=int(round(end*FPS))
cfg=dict(page='tour.html',w=1080,h=1920,fps=FPS,frames=fr,t=T,mouth=P.lane(fr,FPS),kmouth=K.lane(fr,FPS),blinks=[T['pop']-.25,T['s4']+.35,e+.55]);json.dump(cfg,open(O/'cfg.json','w'))
mix=np.zeros(n);tt=lambda d:np.arange(int(d*SR))/SR
air=lp(rng.standard_normal(n),.03);mix+=air/np.abs(air).max()*.035*(1+.5*np.sin(2*np.pi*np.arange(n)/SR/3.1))
for i,(d,f) in enumerate(((0,392),(.18,523.25),(.36,659.25),(.62,587.33),(.80,783.99))):   # small vibraphone welcome
    t=tt(1.5);put(mix,(np.sin(2*np.pi*f*t)+.25*np.sin(8*np.pi*f*t)*np.exp(-t*14))*np.exp(-t*3.4)*(1+.15*np.sin(2*np.pi*5.5*t))*np.minimum(1,t/.004),.12+d,.09)
for d,f0 in ((1.0,2900),(1.16,3300),(T['s3']+.15,3100),(T['s3']+.29,2750),(T['s4']-.42,3000)):   # birds
    t=tt(.10);put(mix,np.sin(2*np.pi*np.cumsum(f0+900*np.sin(t*60))/SR)*np.sin(np.pi*t/.10)**2,d,.035)
v=(P.sig+K.sig)[:n];rv=np.zeros(n)
for d,a in ((.031,.10),(.047,.07),(.071,.05)): rv[int(d*SR):]+=v[:-int(d*SR)]*a
o=v+rv*.6+mix;f=int(.3*SR);o[-f:]*=np.linspace(1,0,f);sf.write(O/'mix.wav',o*.92/np.abs(o).max(),SR);print('frames',fr,{k:round(x,2) for k,x in T.items()})
