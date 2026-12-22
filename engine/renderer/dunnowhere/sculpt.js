// Digital clay: blend simple shapes into one smooth surface and auto-skin it to bones.
import * as THREE from 'three';
const {min,max,sqrt,abs,exp,sign,hypot}=Math;
const V=(a)=>new THREE.Vector3(...a);
// shapes: cap{a,b,r,r2} ell{c,r,rot} box{c,h,rd,rot}; options: k blend, bone, sub (carve)
export const cap=(a,b,r,r2=r,o={})=>({t:0,a,b,r,r2,...o});
export const ell=(c,r,o={})=>({t:1,c,r:Array.isArray(r)?r:[r,r,r],...o});
export const box=(c,h,rd=.02,o={})=>({t:2,c,h,rd,...o});
function prep(p){if(p.rot){const m=new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)));p.m=m.elements;}
 if(p.t===0){const[a,b]=[p.a,p.b];p.ba=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];p.l2=p.ba[0]**2+p.ba[1]**2+p.ba[2]**2;p.rr=p.r-p.r2;p.a2=p.l2-p.rr*p.rr;p.il2=1/p.l2;
  p.lo=[0,1,2].map(i=>min(a[i]-p.r,b[i]-p.r2));p.hi=[0,1,2].map(i=>max(a[i]+p.r,b[i]+p.r2));}
 else{const R=p.t===1?p.r:p.h.map(v=>v+p.rd),q=p.rot?hypot(...R):0;p.lo=[0,1,2].map(i=>p.c[i]-(q||R[i]));p.hi=[0,1,2].map(i=>p.c[i]+(q||R[i]));}return p;}
function dist(p,x,y,z){
 if(p.t===0){const ax=x-p.a[0],ay=y-p.a[1],az=z-p.a[2],Y=ax*p.ba[0]+ay*p.ba[1]+az*p.ba[2],Z=Y-p.l2;const ux=ax*p.l2-p.ba[0]*Y,uy=ay*p.l2-p.ba[1]*Y,uz=az*p.l2-p.ba[2]*Y,x2=ux*ux+uy*uy+uz*uz,y2=Y*Y*p.l2,z2=Z*Z*p.l2,k=sign(p.rr)*p.rr*p.rr*x2;
  if(sign(Z)*p.a2*z2>k)return sqrt(x2+z2)*p.il2-p.r2;if(sign(Y)*p.a2*y2<k)return sqrt(x2+y2)*p.il2-p.r;return(sqrt(x2*p.a2*p.il2)+Y*p.rr)*p.il2-p.r;}
 let X=x-p.c[0],Y=y-p.c[1],Z=z-p.c[2];if(p.m){const m=p.m,a=X,b=Y,c=Z;X=m[0]*a+m[1]*b+m[2]*c;Y=m[3]*a+m[4]*b+m[5]*c;Z=m[6]*a+m[7]*b+m[8]*c;}
 if(p.t===1){const[a,b,c]=p.r,k0=hypot(X/a,Y/b,Z/c),k1=hypot(X/a/a,Y/b/b,Z/c/c);return k1<1e-9?-min(a,b,c):k0*(k0-1)/k1;}
 const qx=abs(X)-p.h[0],qy=abs(Y)-p.h[1],qz=abs(Z)-p.h[2];return hypot(max(qx,0),max(qy,0),max(qz,0))+min(max(qx,qy,qz),0)-p.rd;}
