from rd import load
import numpy as np, sys
from collections import defaultdict
P,N,UV,I=load()
ang=np.degrees(np.arctan2(P[:,2],P[:,0])); r=np.hypot(P[:,0],P[:,2])
R0=float(sys.argv[1]) if len(sys.argv)>1 else 0.12
W=float(sys.argv[2]) if len(sys.argv)>2 else 45
key=np.round(P/1e-5).astype(np.int64)
_,wid=np.unique(key,axis=0,return_inverse=True); wid=wid.ravel()
rep=np.zeros(wid.max()+1,int); rep[wid]=np.arange(len(P))
ok=(np.abs(ang)<W)&(r>R0)
F=I[ok[I].all(1)]
WF=wid[F]
# largest component
par=list(range(len(P)))
def f(a):
    while par[a]!=a: par[a]=par[par[a]]; a=par[a]
    return a
par=list(range(wid.max()+1))
for t in WF:
    for a,b in ((t[0],t[1]),(t[1],t[2])):
        ra,rb=f(a),f(b)
        if ra!=rb: par[ra]=rb
roots=np.array([f(t[0]) for t in WF]); u,c=np.unique(roots,return_counts=True)
F=F[roots==u[c.argmax()]]; WF=WF[roots==u[c.argmax()]]
print('faces',len(F))
# boundary edges
ec=defaultdict(int); dirE={}
for t in WF:
    for a,b in ((t[0],t[1]),(t[1],t[2]),(t[2],t[0])):
        k=(min(a,b),max(a,b)); ec[k]+=1; dirE[(a,b)]=1
bnd=[(a,b) for (a,b) in dirE if ec[(min(a,b),max(a,b))]==1]
nxt={}
for a,b in bnd: nxt[b]=a  # reversed for cap orientation
loops=[];seen=set()
for s in list(nxt):
    if s in seen: continue
    L=[s];seen.add(s);c=nxt[s]
    while c!=s and c not in seen: L.append(c);seen.add(c);c=nxt.get(c,s)
    loops.append(L)
print('loops',[len(l) for l in loops])
P=P.astype(np.float64); Pl=list(P); Nl=list(N); UVl=list(UV); F=[list(t) for t in F]
capv=set()
for L in loops:
    if len(L)<3: continue
    L=[int(rep[x]) for x in L]; pts=P[L]; c=pts.mean(0)
    nrm=np.cross(pts-c,np.roll(pts,-1,0)-c).sum(0); nrm/=np.linalg.norm(nrm)
    rad=np.linalg.norm(pts-c,axis=1).mean()
    uvc=UV[L[0]]
    n=len(L); prev=[]
    for vid in L:
        Pl.append(P[vid].copy()); Nl.append(nrm); UVl.append(uvc); prev.append(len(Pl)-1); capv.add(len(Pl)-1)
    RS=[0.8,0.6,0.4,0.2]
    for s_ in RS:
        h=np.sqrt(max(0,1-s_*s_))*0.55
        ring=[]
        for i,vid in enumerate(L):
            p=c+(P[vid]-c)*s_+nrm*rad*h
            Pl.append(p); Nl.append(nrm); UVl.append(uvc); ring.append(len(Pl)-1); capv.add(len(Pl)-1)
        for i in range(n):
            a_,b_=prev[i],prev[(i+1)%n]; a2,b2=ring[i],ring[(i+1)%n]
            F.append([a_,b_,b2]); F.append([a_,b2,a2])
        prev=ring
    ci=len(Pl); Pl.append(c+nrm*rad*0.55); Nl.append(nrm); UVl.append(uvc); capv.add(ci)
    for i in range(n): F.append([prev[i],prev[(i+1)%n],ci])
    CUT=(c,nrm,rad)
# smoothing on welded ids around the cut
P2=np.array(Pl); F2=np.array(F)
k2=np.round(P2/1e-5).astype(np.int64); _,w2=np.unique(k2,axis=0,return_inverse=True); w2=w2.ravel()
nw=w2.max()+1
c,nrm,rad=CUT
dist=np.abs((P2-c)@nrm)
band=np.zeros(nw,bool); band[w2[(dist<rad*0.9)]]=True
for v in capv: band[w2[v]]=True
nb=[set() for _ in range(nw)]
for t in w2[F2]:
    for x,y in ((t[0],t[1]),(t[1],t[2]),(t[2],t[0])): nb[x].add(y); nb[y].add(x)
pos=np.zeros((nw,3)); pos[w2]=P2
wt=np.zeros(nw); wt[w2[np.arange(len(P2))]]=1
d0=np.zeros(nw); d0[w2]=dist
fall=np.clip(1-d0/(rad*0.9),0,1)
for v in capv: fall[w2[v]]=1
idx=np.where(band)[0]
for it in range(25):
    new=pos.copy()
    for v in idx:
        if nb[v]: new[v]=pos[v]+(pos[list(nb[v])].mean(0)-pos[v])*0.6*fall[v]
    pos=new
Pl=list(pos[w2])
P=np.array(Pl); F=np.array(F)
# compact
used=np.unique(F); remap=-np.ones(len(P),int); remap[used]=np.arange(len(used))
cm=np.zeros(len(Pl),bool); cm[list(capv)]=True
P=P[used]; UVn=np.array(UVl)[used]; F=remap[F]; cm=cm[used]
# orientation check: signed volume
vol=np.einsum('ij,ij->i',P[F[:,0]],np.cross(P[F[:,1]],P[F[:,2]])).sum()/6
print('vol',vol)
if vol<0: F=F[:,::-1]
# recompute normals
fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
kk=np.round(P/1e-5).astype(np.int64); _,ww=np.unique(kk,axis=0,return_inverse=True); ww=ww.ravel()
Nw=np.zeros((ww.max()+1,3))
for k in range(3): np.add.at(Nw,ww[F[:,k]],fn)
Nn=Nw[ww]; Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)
# PCA align long axis to Y (up)
c=P.mean(0); X=P-c; w,V=np.linalg.eigh(X.T@X); V=V[:,::-1]
if np.linalg.det(V)<0: V[:,2]*=-1
Q=X@V; Nq=Nn@V  # axis0=long
Q=Q[:,[1,0,2]]; Nq=Nq[:,[1,0,2]]  # long -> Y
if np.linalg.det(np.eye(3)[[1,0,2]])<0: Q[:,2]*=-1; Nq[:,2]*=-1
L=Q[:,1].max()-Q[:,1].min(); Q/=L; Q[:,1]-= (Q[:,1].max()+Q[:,1].min())/2
print('extent',Q.max(0)-Q.min(0))
np.savez('single.npz',P=Q.astype(np.float32),N=Nq.astype(np.float32),UV=UVn.astype(np.float32),F=F.astype(np.uint32),cap=cm)
