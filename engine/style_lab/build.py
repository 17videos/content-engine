import sys, json, numpy as np
from human import *
OUT='out/'; os.makedirs(OUT,exist_ok=True)
Fb=np.array(F0['body']); bodyv=grp('body')
H0,T0=joints(BASE)
STY={
 'real': dict(head=1.0,eye=1.0,hand=1.0,lapf=0,ex=1.0,hair='strand'),
 'edu':  dict(head=1.12,eye=1.16,hand=1.03,lapf=2,ex=1.1,hair='shell',vol=.13),
 'styl': dict(head=1.36,eye=1.34,hand=1.14,lapf=5,ex=1.2,hair='shell',vol=.24),
 'toon': dict(head=1.48,eye=1.45,hand=1.2,lapf=7,ex=1.3,hair='shell',vol=.28),
 'mini': dict(head=1.3,eye=1,hand=1.1,egg=1,ex=1),
 'none': dict(head=1.12,eye=1,hand=1.03,egg=1,ex=0),
}
EXP={'neutral':{},
 'happy':{'mouth-corner-puller':.68,'mouth-part-later':.28,'eye-left-slit':.12,'eye-right-slit':.12,'eyebrows-left-up':.25,'eyebrows-right-up':.25},
 'wow':{'mouth-open':.65,'eye-left-opened-up':.9,'eye-right-opened-up':.9,'eyebrows-left-up':1,'eyebrows-right-up':1},
 'think':{'eyebrows-left-up':.9,'eyebrows-right-down':.8,'mouth-retraction':.4,'eye-right-slit':.35,'mouth-compression':.4}}
relax=[[10,12,14],[14,22,14],[18,26,16],[22,28,18],[24,30,18]]
flat=[[0,4,4],[4,8,5],[3,6,4],[4,8,5],[7,10,6]]
pinch=[[-39.3, 15.0, 24.3],[20.5, 45.3, 13.7],[56,56,34],[70,76,46],[74,78,48]]
pointc=[[34,40,40],[2,4,2],[78,88,50],[80,90,52],[80,88,50]]
ends={'upperarm01.L':'upperarm02.L','upperarm01.R':'upperarm02.R','lowerarm01.L':'lowerarm02.L','lowerarm01.R':'lowerarm02.R','upperleg01.L':'upperleg02.L','upperleg01.R':'upperleg02.R','lowerleg01.L':'lowerleg02.L','lowerleg01.R':'lowerleg02.R'}
SP={'L':[-3,0,3,6],'R':[-3,0,3,6]}
legs={'upperleg01.L':(.045,-1,.02),'lowerleg01.L':(.0,-1,-.04),'upperleg01.R':(-.045,-1,.02),'lowerleg01.R':(.0,-1,-.04)}
POSE={
 'stand':dict(dirs={**legs,'upperarm01.L':(.20,-1,-.04),'lowerarm01.L':(.10,-1,.22),'upperarm01.R':(-.20,-1,-.04),'lowerarm01.R':(-.10,-1,.22)},ends=ends,curl={'L':relax,'R':relax}),
 'key':dict(dirs={**legs,'upperarm01.L':(.22,-1,-.06),'lowerarm01.L':(.10,-1,.25),'upperarm01.R':(-.42,-1,.12),'lowerarm01.R':(-.16,.72,.72)},ends=ends,thumb=0.059,curl={'L':relax,'R':pinch},twist={'lowerarm02.R':-35},loc={'head':((0,1,0),-10)}),
 'explain':dict(dirs={**legs,'upperarm01.L':(.42,-1,.10),'lowerarm01.L':(.62,.12,1),'upperarm01.R':(-.30,-1,.10),'lowerarm01.R':(-.12,.45,1)},ends=ends,curl={'L':flat,'R':relax},twist={'lowerarm02.L':-55},spread=SP,loc={'head':((0,1,0),12),'spine03':((0,1,0),6)}),
 'walk':dict(dirs={'upperleg01.L':(.03,-1,.50),'lowerleg01.L':(.0,-1,.12),'upperleg01.R':(-.03,-1,-.26),'lowerleg01.R':(0,-1,-.85),'upperarm01.L':(.16,-1,-.50),'lowerarm01.L':(.05,-1,.12),'upperarm01.R':(-.16,-1,.36),'lowerarm01.R':(.08,-.62,.9)},ends=ends,curl={'L':relax,'R':relax},loc={'spine02':((0,1,0),-9),'foot.R':((1,0,0),24),'foot.L':((1,0,0),-12)}),
}
ANG={}
def bsm(V,F,it=14):
    E=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]); _,i,c=np.unique(np.sort(E,1),axis=0,return_inverse=True,return_counts=True); b=E[c[i.ravel()]==1]; V=V.copy(); n=np.zeros(len(V))
    for a in (0,1): np.add.at(n,b[:,a],1)
    m=n==2
    for _ in range(it):
        t=np.zeros_like(V); np.add.at(t,b[:,0],V[b[:,1]]); np.add.at(t,b[:,1],V[b[:,0]]); V[m]=.5*V[m]+.25*t[m]
    return V
