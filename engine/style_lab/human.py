import numpy as np, json, os, sys
D='/tmp/claude-0/s/526904327069/scratchpad/mh/src/makehuman/data/'
rng=np.random.default_rng(4)
def load():
    V=[];F={};g=None
    for l in open(D+'3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g=l.split()[1]
        elif l.startswith('f '): F.setdefault(g,[]).append([int(p.split('/')[0])-1 for p in l.split()[1:]])
    return np.array(V),F
V0,F0=load()
def target(p):
    d=np.zeros_like(V0)
    for l in open(D+'targets/'+p+'.target'):
        if l.strip() and l[0]!='#':
            a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
BASE=V0+target('macrodetails/universal-male-young-averagemuscle-averageweight')+0.6*target('macrodetails/caucasian-male-young')+0.4*target('macrodetails/asian-male-young')
EX={n[:-7]:target('expression/units/caucasian/'+n[:-7]) for n in os.listdir(D+'targets/expression/units/caucasian') if n.endswith('.target')}
S=json.load(open(D+'rigs/default.mhskel')); W=json.load(open(D+'rigs/default_weights.mhw'))['weights']
names=[];
def visit(n):
    names.append(n)
    for m,b in S['bones'].items():
        if b['parent']==n: visit(m)
visit([n for n,b in S['bones'].items() if not b['parent']][0])
idx={n:i for i,n in enumerate(names)}
Wm=np.zeros((len(V0),len(names)))
for n,l in W.items():
    for i,w in l: Wm[i,idx[n]]+=w
s=Wm.sum(1); Wm[s==0,idx['head']]=1; Wm/=Wm.sum(1,keepdims=True)
def grp(*g): return np.unique(np.concatenate([np.array(sum(F0[x],[])) for x in g]))
HEADV=grp('helper-l-eye','helper-r-eye','helper-upper-teeth')
for g in ('helper-l-eye','helper-r-eye','helper-upper-teeth'):
    Wm[grp(g)]=0; Wm[grp(g),idx['head']]=1
def norm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def rot(ax,a):
    ax=norm(np.array(ax,float)); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def align(a,b):
    a,b=norm(np.array(a,float)),norm(np.array(b,float)); c=np.cross(a,b); n=np.linalg.norm(c)
    return np.eye(3) if n<1e-7 else rot(c,np.arctan2(n,a@b))
def joints(V):
    H={n:V[S['joints'][S['bones'][n]['head']]].mean(0) for n in names}; T={n:V[S['joints'][S['bones'][n]['tail']]].mean(0) for n in names}
    return H,T
rad=np.radians
# pose: dirs {bone: world dir}, loc {bone:(axis,deg)}, twist, curl {side:[5 lists]}
def skin(V,pose,scale):
    H,T=joints(V); G={};P={}
    for n in names:
        p=S['bones'][n]['parent']; Rp,Pp,Hp,sp=(np.eye(3),H[n],H[n],1.) if not p else (G[p][0],P[p],H[p],G[p][1])
        pos=Pp+sp*(Rp@(H[n]-Hp)); R=Rp
        if n in pose.get('dirs',{}):
            e=pose['ends'].get(n,n); R=align(Rp@(T[e]-H[n]),pose['dirs'][n])@R
        if n in pose.get('twist',{}): R=rot(R@(T[n]-H[n]),rad(pose['twist'][n]))@R
        if n in pose.get('loc',{}): ax,a=pose['loc'][n]; R=R@rot(ax,rad(a))
        if n.startswith('finger') and n[-1] in pose.get('curl',{}):
            sd=n[-1]; f=int(n[6]); k=int(n[8]); c=pose['curl'][sd][f-1][k-1]
            # palm normal from knuckles and wrist
            a=norm(H['finger3-1.'+sd]-H['wrist.'+sd]); b=norm(H['finger5-1.'+sd]-H['finger2-1.'+sd]); pn=norm(np.cross(a,b))*(1 if sd=='L' else -1)
            d=norm(T[n]-H[n])
            if f==1: ax=norm(np.cross(d,norm(H['finger5-1.'+sd]-H[n]+pn*1.0*pose.get('thumb',.3))))
            else: ax=norm(np.cross(d,pn))
            R=R@rot(ax,rad(c)*pose.get('curlsign',-1))
            sp_=pose.get('spread',{}).get(sd)
            if sp_ and k==1 and f>1: R=R@rot(pn,rad(sp_[f-2]))
        G[n]=(R,sp*scale.get(n,1.)); P[n]=pos
    out=np.zeros_like(V)
    for n in names:
        w=Wm[:,idx[n]]; m=w>0
        if m.any(): R,s_=G[n]; out[m]+=w[m,None]*(P[n]+s_*(V[m]-H[n])@R.T)
    return out,P,G
def subdiv(V,F,extra=None):
    F=np.array(F); n=len(V); fp=V[F].mean(1)
    E=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]); Es=np.sort(E,1); u,inv,cnt=np.unique(Es,axis=0,return_inverse=True,return_counts=True); inv=inv.ravel()
    fid=np.tile(np.arange(len(F)),4); fs=np.zeros((len(u),V.shape[1])); np.add.at(fs,inv,fp[fid])
    mid=V[u].mean(1); bd=cnt==1; ep=np.where(bd[:,None],mid,(V[u].sum(1)+fs)/4)
    ns=np.zeros((n,V.shape[1])); nc=np.zeros(n); np.add.at(ns,F.ravel(),np.repeat(fp,4,0)); np.add.at(nc,F.ravel(),1)
    ms=np.zeros((n,V.shape[1])); mc=np.zeros(n)
    for k in (0,1): np.add.at(ms,u[:,k],mid); np.add.at(mc,u[:,k],1)
    nv=np.maximum(mc,1)[:,None]; vp=(ns/np.maximum(nc,1)[:,None]+2*ms/nv+(nv-3)*V)/nv
    bs=np.zeros((n,V.shape[1])); bc=np.zeros(n)
    for k in (0,1): np.add.at(bs,u[bd][:,k],mid[bd]); np.add.at(bc,u[bd][:,k],1)
    b=bc>0; vp[b]=(bs[b]/bc[b][:,None]+V[b])/2; vp[nc==0]=V[nc==0]
    N=len(F); e=[n+N+inv[i*N:(i+1)*N] for i in range(4)]; c=n+np.arange(N)
    nf=np.concatenate([np.stack([F[:,i],e[i],c,e[i-1]],1) for i in range(4)])
    return np.concatenate([vp,fp,ep]),nf
