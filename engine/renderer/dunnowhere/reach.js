// Hands that touch things and feet that stay planted. All targets are in world space.
import * as THREE from 'three';
const V=(a)=>a.isVector3?a.clone():new THREE.Vector3(...a);
const basis=(f,h)=>{const x=V(f).normalize(),z=V(h).addScaledVector(x,-V(h).dot(x)).normalize();return new THREE.Matrix4().makeBasis(x,new THREE.Vector3().crossVectors(z,x),z);};
const wq=b=>{b.updateWorldMatrix(true,false);return b.getWorldQuaternion(new THREE.Quaternion());};
export function limb(u,up,lo,end,target,pole){const R=u.rig,P=R.b[up].parent;P.updateWorldMatrix(true,false);const s=R.b[up].position,r=n=>V(R.rest[n]),a=r(up).distanceTo(r(lo)),b=r(lo).distanceTo(r(end)),v=P.worldToLocal(V(target)).sub(s),L=v.length(),d=Math.min(a+b-.002,Math.max(Math.abs(a-b)+.02,L));if(Math.abs(L-d)>.004)(globalThis.OUT_OF_REACH??=[]).push([up,+((L-d)*1000).toFixed(1)]);v.normalize();
 const p=V(pole).applyQuaternion(wq(P).invert());p.addScaledVector(v,-p.dot(v)).normalize();const k=(a*a+d*d-b*b)/(2*d),h=Math.sqrt(Math.max(0,a*a-k*k)),e=v.clone().multiplyScalar(k).addScaledVector(p,h),w=v.clone().multiplyScalar(d).sub(e);R.aim(up,lo,end,e.toArray(),w.toArray());}
// OUT_OF_REACH lists every arm or leg that could not get to where it was sent, in mm (+ too far, - too close): empty it before a pose, read it after
// put the fingertips at `pinch`, fingers pointing along f, thumb towards h
export function hand(u,s,pinch,f,h,pole,len=.13){const R=u.rig,F=V(f).normalize();limb(u,'arm'+s,'fore'+s,'hand'+s,V(pinch).addScaledVector(F,-len),pole);const d=V(R.rest['hand'+s]).sub(V(R.rest['fore'+s])),q=new THREE.Quaternion().setFromRotationMatrix(basis(F,h).multiply(basis(d,[0,0,1]).transpose()));R.b['hand'+s].quaternion.copy(wq(R.b['fore'+s]).invert().multiply(q));}
// sole at world point p, facing yaw, heel lifted by pitch while the toes stay down
export function foot(u,s,p,yaw,pitch=0,pole){const R=u.rig,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ')),fw=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)),toe=V(p).addScaledVector(fw,.10),an=new THREE.Vector3(0,.07,-.10).applyQuaternion(q).add(toe);limb(u,'leg'+s,'shin'+s,'foot'+s,an,pole||fw);R.b['foot'+s].quaternion.copy(wq(R.b['shin'+s]).invert().multiply(q));}
