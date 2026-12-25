// Physics check: does any solid thing pass through another solid thing? Works on whatever pose the page is showing.
// collide(scene,{people:[[name,group]],props:[[name,object]],set:[objects],skip:(a,b)=>bool}) -> [{a,b,mm,n,at}]
import * as THREE from 'three';import {MeshBVH} from 'three-mesh-bvh';
const v=new THREE.Vector3(),DIR=[[1,.13,.21],[-.31,.17,1],[.11,1,-.23],[-1,.2,.1],[.2,-1,.15]].map(d=>new THREE.Vector3(...d).normalize());
const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
const world=m=>{const p=m.geometry.attributes.position,n=p.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){v.fromBufferAttribute(p,i);if(m.isSkinnedMesh)m.applyBoneTransform(i,v);v.applyMatrix4(m.matrixWorld);a[i*3]=v.x;a[i*3+1]=v.y;a[i*3+2]=v.z;}return a;};
const box=a=>{const b=new THREE.Box3();for(let i=0;i<a.length;i+=3)b.expandByPoint(v.set(a[i],a[i+1],a[i+2]));return b;};
class Part{constructor(name,who,P,I){Object.assign(this,{name,who,P,I});this.box=box(P);}
 get tree(){if(!this._t){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.P,3));if(this.I)g.setIndex(Array.from(this.I));this._t=new MeshBVH(g);}return this._t;}
 // depth of a point under the surface, 0 when outside
 depth(p){if(!this.box.containsPoint(p))return 0;let k=0;for(const d of DIR){const h=this.tree.raycastFirst(new THREE.Ray(p,d),THREE.DoubleSide);if(h&&h.face.normal.dot(d)>0)k++;}if(k<4)return 0;return this.tree.closestPointToPoint(p,{}).distance;}}
// one body skin is split by the bone that moves each point: hands, forearms, upper arms, head, trunk, legs, feet
const KIND=n=>/^(hand|grip)/.test(n)?'hand'+n.slice(-1):/^fore/.test(n)?'forearm'+n.slice(-1):/^arm/.test(n)?'arm'+n.slice(-1):/^(head|jaw)/.test(n)?'head':/^foot/.test(n)?'foot':/^(leg|shin)/.test(n)?'leg':'trunk';
function person(name,g){const out={},put=(k,P,I)=>{(out[k]??=[]).push([P,I]);};
 g.traverse(m=>{if(!m.isMesh||!shown(m)||!m.geometry.attributes.position)return;if(!m.isSkinnedMesh){return;}
  const P=world(m),I=m.geometry.index.array,B=m.skeleton.bones,si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,K=[];for(let i=0;i<si.count;i++){let b=0,w=-1;for(let j=0;j<4;j++){const x=sw.getComponent(i,j);if(x>w){w=x;b=si.getComponent(i,j);}}K.push(KIND(B[b].name));}
  const S={};for(let i=0;i<I.length;i+=3){const k=K[I[i]];(S[k]??=[]).push(I[i],I[i+1],I[i+2]);}
  for(const k in S)put(k,P,S[k]);const top=Object.entries(S).sort((a,b)=>b[1].length-a[1].length)[0][0];(out._full??=[]).push([P,I,/arm|trunk/.test(top)?'shirt':/^hand/.test(top)?'hands':top]);});
 const L=[];for(const k in out)if(k!=='_full'){let n=0;for(const[,I]of out[k])n+=I.length;const Q=new Float32Array(n*3);let j=0;for(const[P,I]of out[k])for(const i of I){Q[j++]=P[i*3];Q[j++]=P[i*3+1];Q[j++]=P[i*3+2];}L.push(new Part(k,name,Q,null));}
 L.full=out._full.map(([P,I,k])=>new Part(k,name,P,I));return L;}