def flatfront(V,F):
    N=normals(V,F); fa=np.linalg.norm(np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]),axis=1); A=np.zeros(len(V))
    for i in range(4): np.add.at(A,F[:,i],fa/4)
    fr=(N[:,2]>.05)&(V[:,2]>0)&(np.abs(V[:,0])<1.9); a=np.abs(V[:,0]); m=(1-ss(1.2,1.6,a))*ss(1.8,2.6,V[:,1])*(1-ss(5.2,5.8,V[:,1]))*fr
    q=np.nonzero(m>0)[0]; o=np.nonzero(fr)[0]; d=((V[q][:,None,:2]-V[o][None,:,:2])**2*[1/.42**2,1/.75**2]).sum(-1); w=np.exp(-.5*d)*A[o]; z=(w*V[o,2]).sum(1)/w.sum(1); V=V.copy(); V[q,2]+=m[q]*(z+.04-V[q,2]); return V
def noise(p,f,s=0):
    q=p*f+s; return (np.sin(q[:,0]*1.7+np.sin(q[:,1]*2.3))+np.sin(q[:,1]*1.9+np.sin(q[:,2]*2.1))+np.sin(q[:,2]*2.2+np.sin(q[:,0]*1.3)))/3
def hairmask(V,N):
    x,y,z=np.abs(V[:,0]),V[:,1],V[:,2]
    line=np.interp(z,[-.9,-.3,.10,.32,.62,.85,1.10,1.4],[6.95,7.15,7.62,7.72,7.98,8.26,8.42,8.42])
    line=line+.05*np.exp(-((x-.42)/.15)**2)
    ear=(x>.70)&(z>-.12)&(z<.62)&(y<8.02)&(y>7.2)&(x>.80-.0*y)
    m=ss(-.03,.16,y-line); m[ear]=0; return m
