"""Sound and timing for the first Dunnowhere test scene. python3 test_scene.py OUTDIR
All sounds are synthesised here or spoken by Kokoro (Apache-2.0)."""
import sys,json,numpy as np,soundfile as sf
from pathlib import Path
E=Path(__file__).resolve().parents[2];sys.path.insert(0,str(E/'pipeline'))
import audio as A
O=Path(sys.argv[1]);SR=24000;FPS=12;rng=np.random.default_rng(3)
def say(t,v='bf_emma',lang='en-gb',sp=.88):
    a,_=A.kokoro().create(t,voice=v,speed=sp,lang=lang);a,_=A.trim(np.asarray(a,dtype=np.float32));return a*(.5/np.abs(a).max())
L=[say(t) for t in ('Good evening, Dunnowhere.','The horse has been promoted.','And the knee in the lake... has bent.','Officials say this is fine.')]
D=[len(a)/SR for a in L]
# Kevin's scream: one steady "ah" from the voice model, held and bent upwards by overlapping single voice pulses
def shout(d=1.28):
    y,_=A.kokoro().create('ˈɑːː',voice='am_liam',speed=.6,lang='en-us',is_phonemes=True);y=np.asarray(y,float);best=None
    for i in range(0,len(y)-2400,240):   # steadiest loud, voiced 100 ms
        w=y[i:i+2400];c=np.correlate(w,w,'full')[2399:];lo,hi=SR//260,SR//75;k=lo+int(np.argmax(c[lo:hi]));q=c[k]/c[0]*np.sqrt((w**2).mean())
        if best is None or q>best[0]: best=(q,i,k)
    _,i,P=best;seg=y[max(0,i-P*2):i+2400+P*2];m=int(np.argmax(np.abs(seg[P:3*P])))+P;marks=[]
    while m+P<len(seg): marks.append(m);m+=P;m=m-P//5+int(np.argmax(np.abs(seg[m-P//5:min(len(seg),m+P//5)]))) if m+P<len(seg) else m
    n=int(d*SR);o=np.zeros(n+2*P);pos=float(P);r=np.random.default_rng(5);w=np.hanning(2*P)
    while pos<n:
        x=pos/n;f=250+130*np.sin(np.pi*min(1,x*1.25)**.7)+9*np.sin(2*np.pi*7*pos/SR);g=seg[(k:=marks[r.integers(len(marks))])-P:k+P]
        if len(g)==2*P: o[int(pos)-P:int(pos)+P]+=g*w
        pos+=SR/f
    o=o[:n];t=np.arange(n)/n;o*=np.minimum(1,t/.04)*np.minimum(1,(1-t)/.22);return o/np.abs(o).max()*.55
scream=shout()
sp=A.speech_spans(L[2],.05);gaps=[(sp[i+1][0]-sp[i][1],sp[i+1][0]) for i in range(len(sp)-1)];bentAt=max(gaps)[1] if gaps else D[2]*.7
q=lambda t:round(t*FPS)/FPS
T={};T['l0']=.6;T['kevIn']=.95;T['s2']=q(T['l0']+D[0]+.25);T['horseIn']=T['s2']-.1;T['l1']=T['s2']+.3;T['ear']=T['s2']+1.6
T['s3']=q(max(T['l1']+D[1]+.35,T['horseIn']+2.2));T['graze']=T['s3']-.65;T['l2']=T['s3']+.2;T['bend']=T['l2']+bentAt+.05;T['thud']=T['bend']+.68
T['notice']=T['bend']+.55;T['s4']=q(T['notice']+1.15);T['scream']=T['s4']+.3;T['screamEnd']=T['scream']+len(scream)/SR;T['slump']=T['screamEnd']+.1
T['s5']=q(T['screamEnd']+.55);T['l3']=T['s5']+.4;T['lid']=T['l3']+D[3]+.3;end=q(T['lid']+1.25)
blinks=[T['s2']-.12,T['s4']+.95,T['l3']-.1]
n=int(end*SR);mix=np.zeros(n);voice=np.zeros(n)
def put(b,a,t,g=1.):
    i=int(t*SR);m=min(len(a),n-i);b[i:i+m]+=a[:m]*g
for i in range(4): put(voice,L[i],T[f'l{i}'])
# lip sync from Pam's voice: closed / small / open / wide per pose
mouth=[];amp=[];ref=np.percentile(np.abs(voice[np.abs(voice)>.02]),90)
for f in range(int(round(end*FPS))+1):
    s=voice[max(0,int((f/FPS-.01)*SR)):int((f/FPS+.075)*SR)];r=float(np.sqrt((s**2).mean()))/ref if len(s) else 0
    c=0
    if r>.05: X=np.abs(np.fft.rfft(s*np.hanning(len(s))))**2;fr=np.fft.rfftfreq(len(s),1/SR);k=(fr>250)&(fr<4500);c=(X[k]*fr[k]).sum()/X[k].sum()
    mouth.append('flat' if r<.10 else 'wide' if c>1150 else 'open' if r>.52 else 'small');amp.append(round(min(1,r),3))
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
put(mix,scream,T['scream'],.62)
t=tt(.07);put(mix,np.sin(2*np.pi*(1500+1500*t/.07)*t)*np.exp(-t*35),T['lid'],.05)  # the eyelid
o=voice*1.0+mix;fi=int(.25*SR);o[-fi:]*=np.linspace(1,0,fi);o*=.92/np.abs(o).max();sf.write(O/'mix.wav',o,SR)
cfg=dict(w=1080,h=1920,fps=FPS,frames=int(round(end*FPS)),t=T,mouth=mouth,amp=amp,blinks=blinks);json.dump(cfg,open(O/'cfg.json','w'))
print('seconds',end,'frames',cfg['frames'],'bent at',round(bentAt,2),'of',round(D[2],2),'gaps',[(round(a,2),round(b,2)) for a,b in gaps]);print({k:round(v,2) for k,v in T.items()});print(' '.join(m[0]+m[1] for m in mouth))
