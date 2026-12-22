"""Shared scene sound helpers: place voice lines on the film's clock and make a mouth track for each speaker."""
import numpy as np,soundfile as sf
import lipsync as LS
SR=24000
def load(f,pk=.14):
    a,r=sf.read(f);assert r==SR;return a*(pk/np.sqrt(np.mean(a[np.abs(a)>.02]**2)))
def put(b,a,t,g=1.):
    i=int(t*SR);m=min(len(a),len(b)-i);b[i:i+m]+=a[:m]*g
def fade(a):
    a=a.copy();k=int(.012*SR);a[:k]*=np.linspace(0,1,k);a[-k:]*=np.linspace(1,0,k);return a
def track(v,off):
    o=[];FAST={'MBP','FV','L','K','TH','R'}
    for k,(name,a,b) in enumerate(v):
        if o and o[-1][3]: a=o[-1][2]
        e=b;early=name in FAST and b-a>.11 and k+1<len(v) and abs(v[k+1][1]-b)<.01
        if early: e=a+.11
        o.append([name,a,e,early])
    return [(x,a+off,b+off) for x,a,b,_ in o]
class Speaker:
    def __init__(s,n): s.sig=np.zeros(n);s.tr=[]
    def line(s,path,text,t,g=1.,pk=.14):
        a=load(path,pk);v,w,fit=LS.align(path,text);print(text[:30],'fit',round(float(fit),2));put(s.sig,fade(a),t,g);s.tr+=track(v,t);return [(x,b+t,e+t) for x,b,e in w],t+len(a)/SR
    def lane(s,frames,fps):
        def shape(t): return next((x for x,a,b in s.tr if a<=t<b),'rest')
        ref=np.percentile(np.abs(s.sig[np.abs(s.sig)>.02]),92);o=[]
        for fr in range(frames+1):
            t=fr/fps;w=s.sig[max(0,int((t-.03)*SR)):int((t+.05)*SR)];r=float(min(1,np.sqrt((w**2).mean())/ref*1.25)) if len(w) else 0
            c=[shape(t+d) for d in (-.005,.025,.055)];hit=[x for x in (shape(t+d) for d in (0,.015,.03)) if x in('MBP','FV')]
            o.append([[hit[0]]*3 if hit else c,round(r,3)])
        return o
def lp(x,a):
    y=np.zeros_like(x);v=0.
    for i in range(len(x)): v+=a*(x[i]-v);y[i]=v
    return y
