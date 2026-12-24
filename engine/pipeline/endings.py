"""Does each sentence end like a statement? Measures the pitch at the end of every sentence in a recording.
sentences(wav, text) -> [{s, q, t0, t1, rise, end, bad}]
 rise: how far the voice climbs at the very end, above its lowest point in the last half second (semitones)
 end:  where it finishes compared with the middle of its own sentence (semitones, negative = lower)
A statement should finish low and flat or falling. bad = it is not a question, but it ends going up."""
import re,sys,json,numpy as np,parselmouth
from lipsync import align
RISE,END=2.2,1.5
def pitch(path):
    p=parselmouth.Sound(str(path)).to_pitch_ac(time_step=.005,pitch_floor=65,pitch_ceiling=420,octave_jump_cost=.6,voicing_threshold=.40)
    f=p.selected_array['frequency'];return p.xs(),np.where(f>0,12*np.log2(np.maximum(f,1)/100),np.nan)
def sentences(path,text):
    text=text.replace('|',' ').replace('’',"'");S=[x.strip() for x in re.split(r'(?<=[.?!])\s+',text) if re.search('[A-Za-z]',x)]
    clean=[re.sub(r"[^a-z' ]",'',x.lower().replace('-',' ')).split() for x in S];W=align(str(path),' '.join(w for c in clean for w in c))[1];X,F=pitch(path);o=[];i=0
    for s,c in zip(S,clean):
        w=W[i:i+len(c)];i+=len(c)
        if not w: continue
        t0,t1=w[0][1],w[-1][2];nx=W[i][1] if i<len(W) else X[-1];k=(X>=t0)&(X<=min(t1+.25,nx-.02));x,f=X[k],F[k];v=~np.isnan(f);x,f=x[v],f[v]
        if len(f)<12: o.append(dict(s=s,q='?' in s,t0=t0,t1=t1,rise=0,end=0,bad=False));continue
        med=np.median(f);ok=np.abs(f-med)<14;x,f=x[ok],f[ok];g=np.array([np.median(f[max(0,j-3):j+4]) for j in range(len(f))])
        e=np.median(g[-10:]);tail=g[x>x[-1]-.5];rise=e-tail.min();end=e-np.median(g);q='?' in s;ell=s.endswith('...')
        o.append(dict(s=s,q=q,t0=round(float(t0),2),t1=round(float(t1),2),rise=round(float(rise),1),end=round(float(end),1),bad=bool(not q and not ell and (rise>RISE or end>END))))
    return o
if __name__=='__main__':
    for j in json.load(open(sys.argv[1])):
        for r in sentences(j['wav'],j['text']): print(json.dumps(dict(who=j.get('who'),id=j.get('id'),**r),ensure_ascii=False),flush=True)