export function sculpt(prims,{h=.018,k=.05,disp=null,bones=null,soft=.035}={}){
 prims.forEach(prep);const f=(x,y,z)=>{let d=1e3;for(const p of prims){const e=dist(p,x,y,z),K=p.k??k;if(p.sub){const u=max(K-abs(d+e),0)/K;d=max(d,-e)+u*u*K*.25;}else if(K<=0)d=min(d,e);else{const u=max(K-abs(d-e),0)/K;d=min(d,e)-u*u*K*.25;}}return disp?d+disp(x,y,z):d;};
 const pos=prims.filter(p=>!p.sub),lo=[0,1,2].map(i=>min(...pos.map(p=>p.lo[i]))-3*h-.02),n=[0,1,2].map(i=>Math.ceil((max(...pos.map(p=>p.hi[i]))+3*h+.02-lo[i])/h)+1),[nx,ny,nz]=n,G=new Float32Array(nx*ny*nz);
 for(let k=0,i=0;k<nz;k++)for(let j=0;j<ny;j++)for(let a=0;a<nx;a++,i++)G[i]=f(lo[0]+a*h,lo[1]+j*h,lo[2]+k*h);
 const id=new Int32Array(G.length).fill(-1),P=[],I=[],o=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let a=0;a<nx-1;a++){const b=a+nx*(j+ny*k);let m=0;for(let q=0;q<8;q++)if(G[b+o[q]]<0)m|=1<<q;if(m===0||m===255)continue;let x=0,y=0,z=0,c=0;for(const[u,v]of E){const g=G[b+o[u]],w=G[b+o[v]];if(g<0===w<0)continue;const t=g/(g-w);x+=(u&1)+t*((v&1)-(u&1));y+=(u>>1&1)+t*((v>>1&1)-(u>>1&1));z+=(u>>2)+t*((v>>2)-(u>>2));c++;}
  id[b]=P.length/3;P.push(lo[0]+(a+x/c)*h,lo[1]+(j+y/c)*h,lo[2]+(k+z/c)*h);}
 const quad=(a,b,c,d,s)=>s?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c);
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let a=1;a<nx-1;a++){const b=a+nx*(j+ny*k),g=G[b]<0;
  if(g!==G[b+1]<0)quad(id[b-nx-nx*ny],id[b-nx*ny],id[b],id[b-nx],g);if(g!==G[b+nx]<0)quad(id[b-1-nx*ny],id[b-1],id[b],id[b-nx*ny],g);if(g!==G[b+nx*ny]<0)quad(id[b-1-nx],id[b-nx],id[b],id[b-1],g);}
 const N=new Float32Array(P.length),e=h*.6;for(let i=0;i<P.length;i+=3){let[x,y,z]=[P[i],P[i+1],P[i+2]];let gx=f(x+e,y,z)-f(x-e,y,z),gy=f(x,y+e,z)-f(x,y-e,z),gz=f(x,y,z+e)-f(x,y,z-e),l=hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;const d=f(x,y,z);P[i]-=gx*d;P[i+1]-=gy*d;P[i+2]-=gz*d;N[i]=gx;N[i+1]=gy;N[i+2]=gz;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setIndex(I);
 if(bones){const c=P.length/3,si=new Uint16Array(c*4),sw=new Float32Array(c*4);for(let i=0;i<c;i++){const w={};let m=1e9;const ds=prims.map(p=>{const d=dist(p,P[i*3],P[i*3+1],P[i*3+2]);if(!p.sub)m=min(m,d);return d;});prims.forEach((p,q)=>{if(!p.sub){const b=bones[p.bone];if(b===undefined)throw Error('bone '+p.bone);w[b]=max(w[b]||0,exp(-(ds[q]-m)/soft));}});const s=Object.entries(w).sort((a,b)=>b[1]-a[1]).slice(0,4),t=s.reduce((a,b)=>a+b[1],0);s.forEach(([b,v],q)=>{si[i*4+q]=+b;sw[i*4+q]=v/t;});}
  g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));}
 return g;}
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float clayH(vec3 p){float a=vn(p*9.)*1.1+vn(p*23.)*.35;float m=smoothstep(.55,.75,vn(p*5.+7.));float r=length(p*vec3(1.,1.3,1.)-vec3(vn(p*3.)));return a+m*.012*sin(r*260.);}`;
// clay material: soft thumb dents and faint fingerprints. rest=clip by rest-pose height (Brian)
export function clay(color,{rough=.72,bump=1,clip=null,below=false,soup=false,...o}={}){
 const m=new THREE.MeshPhysicalMaterial({color,roughness:rough,specularIntensity:.45,...(soup?{clearcoat:1,clearcoatRoughness:.06,roughness:.3}:{}),...o});
 m.onBeforeCompile=s=>{if(clip)s.uniforms.uL=clip;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 rp;').replace('#include <begin_vertex>','#include <begin_vertex>\nrp=position;'+(soup?'transformed+=normal*(.007+.006*sin(position.y*38.+position.x*21.)*sin(position.z*33.));':''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 rp;'+(clip?'uniform float uL;':'')+NOISE)
  .replace('#include <clipping_planes_fragment>',clip?`{float L=uL+${below?'.006':'0.'}+.014*sin(rp.x*19.+rp.z*13.)+.007*sin(rp.x*37.-rp.z*29.);if(${below?'rp.y>L':'rp.y<L'})discard;}`:'')
  .replace('#include <normal_fragment_maps>',`{float e=.004;float n0=clayH(rp);vec3 g=vec3(clayH(rp+vec3(e,0,0)),clayH(rp+vec3(0,e,0)),clayH(rp+vec3(0,0,e)))-n0;normal=normalize(normal-${(soup?.12:.42*bump).toFixed(3)}*(viewMatrix*vec4(g,0.)).xyz);}`);
  if(soup)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.72,1.15,vn(rp*14.));');};
 m.customProgramCacheKey=()=>[bump,!!clip,below,soup].join();return m;}
// cotton-wool fuzz: stacked shells
export function fuzz(geo,color,{shells=22,len=.05,freq=95}={}){const G=new THREE.Group();for(let i=0;i<shells;i++){const t=i/(shells-1),m=new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.72+.28*t),roughness:1});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 rp;varying vec3 rn;').replace('#include <begin_vertex>',`#include <begin_vertex>\nrp=position;rn=normal;transformed+=normal*${(t*len).toFixed(4)};`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 rp;varying vec3 rn;'+NOISE).replace('#include <clipping_planes_fragment>',`{vec3 w=rp+rn*${(t*len*1.6).toFixed(4)};vec3 q=w*${freq.toFixed(1)}+3.*vec3(vn(w*19.),vn(w*19.+9.),vn(w*19.+4.));float n=vn(q)*.5+vn(q*2.3)*.3+vn(q*4.9)*.2+.2*(vn(rp*8.)-.5);if(${t.toFixed(3)}>.05&&n<${(.22+.46*t).toFixed(3)})discard;}`);};
 m.customProgramCacheKey=()=>'fz'+i;const q=new THREE.Mesh(geo,m);q.castShadow=i%6===0;q.receiveShadow=true;G.add(q);}return G;}
