"""Time every letter of a known script in a recording (wav2vec2 CTC, Apache-2.0) and turn it into mouth shapes.
align(wav, script) -> [(viseme, start, end)], [(word, start, end)]. script: 'word' entries spelled as groups, see WORDS."""
import numpy as np,soundfile as sf,torch,torchaudio.functional as AF
WORDS={k:[tuple(p.split(':')) for p in v.split()] for k,v in {
"brian":"b:MBP r:R i:AA a:EH n:L","why":"wh:UW y:AA","standing":"s:SZ t:L a:AE n:L d:L i:IH ng:K","bowl":"b:MBP ow:OW l:L","your":"y:IY our:AO","feet":"f:FV ee:IY t:L","soup":"s:SZ ou:UW p:MBP","since":"s:SZ i:IH n:L ce:SZ","when":"wh:UW e:EH n:L","manager":"m:MBP a:AE n:L a:IH g:SH er:R","just":"j:SH u:AA s:SZ t:L","drank":"d:SH r:R a:AE n:L k:K","did":"d:L i:IH d:L","see":"s:SZ ee:IY","doctor":"d:L o:AO c:K t:L or:EH","they":"th:TH e:EH y:IY","made":"m:MBP a:EH de:L","sign":"s:SZ ig:AA n:L","you're":"y:IY ou:AO 're:R","of":"o:AO f:FV","day":"d:L a:EH y:IY","needs":"n:L ee:IY d:L s:SZ","salt":"s:SZ a:AO l:L t:L","carpet":"c:K ar:AA p:MBP e:IH t:L","only":"o:OW n:L l:L y:IY","tuesday":"t:SH ue:UW s:SZ d:L a:EH y:IY","he":"h:EH e:IY","skips":"s:SZ k:K i:IH p:MBP s:SZ","breakfast":"b:MBP r:R ea:EH k:K f:FV a:EH s:SZ t:L","said":"s:SZ ai:EH d:L","add":"a:AE dd:L","don't":"d:L o:OW n't:L","like":"l:L i:AA ke:K","being":"b:MBP e:IY i:IH ng:K","told":"t:L o:OW l:L d:L","do":"d:L o:UW","two":"tw:L o:UW","yesterday":"y:IY e:EH s:SZ t:L er:EH d:L a:EH y:IY","was":"w:UW a:AO s:SZ","pumpkin":"p:MBP u:AA m:MBP p:MBP k:K i:IH n:L","gutted":"g:K u:AA tt:L e:IH d:L","go":"g:K o:OW","on":"o:AO n:L","then":"th:TH e:EH n:L","that's":"th:TH a:AE t:L 's:SZ",
"reason":"r:R ea:IY s:SZ o:AA n:L","not":"n:L o:AO t:L","becoming":"b:MBP e:IH c:K o:AA m:MBP i:IH ng:K","actual":"a:AE c:K t:SH u:UW a:EH l:L","have":"h:EH a:AE ve:FV","turned":"t:L ur:R n:L ed:L","into":"i:IH n:L t:L o:UW","know":"kn:L ow:OW","i'd":"i:AA 'd:L","bought":"b:MBP ough:AO t:L","shoes":"sh:SH oe:UW s:SZ","our":"ou:AA r:R","drink":"d:SH r:R i:IH n:L k:K","some":"s:SZ o:AA me:MBP","does":"d:L oe:AA s:SZ","every":"e:EH v:FV er:R y:IY","morning":"m:MBP or:AO n:L i:IH ng:K","never":"n:L e:EH v:FV er:R","once":"o:UW n:L ce:SZ","says":"s:SZ ay:EH s:SZ","thank":"th:TH a:AE n:L k:K","least":"l:L ea:IY s:SZ t:L","had":"h:EH a:AE d:L","little":"l:L i:IH tt:L le:L","taste":"t:L a:EH s:SZ te:L","need":"n:L ee:IY d:L","more":"m:MBP ore:AO","they've":"th:TH ey:EH 've:FV","put":"p:MBP u:UW t:L","up":"u:AA p:MBP","warning":"w:UW ar:AO n:L i:IH ng:K","about":"a:AA b:MBP ou:AA t:L","nobody":"n:L o:OW b:MBP o:AA d:L y:IY","even":"e:IY v:FV e:IH n:L","me":"m:MBP e:IY","font":"f:FV o:AO n:L t:L","menu":"m:MBP e:EH n:L u:UW","as":"a:AE s:SZ","finally":"f:FV i:AA n:L a:EH ll:L y:IY","went":"w:UW e:EH n:L t:L","with":"w:UW i:IH th:TH","didn't":"d:L i:IH d:L n't:L","speak":"s:SZ p:MBP ea:IY k:K","anyone":"a:EH n:L y:IY o:UW ne:L","you've":"y:IY ou:UW 've:FV","holding":"h:OW o:OW l:L d:L i:IH ng:K","bread":"b:MBP r:R ea:EH d:L","roll":"r:R o:OW ll:L","all":"a:AO ll:L","hate":"h:EH a:EH te:L","but":"b:MBP u:AA t:L","everyone's":"e:EH v:FV er:R y:IY o:UW ne:L 's:SZ","critic":"c:K r:R i:IH t:L i:IH c:K","until":"u:AA n:L t:L i:IH l:L","their":"th:TH eir:EH","own":"ow:OW n:L",
"uh":"uh:AA","hang":"h:EH a:AE ng:K","wow":"w:UW ow:AA","mmm":"mmm:MBP",
'good':'g:K oo:UW d:L','evening':'e:IY v:FV e:IH n:L i:IH ng:K','dunnowhere':'d:L u:AA nn:L o:OW w:UW here:EH','the':'th:TH e:EH','horse':'h:AO or:AO se:SZ','has':'h:EH a:AE s:SZ','been':'b:MBP ee:IH n:L','promoted':'p:MBP r:R o:OW m:MBP o:OW t:L e:IH d:L','and':'a:AE nd:L','knee':'kn:L ee:IY','in':'i:IH n:L','lake':'l:L a:EH ke:K','bent':'b:MBP e:EH nt:L','officials':'o:AA ff:FV i:IH ci:SH a:AA l:L s:SZ','say':'s:SZ a:EH y:IY','this':'th:TH i:IH s:SZ','is':'i:IH s:SZ','fine':'f:FV i:AA n:L e:L',"kevin":"k:K e:EH v:FV i:IH n:L","wrote":"wr:R o:OW te:L","house":"h:AA ou:UW se:SZ","that":"th:TH a:AE t:L","isn't":"i:IH s:SZ n't:L","it":"i:IH t:L","back":"b:MBP a:AE ck:K","we":"w:UW e:IY","are":"are:AA","at":"a:AE t:L","home":"h:OW o:OW me:MBP","where":"wh:UW ere:EH","you":"y:IY ou:UW","i'm":"i:AA 'm:MBP","right":"r:R igh:AA t:L","outside":"ou:AA t:L s:SZ i:AA de:L","can":"c:K a:AE n:L","hear":"h:IY ear:EH","how":"h:AA ow:UW","please":"p:MBP l:L ea:IY se:SZ","get":"g:K e:EH t:L","off":"o:AO ff:FV","roof":"r:R oo:UW f:FV","oh":"oh:OW","sorry":"s:SZ o:AO rr:R y:IY","asked":"a:AA s:SZ ked:K","for":"f:FV or:AO","quiet":"qu:UW i:AA et:EH","after":"a:AA f:FV t:L er:EH","nine":"n:L i:AA ne:L","so":"s:SZ o:OW","i":"i:AA","them":"th:TH e:EH m:MBP","letter":"l:L e:EH tt:L er:R","we're":"w:UW e:IY 're:R","um":"u:AA m:MBP","okay":"o:OW k:K ay:EH","what":"wh:UW a:AO t:L","now":"n:L o:AA w:UW","sale":"s:SZ a:EH le:L","very":"v:FV e:EH r:R y:IY","apart":"a:AA p:MBP ar:AA t:L","from":"f:FV ro:AO m:MBP","it's":"i:IH t:L 's:SZ",'here':'h:EH e:IY re:R','welcome':'w:UW e:EH l:L c:K o:AA me:MBP','to':'t:L o:UW','population':'p:MBP o:AA p:MBP u:UW l:L a:EH ti:SH o:IH n:L','roughly':'r:R ou:AA gh:FV l:L y:IY',"where's":"wh:UW ere:EH 's:SZ","there's":"th:TH ere:EH 's:SZ",'there':'th:TH ere:EH','number':'n:L u:AA m:MBP b:MBP er:R','six':'s:SZ i:IH x:K','a':'a:AA','five':'f:FV i:AA ve:FV','seven':'s:SZ e:EH v:FV e:IH n:L','no':'n:L o:OW','moved':'m:MBP o:UW v:FV ed:L'}.items()}
# words not in the table are spelled from common English letter groups: good enough for a mouth, add the odd ones above
_G=[(g,v) for v,L in {"SH":"sch tch sh ch j","IY":"eigh:EH ee ea ie","UW":"oo ew ough:AO","AO":"augh or ore our aw au oa:OW","AA":"igh ar ou","EH":"are:EH air ay ai ei ey:IY","TH":"th","FV":"ph ff ve f v","MBP":"mm bb pp me: b m p","K":"ck ng nk c k g q x h:EH","L":"ll tt dd nn d l n t","R":"wr:R rr er ir ur r","SZ":"ss ce se s z","_":"a:AE e:EH i:IH o:AO u:AA w:UW wh:UW y:IY kn:L 'm:MBP 'd:L 't:L 'll:L 's:SZ 've:FV 're:R"}.items() for g,v in [(x.split(':')+[v])[:2] if ':' in x and x.split(':')[1] else (x.strip(':'),v) for x in L.split()]]
_G.sort(key=lambda x:-len(x[0]))
def spell(w):
    if w in WORDS: return WORDS[w]
    o=[];i=0
    while i<len(w):
        g,v=next((g,v) for g,v in _G if w.startswith(g,i));end=i+len(g)==len(w)
        if g=='e' and end and o and len(w)>2: o[-1]=(o[-1][0]+'e',o[-1][1])
        else: o.append((g,v))
        i+=len(g)
    return o