def normals(V,F):
    F=np.array(F); fn=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]); N=np.zeros_like(V)
    for i in range(4): np.add.at(N,F[:,i],fn)
    return norm(N)
def lap(V,F,it,mask=None,k=.5):
    F=np.array(F); E=np.unique(np.sort(np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]),1),axis=0); c=np.zeros(len(V)); 
    for a in (0,1): np.add.at(c,E[:,a],1)
    V=V.copy(); w=k*(np.ones(len(V)) if mask is None else mask)
    for _ in range(it):
        s=np.zeros_like(V); np.add.at(s,E[:,0],V[E[:,1]]); np.add.at(s,E[:,1],V[E[:,0]]); o=c>0
        V[o]+=(w[o,None])*(s[o]/c[o,None]-V[o])
    return V
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
if __name__=='__main__':
    H,T=joints(BASE)
    for n in ['root','neck01','head','eye.L','jaw','shoulder01.L','upperarm01.L','lowerarm01.L','wrist.L','finger2-1.L','finger1-1.L','upperleg01.L','lowerleg01.L','foot.L','clavicle.L']: print(n,H[n].round(2),T[n].round(2))
    b=grp('body'); print(BASE[b].min(0),BASE[b].max(0)); e=BASE[grp('helper-l-eye')]; print('eye',e.mean(0),np.ptp(e,axis=0)/2)
    for k in ('eyebrows-left-up','mouth-eversion'):
        d=np.linalg.norm(EX[k],axis=1); i=np.argsort(-d)[:12]; print(k,BASE[i].round(2).tolist())
