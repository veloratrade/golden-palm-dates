import numpy as np
from PIL import Image, ImageFilter
d=dict(np.load('single.npz')); P,UV,F,cap=d['P'],d['UV'].copy(),d['F'],d['cap']
S=1024
# cap planar UVs
cc=P[cap].mean(0); 
end=np.sign(cc[1]); print('cap end y sign',end, cc)
q=P[cap]-cc
w_,V_=np.linalg.eigh(q.T@q); e1=V_[:,2]; e2=V_[:,1]
pu=q@e1; pv=q@e2; R=np.sqrt(pu**2+pv**2).max()
C0=np.array([0.13,0.22]); RAD=0.075
UV[cap]=C0+np.stack([pu,pv],1)/R*RAD
d['UV']=UV
# base luminance
src=np.asarray(Image.open('tex0.png').convert('RGB').resize((S,S),Image.LANCZOS)).astype(np.float32)/255
lum=src[...,0]*0.3+src[...,1]*0.59+src[...,2]*0.11
lo,hi=np.percentile(lum,[3,97]); lum=np.clip((lum-lo)/(hi-lo),0,1)
# value noise 3D
rng=np.random.default_rng(7); perm=rng.permutation(256); perm=np.concatenate([perm,perm])
def vnoise(p):
    pi=np.floor(p).astype(int); f=p-pi; f=f*f*(3-2*f)
    def h(dx,dy,dz): return perm[(perm[(perm[(pi[:,0]+dx)&255]+pi[:,1]+dy)&255]+pi[:,2]+dz)&255]/255.0
    x0=h(0,0,0)*(1-f[:,0])+h(1,0,0)*f[:,0]; x1=h(0,1,0)*(1-f[:,0])+h(1,1,0)*f[:,0]
    x2=h(0,0,1)*(1-f[:,0])+h(1,0,1)*f[:,0]; x3=h(0,1,1)*(1-f[:,0])+h(1,1,1)*f[:,0]
    y0=x0*(1-f[:,1])+x1*f[:,1]; y1=x2*(1-f[:,1])+x3*f[:,1]
    return (y0*(1-f[:,2])+y1*f[:,2])*2-1
def height(p):
    # lengthwise wrinkles: stretch along y (long axis)
    s=np.stack([p[:,0]*11,p[:,1]*1.7,p[:,2]*11],1)
    r1=1-np.abs(vnoise(s)); r2=1-np.abs(vnoise(s*2.1+5.3))
    big=vnoise(np.stack([p[:,0]*3.5,p[:,1]*1.6,p[:,2]*3.5],1)+11)
    fine=vnoise(np.stack([p[:,0]*40,p[:,1]*12,p[:,2]*40],1)+3)
    h=0.55*(1-r1**6) + 0.3*(1-r2**8)+0.25*big+0.06*fine
    return h
H=np.full((S,S),np.nan,np.float32); Lm=np.full((S,S),np.nan,np.float32)
for t in F:
    uv=UV[t]*S-0.5; p3=P[t]
    mn=np.floor(uv.min(0)).astype(int); mx=np.ceil(uv.max(0)).astype(int)
    mn=np.clip(mn,0,S-1); mx=np.clip(mx,0,S-1)
    xs,ys=np.meshgrid(np.arange(mn[0],mx[0]+1),np.arange(mn[1],mx[1]+1)); pts=np.stack([xs.ravel(),ys.ravel()],1).astype(np.float64)
    a,b,c=uv; v0=b-a; v1=c-a; den=v0[0]*v1[1]-v1[0]*v0[1]
    if abs(den)<1e-12: continue
    w=pts-a; l1=(w[:,0]*v1[1]-v1[0]*w[:,1])/den; l2=(v0[0]*w[:,1]-w[:,0]*v0[1])/den; l0=1-l1-l2
    m=(l0>=-0.02)&(l1>=-0.02)&(l2>=-0.02)
    if not m.any(): continue
    pp=l0[m,None]*p3[0]+l1[m,None]*p3[1]+l2[m,None]*p3[2]
    ix=pts[m].astype(int)
    H[ix[:,1],ix[:,0]]=height(pp)
    if cap[t].all():
        # cap: mottled, darker calyx scar toward centre
        qq=pp-cc; rr=np.hypot(qq@e1,qq@e2)/R
        Lm[ix[:,1],ix[:,0]]=np.clip(0.55+0.25*vnoise(pp*14)+0.35*np.clip(rr*1.6,0,1)-0.25,0,1)
    else:
        Lm[ix[:,1],ix[:,0]]=lum[ix[:,1],ix[:,0]]
# dilate to fill gutters
def dilate(A,it=8):
    A=A.copy()
    for _ in range(it):
        m=np.isnan(A); 
        if not m.any(): break
        acc=np.zeros_like(A); cnt=np.zeros_like(A)
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):
            B=np.roll(np.roll(A,dy,0),dx,1); ok=~np.isnan(B); acc[ok]+=B[ok]; cnt[ok]+=1
        fill=m&(cnt>0); A[fill]=acc[fill]/cnt[fill]
    return A
H=dilate(H); Lm=dilate(Lm)
hv=H[~np.isnan(H)]; lo,hi=np.percentile(hv,[1,99]); H=np.clip((H-lo)/(hi-lo),0,1)
H=np.nan_to_num(H,nan=0.5); Lm=np.nan_to_num(Lm,nan=0.7)
# crevices darker in colour detail
Lm=0.6+0.4*Lm
Lm=Lm*(0.8+0.2*H)
Image.fromarray((Lm*255).astype(np.uint8)).save('detail.png')
Image.fromarray((H*255).astype(np.uint8)).save('height.png')
np.savez('single.npz',**d)
print('ok')
