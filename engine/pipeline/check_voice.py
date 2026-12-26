"""Check recorded lines before they go in a film: endings, rhythm and how much the pitch moves.
Usage: /opt/tts/v/bin/python check_voice.py jobs.json     jobs: [{wav, text, who?}]
 UP    a statement that climbs at the end like a question (see endings.py)
 EVEN  words start at nearly equal gaps, which sounds like a machine
 FLAT  the pitch hardly moves inside the sentence
 mid   middle pitch of the sentence in Hz: compare it with the character's other lines to spot drift
A flag means listen again or record another take. No flags does not prove that a line sounds good."""
import sys,json,re,numpy as np
from endings import sentences,pitch,align
EVEN,FLAT=.30,2.5
def check(wav,text):
    text=text.replace('|',' ').replace('’',"'");X,F=pitch(wav);R=sentences(wav,text)
    C=[re.sub("[^a-z' ]",'',r['s'].lower().replace('-',' ')).split() for r in R];W=align(str(wav),' '.join(w for c in C for w in c))[1];i=0
    for r,c in zip(R,C):
        w=W[i:i+len(c)];i+=len(c);g=F[(X>=r['t0'])&(X<=r['t1']+.05)];g=g[~np.isnan(g)]
        r['range']=round(float(np.percentile(g,90)-np.percentile(g,10)),1) if len(g)>5 else None;r['mid']=round(100*2**(float(np.median(g))/12)) if len(g)>5 else None
        d=np.diff([x[1] for x in w]);r['uneven']=round(float(d.std()/d.mean()),2) if len(c)>4 else None
        r['flags']=[n for n,b in(('UP',r['bad']),('EVEN',r['uneven'] is not None and r['uneven']<EVEN),('FLAT',r['range'] is not None and len(c)>4 and r['range']<FLAT)) if b]
    return R
if __name__=='__main__':
    n=0
    for j in json.load(open(sys.argv[1])):
        print('##',j.get('who',''),j['wav'])
        for r in check(j['wav'],j['text']):
            n+=len(r['flags']);print(f"  {r['s'][:58]:58} rise {r['rise']:5} uneven {r['uneven']} range {r['range']} mid {r['mid']}  {' '.join(r['flags'])}",flush=True)
    print(n,'flags')