const mesh=(name,o)=>{const L=[];o.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&shown(m)&&!m.userData.fx&&!m.material.isShaderMaterial&&!m.material.isMeshBasicMaterial&&m.geometry.type!=='PlaneGeometry')L.push(new Part(name,name,world(m),m.geometry.index?.array));});return L;};
export function collide({people=[],props=[],set=[],ok=()=>0,wrap=()=>true,step=1}){const A=[],R={};
 const Pp=people.filter(([,g])=>g.visible).map(([n,g])=>[n,person(n,g)]),Pr=props.filter(([,o])=>shown(o)).map(([n,o])=>[n,mesh(n,o)]),St=set.filter(([,o])=>shown(o)).map(([n,o])=>[n,mesh(n,o)]);
 const test=(a,an,b,bn)=>{if(!a.box.intersectsBox(b.box))return;const lim=ok(an,bn);if(lim===Infinity)return;const seen=new Set();for(let i=0;i<a.P.length;i+=3*step){v.set(a.P[i],a.P[i+1],a.P[i+2]);if(!b.box.containsPoint(v))continue;const key=(v.x*500|0)+','+(v.y*500|0)+','+(v.z*500|0);if(seen.has(key))continue;seen.add(key);const p=v.clone(),d=b.depth(p)*1000;if(d>lim){const k=an+' in '+bn,r=R[k]??={a:an,b:bn,mm:0,n:0};r.n++;if(d>r.mm){r.mm=d;r.at=p.toArray().map(x=>+x.toFixed(3));}}}};
 for(const[n,L]of Pp){for(const a of L){
   for(const[m,Q]of Pr)for(const b of Q)test(a,n+'.'+a.name,b,m);
   for(const[m,Q]of St)for(const b of Q)test(a,n+'.'+a.name,b,m);
   for(const[m,M]of Pp)if(m!==n)for(const b of M.full)test(a,n+'.'+a.name,b,m+'.'+b.name);
   if(/hand|forearm/.test(a.name))for(const b of L)if(b.name.slice(-1)!==a.name.slice(-1)||!/hand|arm/.test(b.name))test(a,n+'.'+a.name,b,n+'.'+b.name);}
  for(const[m,Q]of Pr)for(const b of Q)for(const c of L.full)test(b,m,c,n+'.'+c.name);
  let lo=1e9;for(const a of L)lo=Math.min(lo,a.box.min.y);if(lo<-.012)R[n+' under floor']={a:n,b:'floor',mm:-lo*1000,n:1};}
 for(const[m,Q]of Pr)for(const b of Q){for(const[s,T]of St)for(const c of T)test(b,m,c,s);for(const[m2,Q2]of Pr)if(m2!==m)for(const c of Q2)test(b,m,c,m2);}
 // a hand that comes out of the other side of something thin: two opposite faces of the thing are inside the hand at the same spot
 for(const[n,L]of Pp)for(const h of L)if(/^hand/.test(h.name))for(const[m,Q]of Pr)for(const b of Q){if(!wrap(n+'.'+h.name,m)||!h.box.intersectsBox(b.box))continue;const I=b.I,N=I?I.length:b.P.length/3,ix=i=>(I?I[i]:i)*3,In=[],A3=new THREE.Vector3(),B3=new THREE.Vector3(),C3=new THREE.Vector3(),T3=new THREE.Box3();
  for(let f=0;f<N;f+=3){A3.fromArray(b.P,ix(f));B3.fromArray(b.P,ix(f+1));C3.fromArray(b.P,ix(f+2));T3.makeEmpty().expandByPoint(A3).expandByPoint(B3).expandByPoint(C3);if(!T3.intersectsBox(h.box))continue;const e1=B3.clone().sub(A3),e2=C3.clone().sub(A3),nn=e1.clone().cross(e2);if(nn.lengthSq()<1e-14)continue;nn.normalize();const k=Math.min(60,Math.max(1,Math.ceil(Math.max(e1.length(),e2.length(),B3.distanceTo(C3))/.005)));
   for(let i=0;i<=k;i++)for(let j=0;j<=k-i;j++){const p=A3.clone().addScaledVector(e1,(i+.33)/(k+1)).addScaledVector(e2,(j+.33)/(k+1));if(h.box.containsPoint(p)&&h.depth(p)>.0008)In.push([p,nn]);}}
  let w=0,at=null;for(let i=0;i<In.length;i++)for(let j=i+1;j<In.length;j++)if(In[i][1].dot(In[j][1])<-.75){const d=In[i][0].distanceTo(In[j][0]);if(d<.035&&d>w){w=d;at=In[i][0];}}
  if(at)R[h.name+' pokes through '+m+n]={a:n+'.'+h.name+' POKES THROUGH',b:m,mm:w*1000,n:1,at:at.toArray().map(x=>+x.toFixed(3))};}
 return Object.values(R).map(r=>({...r,mm:+r.mm.toFixed(1)})).sort((a,b)=>b.mm-a.mm);}