class Fig:
    def __init__(s,style,pose,expr):
        c=s.c=STY[style]; s.style=style
        V=BASE.copy()
        headw=Wm[:,[i for i,n in enumerate(names) if i>=idx['head'] and i< idx['head']+0+sum(1 for _ in names) and s.under(n,'head')]].sum(1)
        s.headw=headw
        if c.get('lapf'):
            f=ss(.4,.9,headw); eyek=np.minimum(np.linalg.norm(V-H0['eye.L'],axis=1),np.linalg.norm(V-H0['eye.R'],axis=1)); lipk=np.linalg.norm((V-[0,6.97,1.5])*[.7,1.3,1],axis=1)
            V=lap(V,Fb,c['lapf'],f*ss(.18,.42,eyek)*(.25+.75*ss(.12,.35,lipk)))
        for k,a in EXP[expr].items(): V=V+EX[k]*a*c['ex']*(.8 if k.startswith('eye-') and c['eye']>1.3 else 1)
        if c['eye']>1.3 and expr!='wow':
            for q in ('left','right'): V=V+EX[f'eye-{q}-opened-up']*.55
        s.eyec={}
        for sd in 'LR':
            e=H0['eye.'+sd]; r=np.linalg.norm(V-e,axis=1); k=1+(c['eye']-1)*(1-ss(.20*c['eye'],.66,r))*(headw>.5)*ss(-.03,.30,np.abs(V[:,0]))
            sc=np.stack([k,k,1+(k-1)*.55],1)
            V=e+(V-e)*sc
        if c.get('head',1)>1.3:   # stylised: smaller nose/jaw read, slightly rounder skull
            y=V[:,1]; j=ss(7.4,6.6,y)*headw if False else (1-ss(6.6,7.5,y))*headw
            V[:,0]*=1-.10*j
        s.V=V; H,T=joints(BASE)
        scale={'head':c['head'],'wrist.L':c['hand'],'wrist.R':c['hand']}
        s.pose=POSE[pose]; s.expr=expr
        _,s.P,s.G=skin(BASE,s.pose,scale); s.H=H
        s.parts=[]
        s.build()
    def under(s,n,a):
        while n:
            if n==a: return True
            n=S['bones'][n]['parent']
        return False
    def ap(s,V,Wt):
        o=np.zeros_like(V)
        for n in names:
            w=Wt[:,idx[n]]; m=w>1e-6
            if m.any(): R,k=s.G[n]; o[m]+=w[m,None]*(s.P[n]+k*(V[m]-s.H[n])@R.T)
        return o
    def rigid(s,V,b): 
        R,k=s.G[b]; return s.P[b]+k*(V-s.H[b])@R.T
    def add(s,kind,V,F,col,N=None,tri=False):
        F=np.array(F); N=normals(V,F) if N is None else N
        I=F if tri else np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
        u,inv=np.unique(I,return_inverse=True); C=np.broadcast_to(np.asarray(col,float),(len(V),3))
        s.parts.append((kind,V[u].astype('f4'),N[u].astype('f4'),C[u].astype('f4'),inv.reshape(-1).astype('u4')))
    def cloth(s,kind,region,off,it,col,sub=1,rim=.07,shape=None,wr=0):
        fm=region[Fb].all(1); F=Fb[fm]; u,inv=np.unique(F,return_inverse=True); F=inv.reshape(-1,4); V=lap(BASE,Fb,3)[u]; W_=Wm[u]
        V=lap(V,F,it)
        if kind=='shirt': V=flatfront(V,F)
        V=bsm(V,F); N=normals(V,F); o=off(V) if callable(off) else off; V=V+N*(o[:,None] if callable(off) else o); V=lap(V,F,6); V=bsm(V,F)
        if shape: V=shape(V)
        for _ in range(sub):
            A,F2=subdiv(np.concatenate([V,W_],1),F); V,W_,F=A[:,:3],A[:,3:],F2
        N=normals(V,F)
        if wr: V=V+N*(wr*wrinkle(V))[:,None]
        # rim
        E=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]); k=np.sort(E,1); _,i,c=np.unique(k,axis=0,return_inverse=True,return_counts=True); b=E[c[i.ravel()]==1]
        bu,bi=np.unique(b,return_inverse=True); bi=bi.reshape(-1,2); n=len(V)
        V=np.concatenate([V,V[bu]-N[bu]*rim]); W_=np.concatenate([W_,W_[bu]]); F=np.concatenate([F,np.stack([b[:,1],b[:,0],n+bi[:,0],n+bi[:,1]],1)])
        P=s.ap(V,W_); s.add(kind,P,F,col); return
    def build(s):
        c=s.c; V=s.V; st=s.style
        x,y,z=BASE[:,0],BASE[:,1],BASE[:,2]; ax=np.abs(x)
        sh=H0['upperarm01.L']; el=H0['lowerarm01.L']; d=el-H0['shoulder01.L']; B=BASE*[1,1,1]; Bx=np.stack([ax,y,z],1); t=((Bx-H0['shoulder01.L'])@d)/(d@d)
        armw=sum(Wm[:,idx[n]] for n in names if any(s.under(n,'upperarm01.'+q) for q in 'LR'))
        isarm=armw>.5
        shirt=(np.isin(np.arange(len(BASE)),bodyv))&(((~isarm)&(y>.25)&(y<6.36-.30*ss(.1,.9,z)))|(isarm&(t<.66)))&(s.headw<.1)
        trou=(np.isin(np.arange(len(BASE)),bodyv))&(~isarm)&(y<1.6)&(y>-7.72)
        foot=y<-7.2
        inner=(lap((shirt|trou|foot).astype(float)[:,None],Fb,2)[:,0]>.985)
        # ---- skin
        fk=~inner[Fb].all(1)
        if c.get('egg'): fk&=~((y[Fb]>5.45).any(1)&(np.abs(x[Fb])<1.25).all(1))
        F=Fb[fk]; u,inv=np.unique(F,return_inverse=True); F=inv.reshape(-1,4)
        Vs=V[u].copy(); Bs=BASE[u]; W_=Wm[u]
        if c.get('egg'):
            k_=ss(6.35,6.8,Bs[:,1])*(s.headw[u]>.02)*.42; Vs[:,0]*=1-k_; Vs[:,2]=.30+(Vs[:,2]-.30)*(1-k_)
        smoothk={'real':0,'edu':1,'styl':3,'toon':4,'mini':5,'none':5}[st]
        if smoothk: Vs=lap(Vs,F,smoothk,(s.headw[u]<.3)*1.)
        A,F2=subdiv(np.concatenate([Vs,W_,Bs],1),F); A,F2=subdiv(A,F2) if st in('real','edu','styl','toon') else (A,F2)
        nw=len(names); Vs,W_,Bs=A[:,:3],A[:,3:3+nw],A[:,3+nw:]
        P=s.ap(Vs,W_); hm=hairmask(Bs,None)*(Bs[:,1]>6.6)
        s.add('skin',P,F2,s.skincol(Bs,W_,hm))
        # ---- clothes
        teal,navy=(.03,.30,.33),(.045,.065,.13)
        if st=='none': teal=navy=None
        sm={'real':16,'edu':20,'styl':26,'toon':28,'mini':20,'none':20}[st]
        col=teal or (.80,.76,.70)
        s.cloth('shirt',shirt,lambda q:.13+.05*ss(2.6,.3,q[:,1]) if False else .13+.07*(1-ss(.3,2.6,q[:,1])),sm,col,2 if st in('real','edu') else 1,wr={'real':.045,'edu':.02}.get(st,0))
        s.cloth('trousers',trou,lambda q:.10+.12*(1-ss(-7.6,-3.4,q[:,1])),sm,navy or (.80,.76,.70),2 if st in('real','edu') else 1,wr={'real':.05,'edu':.02}.get(st,0))
        for sd in 'LR': s.shoe(sd)
        # ---- head
        if c.get('egg'): s.egg()
        else: s.eyes(); s.brows(); s.teeth(); s.lashes(); s.strands() if c['hair']=='strand' else s.shell()
    def skincol(s,B,W_,hm):
        st=s.style
        if st=='none': return (.80,.76,.70)
        base=np.array({'real':(.60,.335,.215),'edu':(.66,.375,.245),'styl':(.74,.42,.275),'toon':(.80,.47,.31),'mini':(.76,.45,.30)}[st]); C=np.tile(base,(len(B),1))
        k={'real':1,'edu':.6,'styl':.5,'toon':.0,'mini':0}[st]
        red=np.array([1.10,.80,.78]); x,y,z=np.abs(B[:,0]),B[:,1],B[:,2]
        ch=np.exp(-(((x-.42)/.22)**2+((y-7.28)/.2)**2))*(z>.9); ns=np.exp(-((x/.16)**2+((y-7.33)/.14)**2))*(z>1.45); er=((x>.8)&(y>7.1)&(y<8.1)&(z<.7)&(z>-.2))*1.
        m=np.clip(ch*.6+ns*.6+er*.6,0,1)*k; C*=1+(red-1)*m[:,None]
        # knuckles + fingertips
        if k:
            kn=np.zeros(len(B))
            for sd in 'LR':
                for f in range(1,6):
                    for j in (1,2): kn+=np.exp(-(np.linalg.norm(B-H0[f'finger{f}-{j+1 if j<3 else 3}.{sd}'],axis=1)/.09)**2)
                    kn+=np.exp(-(np.linalg.norm(B-T0[f'finger{f}-3.{sd}'],axis=1)/.12)**2)
            C*=1+(red-1)*(np.clip(kn,0,1)*.55*k)[:,None]
        if st=='real':
            C*=(1+.05*noise(B,3.1)+.035*noise(B,9.,2.)+.03*noise(B,27.,5.))[:,None]
            beard=ss(6.95,6.7,y) if False else (1-ss(6.78,7.12,y))*(s_head(B))*(z>.35); C*=1-(np.array([.16,.10,.06])*beard[:,None])
        lx,ly=B[:,0]/.265,(B[:,1]-6.965)/(.092-.03*(np.abs(B[:,0])/.265)**2); lp=(1-ss(.65,1.05,lx**2+ly**2))*(z>1.25)
        lc={'real':(.45,.17,.135),'edu':(.55,.22,.17),'styl':(.64,.25,.20),'toon':(.68,.28,.22),'mini':base}[st]; C=C*(1-lp[:,None])+np.array(lc)*lp[:,None]
        hc=np.array(HAIRC[st]); a=np.clip(hm,0,1)[:,None]*(.85 if st=='real' else 1); C=C*(1-a)+hc*a
        # nails
        nl=np.zeros(len(B))
        for sd in 'LR':
            a_=norm(H0['finger3-1.'+sd]-H0['wrist.'+sd]); b_=norm(H0['finger5-1.'+sd]-H0['finger2-1.'+sd]); pn=norm(np.cross(a_,b_))*(1 if sd=='L' else -1)
            for f in range(2,6):
                h,t_=H0[f'finger{f}-3.{sd}'],T0[f'finger{f}-3.{sd}']; q=B-(h+(t_-h)*.62); dd=norm(t_-h); al=q@dd; nn=q@pn; la=np.linalg.norm(q-al[:,None]*dd-nn[:,None]*pn,axis=1)
                nl=np.maximum(nl,(np.abs(al)<.085)*(la<.05)*(np.abs(nn)>.02)*(np.sign(nn)==s_dors)*(np.linalg.norm(q,axis=1)<.16))
        if st!='mini': C=C*(1-.45*nl[:,None])+np.array([.85,.62,.55])*.45*nl[:,None]
        return C
    def shoe(s,sd):
        f=BASE[(BASE[:,1]<-7.45)&(BASE[:,0]*(1 if sd=='L' else -1)>.3)]; f=f[f[:,1]>-8.3]; cx=lambda q:q
        zs=np.linspace(f[:,2].min(),f[:,2].max(),12); R=[]
        for a in zs:
            q=f[np.abs(f[:,2]-a)<.18]; R.append((a,(q[:,0].min()+q[:,0].max())/2,np.ptp(q[:,0])/2+.09,q[:,1].max()+.1))
        R=np.array(R); 
        for _ in range(2): R[1:-1,1:]=(R[:-2,1:]+2*R[1:-1,1:]+R[2:,1:])/4
        bot=-8.33; top=np.minimum(R[:,3],-7.42); hw=np.maximum(R[:,2],R[:,2].max()*np.interp(zs,[zs[0],zs[-1]],[.72,.86]))
        n=40; rings=[]
        def ring(a,cx,w,h,y0,p=2.6):
            th=np.linspace(0,2*np.pi,n,endpoint=False); X=np.sign(np.cos(th))*np.abs(np.cos(th))**(2/p)*w; Y=np.sign(np.sin(th))*np.abs(np.sin(th))**(2/p)
            return np.stack([cx+X,y0+(Y+1)/2*h,np.full(n,a)],1)
        g=lambda k,a:np.interp(a,zs,k)
        def loft(y0,topf,ww,col,kind,p):
            rings=[];za,zb=zs[0]-.12,zs[-1]+.14; c0=(za+zb)/2; L=(zb-za)/2
            for u in np.sin(np.linspace(-np.pi/2,np.pi/2,34)):
                e=max(1e-3,(1-abs(u)**3.2)**(1/2.6)); a=c0+u*L; w=g(hw,a)*ww*e; h=(topf(a)-y0)*(.35+.65*e if kind!='sole' else 1)
                rings.append(ring(a,g(R[:,1],a),w,h,y0,p))
            V=np.concatenate(rings); m=len(rings); F=[[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(m-1) for j in range(n)]
            V=s.rigid(V,'foot.'+sd); s.add(kind,V,F,col)
        k=1 if s.style!='none' else 0
        loft(bot+.10,lambda a:g(top,a),1.03,(.70,.68,.64) if k else (.80,.76,.70),'shoe',2.3); loft(bot,lambda a:bot+.24,1.10,(.86,.84,.80) if k else (.80,.76,.70),'sole',3)
    def eyes(s):
        for sd in 'LR':
            e=H0['eye.'+sd]; k=s.c['eye']; r=.1535*k; e=e+[0,0,.0-.045*(k-1)]
            n,m=72,96; ph=np.linspace(0,np.pi,n)**1.0; ph=np.pi*(np.linspace(0,1,n)**1.6); th=np.linspace(0,2*np.pi,m,endpoint=False); A,B_=np.meshgrid(ph,th,indexing='ij')
            U=np.stack([np.sin(A)*np.cos(B_),np.sin(A)*np.sin(B_),np.cos(A)],-1).reshape(-1,3); a=A.ravel(); ia={'real':.47,'edu':.52,'styl':.62,'toon':.64}[s.style]; pa=ia*(.40 if s.style=='real' else .48)
            iris=np.array({'real':(.12,.055,.022),'edu':(.15,.07,.03),'styl':(.20,.095,.035),'toon':(.10,.05,.03)}[s.style]); C=np.tile([.80,.77,.74] if s.style!='toon' else [.95,.95,.95],(len(a),1)).astype(float)
            fib=1+.35*np.sin(B_.ravel()*23)*np.sin(B_.ravel()*9+1)*(s.style in('real','edu')); q=(1-ss(ia-.03,ia+.02,a))[:,None]; rg=.35+1.3*ss(ia,pa,a) if False else .45+1.1*(1-ss(pa,ia,a)); C=C*(1-q)+(iris[None]*(fib*rg)[:,None])*q
            p=(1-ss(pa-.02,pa+.02,a))[:,None]; C=C*(1-p)+.004*p
            V=e+r*U*(1+.035*(1-ss(0,ia*1.15,a)))[:,None]; F=[[i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m] for i in range(n-1) for j in range(m)]
            gz=rot((0,1,0),0); s.add('eye',s.rigid(V,'head'),F,C)
    def brows(s):
        for q in (1,-1):
            d=np.linalg.norm(EX['eyebrows-left-up' ],axis=1); 
            xs=np.linspace(.13,.60,14); pts=[]
            side=(s.headw>.5)&(BASE[:,2]>.6)&np.isin(np.arange(len(BASE)),bodyv)
            for a in xs:
                y=7.97+.035*np.sin((a-.13)/.47*np.pi*.8)-.05*((a-.13)/.47)**2; p=np.array([q*a,y]); D_=np.linalg.norm((BASE[:,:2]-p),axis=1)+(~side)*9; i=np.argsort(D_)[:6]; w=1/(D_[i]+.01); w/=w.sum()
                off=(s.V[i]-BASE[i]); e=np.array([q*a,y,0]); e[2]=(BASE[i,2]*w).sum(); pts.append(e+(off*w[:,None]).sum(0))
            pts=np.array(pts); 
            for _ in range(2): pts[1:-1]=(pts[:-2]+2*pts[1:-1]+pts[2:])/4
            th={'real':.040,'edu':.036,'styl':.05,'toon':.055}[s.style]; hc=HAIRC[s.style]
            if s.style=='real':
                v=[];f=[]
                for _ in range(900):
                    t=rng.random()*13; i=int(min(t,12)); w=t-i; c=pts[i]*(1-w)+pts[i+1]*w; tan=norm(pts[i+1]-pts[i]); pr=np.interp(t/13,[0,.12,.6,1],[.65,1,.8,.15]); h=(rng.random()*2-1)*th*pr
                    p=c+np.array([0,h,.012]); dr=norm(tan*(.75+.5*t/13)+np.array([0,.75*(1-t/9)-h*4,.12])); l=.075*(.7+.6*rng.random()); wd=.0045; sdv=norm(np.cross(dr,[0,0,1.])); k=len(v); v+= [p-sdv*wd,p+sdv*wd,p+dr*l]; f.append([k,k+1,k+2])
                V=s.rigid(np.array(v),'head'); s.add('hair',V,f,hc,np.tile(s.G['head'][0]@[0,0,1.],(len(V),1)),True)
            else:
                m=14; v=[]
                for i,c in enumerate(pts):
                    tan=norm(pts[min(i+1,13)]-pts[max(i-1,0)]); up=np.array([0,1.,0]); up=norm(up-tan*(up@tan)); fw=np.cross(tan,up)*q; r=th*np.interp(i/13,[0,.05,.25,.7,1],[.1,.75,1,.75,.1])
                    for j in range(m): a=j/m*2*np.pi; v.append(c+[0,0,.02]+up*np.sin(a)*r+fw*np.cos(a)*r*.6)
                F=[[i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j] for i in range(13) for j in range(m)]; F=[f if q>0 else f[::-1] for f in F]; s.add('hair',s.rigid(np.array(v),'head'),F,hc)
    def teeth(s):
        for g,k in (('helper-upper-teeth','t'),('helper-tongue','g')):
            F=np.array(F0[g]); u,i=np.unique(F,return_inverse=True); s.add('teeth',s.ap(s.V[u],Wm[u]),i.reshape(-1,4),(.78,.74,.66) if k=='t' else (.45,.14,.13))
    def lashes(s):
        F=np.concatenate([np.array(F0[f'helper-{a}-eyelashes-{b}']) for a in 'lr' for b in (2,)]); u,i=np.unique(F,return_inverse=True); s.add('lash',s.ap(s.V[u],Wm[u]),i.reshape(-1,4),(.012,.008,.006))
    def shell(s):
        m=hairmask(BASE,None)*(s.headw>.4); reg=m>0; fm=(m[Fb]>0).any(1)&(s.headw[Fb]>.3).all(1); F=Fb[fm]; u,inv=np.unique(F,return_inverse=True); F=inv.reshape(-1,4); V=s.V[u]; B=BASE[u]; mm=m[u]
        A,F=subdiv(np.concatenate([V,B,mm[:,None]],1),F); A,F=subdiv(A,F); A,F=subdiv(A,F); V,B,mm=A[:,:3],A[:,3:6],A[:,6]
        N=normals(lap(V,F,6),F); top=ss(7.9,8.7,B[:,1]); fr=ss(.3,1.1,B[:,2])
        vol=s.c['vol']; h=vol*(.30+1.0*top+.55*fr*top)
        # combed clumps running front-to-side
        ph=np.arctan2(B[:,0]+.35,B[:,2]*.7+1.1+0*B[:,1]); cl=np.abs(np.sin(ph*9+1.3*noise(B,1.6)+B[:,1]*.8)); h*=.80+.34*cl**.6
        if s.style=='edu': h*=1+.10*np.abs(np.sin(ph*38+B[:,1]*2))
        k=ss(.12,.60,mm); V=V+N*(h*k-.03*(1-ss(.02,.25,mm)))[:,None]; V=lap(V,F,2)
        s.add('hair',s.rigid(V,'head'),F,HAIRC[s.style])
    def strands(s):
        m=hairmask(BASE,None)*(s.headw>.4); fm=(m[Fb]>0.02).any(1)&(s.headw[Fb]>.3).all(1); F=Fb[fm]; V=BASE; N=normals(V,Fb)
        ar=np.linalg.norm(np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]),axis=1); n=70000; fi=rng.choice(len(F),n,p=ar/ar.sum()); a,b=rng.random(n),rng.random(n)
        w=np.stack([(1-a)*(1-b),a*(1-b),a*b,(1-a)*b],1); p=(V[F[fi]]*w[...,None]).sum(1); nn=norm((N[F[fi]]*w[...,None]).sum(1)); mk=(m[F[fi]]*w).sum(1); ok=rng.random(n)<ss(.0,.55,mk)+.0; p,nn,mk=p[ok],nn[ok],mk[ok]; n=len(p)
        top=ss(7.95,8.6,p[:,1]); L=(.08+.34*top)*(.8+.4*rng.random(n)); part=-.38
        side=np.sign(p[:,0]-part-.05*noise(p,2)); comb=np.stack([side*(.75*top)+0*top,-.55+.75*top*0-.45*(1-top),np.where(p[:,2]>.5,.55,-.5)*top-.35*(1-top)],1)
        clump=np.stack([noise(p,5.5),noise(p,5.5,3.),noise(p,5.5,7.)],1)*.42; comb=norm(comb+clump)
        c=np.array([0,7.86,.42]); K=6; pts=[p]; hgt=(.01+.12*top)*(.35+.65*rng.random(n))
        d=norm(nn*(.35+1.0*top)[:,None]+comb*.6); q=p; r0=np.linalg.norm(p-c,axis=1)
        for i in range(K):
            q=q+d*(L/K)[:,None]; o=q-c; ro=np.linalg.norm(o,axis=1); un=o/ro[:,None]; t=comb-un*(comb*un).sum(1)[:,None]; d=norm(t+un*(.40*top*(1-i/2.5)-.05)[:,None]+.05*rng.normal(size=(n,3)))
            tgt=r0+hgt; # hold near scalp height
            q=c+un*(ro+(np.clip(ro,r0*.985,tgt+.03)-ro)*.9)[:,None]; pts.append(q)
        P=np.stack(pts,1); wd=.0062; Vv=[];Nn=[];Ff=[]; tan=norm(np.diff(P,axis=1,append=P[:,-1:]*2-P[:,-2:-1])); out=norm(P-c); sd=norm(np.cross(tan,out)); wk=np.linspace(1,.25,K+1)[None,:,None]*wd
        X=np.stack([P-sd*wk,P+sd*wk],2).reshape(n,-1,3); Ns=np.repeat(norm(out-tan*(out*tan).sum(-1,keepdims=True)*.8)[:,:,None],2,2).reshape(n,-1,3)
        o=np.arange(n)[:,None,None]*(2*(K+1)); f=np.array([[2*i,2*i+1,2*i+3,2*i+2] for i in range(K)])[None]+o; col=np.repeat((np.array(HAIRC['real'])*(.6+.9*rng.random((n,1)))),2*(K+1),0)
        R=s.G['head'][0]; s.add('strand',s.rigid(X.reshape(-1,3),'head'),f.reshape(-1,4),col,(Ns.reshape(-1,3))@R.T)
    def egg(s):
        st=s.style; c=np.array([0,7.72,.46]); r=np.array([.80,1.10,.92]); n,m=60,80
        def ell(n,m): 
            A,B_=np.meshgrid(np.linspace(0,np.pi,n),np.linspace(0,2*np.pi,m,endpoint=False),indexing='ij'); U=np.stack([np.sin(A)*np.sin(B_),np.cos(A),np.sin(A)*np.cos(B_)],-1).reshape(-1,3); F=np.array([[i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m] for i in range(n-1) for j in range(m)]); return U,F
        U,F=ell(n,m)
        def shape(U,k=0.): 
            V=U.copy(); V[:,0]*=1-.17*(1-ss(-1,.15,V[:,1])); V[:,2]=V[:,2]*(1-.10*(1-ss(-1,.0,V[:,1]))*(V[:,2]<0)); return c+V*(r+k)
        sk=(.80,.76,.70) if st=='none' else (.76,.45,.30); V=shape(U); s.add('skin',s.rigid(V,'head'),F,sk)
        def blob(p,rr,kind,col,Rm=np.eye(3)):
            u,f=ell(24,32); s.add(kind,s.rigid(p+(u*rr)@Rm.T,'head'),f,col)
        m=48; yy=np.linspace(5.72,7.45,24); a_=np.linspace(0,2*np.pi,m,endpoint=False); nv=[]
        for t in yy: rr=.47+.20*(1-ss(5.72,6.25,np.array(t))); nv.append(np.stack([np.sin(a_)*rr,np.full(m,t),.20+.03*(t-6)+np.cos(a_)*rr],1))
        s.add('skin',s.rigid(np.concatenate(nv),'neck02'),[[i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j] for i in range(23) for j in range(m)],sk)
        for q in (1,-1): blob(np.array([q*.80,7.62,.36]),np.array([.085,.21,.14]),'skin',sk)
        if st=='none': return
        def surf(x,y): 
            Y=(y-c[1])/r[1]; k=(1-.17*(1-ss(-1,.15,np.array([Y]))[0])); X=x/(r[0]*k); return np.array([x,y,c[2]+r[2]*np.sqrt(max(0,1-X*X-Y*Y))])
        blob(surf(0,7.42)+[0,0,.02],np.array([.10,.09,.10]),'skin',(.74,.42,.28))
        ex=s.expr; eh={'neutral':1,'happy':.95,'wow':1.25,'think':.8}[ex]
        for q in (1,-1): blob(surf(q*.29,7.66),np.array([.072,.105*eh,.035]),'dot',(.012,.010,.012))
        def tube(P,rad,col,kind):
            P=np.array(P); m=12; v=[]; N_=len(P)
            for i,p in enumerate(P):
                t=norm(P[min(i+1,N_-1)]-P[max(i-1,0)]); o=norm(p-c); a=norm(np.cross(t,o)); rr=rad*(min(1,.2+np.sin(np.pi*i/(N_-1))*2.2))
                for j in range(m): h=j/m*2*np.pi; v.append(p+a*np.cos(h)*rr+o*np.sin(h)*rr*.7)
            s.add(kind,s.rigid(np.array(v),'head'),[[i*m+j,(i+1)*m+j,(i+1)*m+(j+1)%m,i*m+(j+1)%m] for i in range(N_-1) for j in range(m)],col)
        T_=np.linspace(-1,1,17)
        if ex=='wow': blob(surf(0,7.08),np.array([.12,.15,.035]),'dot',(.22,.04,.04))
        elif ex=='happy':
            v=[surf(0,7.17)+[0,0,.012]]; 
            tp=[surf(.27*t,7.17+.03*t*t) for t in T_]; bt=[surf(.27*t,7.17+.03*t*t-.20*(1-t*t)**.7) for t in T_]; v=np.array(tp+bt)+norm(np.array(tp+bt)-c)*.014
            s.add('dot',s.rigid(v,'head'),[[i,17+i,18+i,i+1] for i in range(16)],(.22,.04,.04))
        else: tube([surf(.17*t+(.05 if ex=='think' else 0),7.09+(.035*t*t if ex=='neutral' else .035*t)) for t in T_],.022,(.25,.07,.05),'dot')
        for q in (1,-1):
            dy={'neutral':(0,0),'happy':(.04,0),'wow':(.13,0),'think':((.13,.02) if q>0 else (-.05,.05))}[ex]
            tube([surf(q*(.29+.15*t),7.90+dy[0]-.03*t*t-q*0*t-(dy[1]*-t if q<0 else 0)) for t in T_],.034,HAIRC['mini'],'hair')
        # hair cap: egg offset with a clean hairline
        U,F=ell(140,180); V=shape(U); x,y,z=V[:,0],V[:,1],V[:,2]; line=np.interp(z,[-.5,.1,.35,.6,.95,1.4],[6.95,7.45,7.86,8.06,8.24,8.30])+.10*np.sin(x*2.2+.9)*(z>.5); k=ss(0,.10,y-line); t=ss(7.8,8.7,y)
        ph=np.arctan2(x+.35,z*.7+1.1); V=V+norm(V-c)*((.07+.17*t+.08*t*ss(.2,1.2,z))*(.94+.10*np.abs(np.sin(ph*7+y)))*k-.03*(1-k))[:,None]; s.add('hair',s.rigid(V,'head'),F,HAIRC['mini'])
    def save(s,name):
        j=[];b=b''
        for kind,V,N,C,I in s.parts:
            j.append(dict(kind=kind,n=len(V),i=len(I),o=len(b))); b+=V.tobytes()+N.tobytes()+C.tobytes()+I.tobytes()
        mk={}
        for n in ['head','wrist.R','wrist.L','finger2-3.R','finger1-3.R','finger2-1.R','finger3-1.R','foot.L','foot.R','root','finger3-1.L']: mk[n]=[s.P[n].tolist(),s.G[n][0].tolist()]
        mk['tipI']=s.tip('finger2-3.R'); mk['tipT']=s.tip('finger1-3.R'); mk['eye']=s.rigid(np.array([[0,7.72,1.3]]),'head')[0].tolist(); mk['ymin']=float(min(p[1][:,1].min() for p in s.parts)); mk['ymax']=float(max(p[1][:,1].max() for p in s.parts))
        open(OUT+name+'.bin','wb').write(b); json.dump(dict(parts=j,mk=mk),open(OUT+name+'.json','w'))
    def tip(s,b): R,k=s.G[b]; return (s.P[b]+k*R@(T0[b]-H0[b])).tolist()
s_dors=1
def s_head(B): return (B[:,1]>6.4)*1.
def wrinkle(V):
    a=np.abs(V[:,0]); d=np.stack([a*.8+V[:,1]*.75,V[:,1]*.55-a*.5,V[:,2]*.8],1)
    return noise(d,1.15)*.75+noise(d*[1.3,.8,1],2.3,4.)*.25
HAIRC={'real':(.020,.012,.008),'edu':(.045,.025,.015),'styl':(.075,.036,.018),'toon':(.09,.045,.025),'mini':(.05,.028,.018)}
if __name__=='__main__':
    want=sys.argv[1:] or None
    for st in STY:
        for p,e in [('stand','neutral'),('key','happy'),('explain','neutral'),('walk','neutral'),('stand','happy'),('stand','wow'),('stand','think')]:
            n=f'{st}_{p}_{e}'
            if want and not any(w in n for w in want): continue
            Fig(st,p,e).save(n); print(n,flush=True)
