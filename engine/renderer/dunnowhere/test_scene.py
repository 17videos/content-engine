"""Sound and timing for the first Dunnowhere test scene. python3 test_scene.py OUTDIR
All sounds are synthesised here or acted by Qwen3-TTS VoiceDesign (Apache-2.0), see assets/voices/cast."""
import sys,json,numpy as np,soundfile as sf
from pathlib import Path
E=Path(__file__).resolve().parents[2];sys.path.insert(0,str(E/'pipeline'))
import lipsync as LS
O=Path(sys.argv[1]);O.mkdir(parents=True,exist_ok=True);SR=24000;FPS=24;rng=np.random.default_rng(3);C=E/'assets/voices/cast'
def load(f,pk):
    a,r=sf.read(C/f);assert r==SR;return a*(pk/np.sqrt(np.mean(a[np.abs(a)>.02]**2)))
pam,kev,scream=load('pam-test1.wav',.13),load('kevin-test1.wav',.15),load('kevin-scream.wav',.15)
pv,pw,_=LS.align(C/'pam-test1.wav','good evening dunnowhere the horse has been promoted and the knee in the lake has bent officials say this is fine')
kv,kw,_=LS.align(C/'kevin-test1.wav','the knee the knee moved')
W=lambda n,k=0:[w for w in pw if w[0]==n][k]
cuts=[(0,W('dunnowhere')[2]+.12),(W('the')[1]-.08,W('promoted')[2]+.15),(W('and')[1]-.08,W('bent')[2]+.18),(W('officials')[1]-.08,len(pam)/SR)]
q=lambda t:round(t*12)/12
T={};T['l0']=.6;T['kevIn']=.95;T['s2']=q(T['l0']+cuts[0][1]+.15);T['horseIn']=T['s2']-.1;T['l1']=T['s2']+.3;T['ear']=T['s2']+1.7
at=lambda l,t:T[f'l{l}']+t-cuts[l][0]
T['prom']=at(1,W('promoted')[1]);T['s3']=q(max(at(1,cuts[1][1])+.2,T['horseIn']+2.2));T['graze']=T['s3']-.65;T['l2']=T['s3']+.2
T['bend']=at(2,W('bent')[1])-.05;T['thud']=T['bend']+.68;T['notice']=T['bend']+.6;T['s4']=q(T['notice']+1.0)
T['say']=T['s4']+.42;T['sayEnd']=T['say']+len(kev)/SR;T['scream']=T['sayEnd']+.5;T['screamEnd']=T['scream']+len(scream)/SR;T['slump']=T['screamEnd']+.1
T['s5']=q(T['screamEnd']+.6);T['l3']=T['s5']+.35;T['say5']=at(3,W('say')[1]);T['fine']=at(3,W('fine')[1]);T['lid']=at(3,cuts[3][1])+.3;end=q(T['lid']+1.3)
blinks=[T['s2']-.12,T['bend']-.45,T['sayEnd']+.12,T['say5']+.35]
n=int(end*SR);mix=np.zeros(n);voice=np.zeros(n);kvoice=np.zeros(n)
def put(b,a,t,g=1.):
    i=int(t*SR);m=min(len(a),n-i);b[i:i+m]+=a[:m]*g
def fade(a):
    a=a.copy();k=int(.012*SR);a[:k]*=np.linspace(0,1,k);a[-k:]*=np.linspace(1,0,k);return a
for l,(a,b) in enumerate(cuts): put(voice,fade(pam[int(a*SR):int(b*SR)]),T[f'l{l}'],1.28 if l==3 else 1.)
put(kvoice,fade(kev),T['say'])
# mouth shapes on the film's clock. Consonants are quick; the vowel after them takes the time
def track(v,off):
    o=[];FAST={'MBP','FV','L','K','TH','R'}
    for k,(name,a,b) in enumerate(v):
        if o and o[-1][3]: a=o[-1][2]
        e=b;early=name in FAST and b-a>.11 and k+1<len(v) and abs(v[k+1][1]-b)<.01
        if early: e=a+.11
        o.append([name,a,e,early])
    return [(x,a+off,b+off) for x,a,b,_ in o]