WORDS.update({k:[tuple(p.split(':')) for p in v.split()] for k,v in {"foot":"f:FV oo:UW t:L","fell":"f:FV e:EH ll:L","shoe":"sh:SH oe:UW","week":"w:UW ee:IY k:K","long":"l:L o:AO ng:K","honestly":"ho:AO n:L e:EH s:SZ t:L l:L y:IY","everybody":"e:EH v:FV er:R y:IY b:MBP o:AO d:L y:IY","anybody":"a:EH n:L y:IY b:MBP o:AO d:L y:IY","anything":"a:EH n:L y:IY th:TH i:IH ng:K","nothing":"n:L o:AA th:TH i:IH ng:K","stop":"s:SZ t:L o:AO p:MBP","saying":"s:SZ ay:EH i:IH ng:K","time":"t:L i:AA me:MBP","meant":"m:MBP ea:EH n:L t:L","people":"p:MBP eo:IY p:MBP le:L","taking":"t:L a:EH k:K i:IH ng:K","take":"t:L a:EH ke:K","going":"g:K o:OW i:IH ng:K","love":"l:L o:AA ve:FV","lovely":"l:L o:AA ve:FV l:L y:IY","darling":"d:L ar:AA l:L i:IH ng:K","street":"s:SZ t:L r:R ee:IY t:L","talk":"t:L al:AO k:K","popular":"p:MBP o:AO p:MBP u:UW l:L ar:AA","look":"l:L oo:UW k:K","fined":"f:FV i:AA ne:L d:L","dee":"d:L ee:IY","mayor":"m:MBP a:EH y:IY or:AA","fog":"f:FV o:AO g:K","eating":"ea:IY t:L i:IH ng:K","he's":"h:EH e:IY 's:SZ","he'd":"h:EH e:IY 'd:L","find":"f:FV i:AA n:L d:L","quite":"qu:UW i:AA te:L","rude":"r:R u:UW de:L","actually":"a:AE c:K t:SH u:UW a:EH l:L l:L y:IY","i'll":"i:AA 'll:L","it'll":"i:IH t:L 'll:L","telly":"t:L e:EH ll:L y:IY","kind":"k:K i:AA n:L d:L","both":"b:MBP o:OW th:TH","lost":"l:L o:AO s:SZ t:L","local":"l:L o:OW c:K a:AA l:L","us":"u:AA s:SZ","ohh":"ohh:OW","my":"m:MBP y:AA","am":"a:AE m:MBP","who":"wh:UW o:UW","will":"w:UW i:IH ll:L","legs":"l:L e:EH g:K s:SZ","feeling":"f:FV ee:IY l:L i:IH ng:K","today":"t:L o:UW d:L a:EH y:IY","his":"h:EH i:IH s:SZ","tells":"t:L e:EH ll:L s:SZ","him":"h:EH i:IH m:MBP","think":"th:TH i:IH n:L k:K"}.items()})
_m=None
def align(path,text):
    global _m
    if _m is None:
        from transformers import AutoProcessor,Wav2Vec2ForCTC
        _m=(AutoProcessor.from_pretrained('/opt/tts/w2v'),Wav2Vec2ForCTC.from_pretrained('/opt/tts/w2v').eval())
    P,M=_m;a,sr=sf.read(path);b=AF.resample(torch.tensor(a,dtype=torch.float32),sr,16000);b=(b-b.mean())/(b.std()+1e-6)
    with torch.no_grad(): lp=torch.log_softmax(M(b[None]).logits[0],-1).numpy()
    V=P.tokenizer.get_vocab();seq=[];tag=[];W=text.lower().split()
    for wi,w in enumerate(W):
        assert ''.join(g for g,_ in spell(w))==w,w
        if wi: seq.append(V['|']);tag.append(None)
        for gi,(g,v) in enumerate(spell(w)):
            for c in g: seq.append(V[c.upper()]);tag.append((wi,gi,v))
    # plain CTC Viterbi with blanks between letters
    S=[0]+[x for s in seq for x in (s,0)];T,N=len(lp),len(S);D=np.full((T,N),-1e9);B=np.zeros((T,N),int);D[0,0]=lp[0,0];D[0,1]=lp[0,S[1]]
    for t in range(1,T):
        for n in range(N):
            c=[(D[t-1,n],n)]+([(D[t-1,n-1],n-1)] if n else [])+([(D[t-1,n-2],n-2)] if n>1 and S[n] and S[n]!=S[n-2] else []);q=max(c);D[t,n]=q[0]+lp[t,S[n]];B[t,n]=q[1]
    n=N-1 if D[-1,N-1]>D[-1,N-2] else N-2;path=[n]
    for t in range(T-1,0,-1): n=B[t,n];path.append(n)
    path=path[::-1];h=len(b)/16000/T;on={}
    for t,n in enumerate(path):
        if n%2: on.setdefault((n-1)//2,[t,t])[1]=t
    G=[]
    for i,g in enumerate(tag):
        if g is None or i not in on: continue
        s,e=on[i][0]*h,(on[i][1]+1)*h
        if G and G[-1][0][:2]==g[:2]: G[-1][2]=e
        else: G.append([g,s,e])
    # each shape holds until the next begins; long gaps between words close the mouth
    hop=sr//100;env=np.array([np.sqrt((a[i:i+hop]**2).mean()) for i in range(0,len(a),hop)]);loud=env>env.max()*.05;vis=[];wd={}
    for i,(g,s,e) in enumerate(G):
        nx=G[i+1][1] if i+1<len(G) else len(a)/sr;end=nx
        if nx-e>.12:
            k=int(e*100)
            while k<int(nx*100) and k<len(loud) and loud[k]: k+=1
            end=min(nx,max(e,k/100));m=min(int(nx*100),len(loud))
            while m>k and loud[m-1]: m-=1
            if i+1<len(G) and m/100<nx: G[i+1][1]=max(end,m/100)   # the letter model fires late on long vowels: start where the voice starts
        vis.append((g[2],round(s,3),round(end,3)));w=wd.setdefault(g[0],[W[g[0]],s,end]);w[2]=end
    return vis,[tuple(x) for x in wd.values()],float(D[-1].max()/T)
if __name__=='__main__':
    R='/home/user/content-business/engine/assets/voices/cast/'
    for f,t in (('pam-test1.wav','good evening dunnowhere the horse has been promoted and the knee in the lake has bent officials say this is fine'),('kevin-test1.wav','the knee the knee moved')):
        v,w,q=align(R+f,t);print(f,'fit',round(q,3));print(' '.join(f'{a}[{b:.2f}-{c:.2f}]' for a,b,c in w));print(' '.join(f'{a}{b:.2f}' for a,b,c in v))