tr=[]
for l,(a,b) in enumerate(cuts): tr+=track([x for x in pv if a<=x[1]<b],T[f'l{l}']-a)
f=[k for k,x in enumerate(tr) if x[0]=='AA'][-1];nm,a,b=tr[f];tr[f:f+1]=[(nm,a,a+(b-a)*.6),('IY',a+(b-a)*.6,b)]   # the long "i" in fine
ktr=track(kv,T['say'])
def shape(tr,t):
    for x,a,b in tr:
        if a<=t<b: return x
    return 'rest'
def lane(tr,sig):
    ref=np.percentile(np.abs(sig[np.abs(sig)>.02]),92);o=[]
    for fr in range(int(round(end*FPS))+1):
        t=fr/FPS;w=sig[max(0,int((t-.03)*SR)):int((t+.05)*SR)];r=float(min(1,np.sqrt((w**2).mean())/ref*1.25)) if len(w) else 0
        c=[shape(tr,t+d) for d in (-.005,.025,.055)];hit=[x for x in (shape(tr,t+d) for d in (.0,.015,.03)) if x in('MBP','FV')]
        o.append([[hit[0]]*3 if hit else c,round(r,3)])
    return o
mouth,kmouth=lane(tr,voice),lane(ktr,kvoice)
tt=lambda d:np.arange(int(d*SR))/SR
def lp(x,a):
    y=np.zeros_like(x);v=0.
    for i in range(len(x)): v+=a*(x[i]-v);y[i]=v
    return y
# news sting, quiet lakeside air
for i,fq in enumerate((392,392,523.25)):
    t=tt(1.1 if i==2 else .3);put(mix,(np.sin(2*np.pi*fq*t)+.3*np.sin(4*np.pi*fq*t)+.12*np.sin(8*np.pi*fq*t))*np.exp(-t*(3.2 if i==2 else 9))*np.minimum(1,t/.004),.04+i*.14,.13)
air=lp(rng.standard_normal(n),.03);air/=np.abs(air).max();mix+=air*.035*(1+.5*np.sin(2*np.pi*np.arange(n)/SR/3.1))
def clop(p):
    t=tt(.09);return (np.sin(2*np.pi*p*t)*np.exp(-t*70)+.5*np.sin(2*np.pi*p*2.3*t)*np.exp(-t*110))
for i in range(6): put(mix,clop(620 if i%2 else 540),T['horseIn']+.10+i*.215,.16)
for i in range(3):
    t=tt(.06);put(mix,np.sin(2*np.pi*150*t)*np.exp(-t*60),T['kevIn']+.2+i*.33,.13)
# the Knee: long rubbery creak, thud, splash
t=tt(.6);cr=np.sign(np.sin(2*np.pi*np.cumsum(46+70*t)/SR))*np.exp(-((t-.32)/.2)**2);cr=lp(cr,.12);put(mix,cr/np.abs(cr).max(),T['bend']-.05,.14)
t=tt(.7);put(mix,np.sin(2*np.pi*np.cumsum(48+50*np.exp(-t*18))/SR)*np.exp(-t*6),T['thud'],.36)
t=tt(1.5);spl=lp(rng.standard_normal(len(t)),.35)*np.minimum(1,t/.05)*np.exp(-t*2.8);put(mix,spl/np.abs(spl).max(),T['thud']+.02,.20)
put(kvoice,fade(scream),T['scream'],1.0)
t=tt(.07);put(mix,np.sin(2*np.pi*(1500+1500*t/.07)*t)*np.exp(-t*35),T['lid'],.05)  # the eyelid
rv=np.zeros(n)
for d,g in ((.031,.10),(.047,.07),(.071,.05)): rv[int(d*SR):]+=(voice+kvoice)[:-int(d*SR)]*g
o=voice+kvoice+rv*.6+mix;fi=int(.25*SR);o[-fi:]*=np.linspace(1,0,fi);o*=.92/np.abs(o).max();sf.write(O/'mix.wav',o,SR)
cfg=dict(w=1080,h=1920,fps=FPS,frames=int(round(end*FPS)),t=T,mouth=mouth,kmouth=kmouth,blinks=blinks);json.dump(cfg,open(O/'cfg.json','w'))
print('seconds',round(end,2),'frames',cfg['frames']);print({k:round(v,2) for k,v in T.items()});print(' '.join(m[0][1] for m in mouth))
