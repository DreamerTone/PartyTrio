# The mountain strips joined into long loops, and the ground made endless. Joins follow the line where both sides look most alike.
import os, numpy as np; from PIL import Image
LOOK=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../docs/look/stack-shack/place/')
BANDS=dict(far=(30,100),near=(160,322))
def join(a,b,n):      # last n columns of a over the first n of b, cut along the cheapest path
    A,B=a[:,-n:].astype(float),b[:,:n].astype(float); al=(A[...,3]>0),(B[...,3]>0); e=np.abs(A[...,:3]-B[...,:3]).sum(2)*(al[0]&al[1])+260*(al[0]^al[1]); H=e.shape[0]; c=e.copy()
    for y in range(1,H): p=np.pad(c[y-1],1,constant_values=1e9); c[y]+=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
    x=int(c[-1].argmin()); cut=np.zeros(H,int)
    for y in range(H-1,-1,-1):
        cut[y]=x
        if y: r=range(max(0,x-1),min(n,x+2)); x=min(r,key=lambda k:c[y-1][k])
    m=a[:,-n:].copy()
    for y in range(H): m[y,cut[y]:]=b[y,cut[y]:n]
    return np.concatenate([a[:,:-n],m,b[:,n:]],1)
def loop(a,n):       # the end grows into the beginning
    j=join(a[:,-2*n:],a[:,:2*n],n); return np.concatenate([a[:,n:-2*n],j[:,:-n]],1)
def strips(layer):
    out={}; P=[np.asarray(layer('place','ranges',k=64,dark=0)[0])]
    if os.path.exists(LOOK+'painted-ranges-2.png'): P.append(np.asarray(layer('place','ranges-2',k=64,dark=0)[0]))
    for n,(y0,y1) in BANDS.items():
        B=[p[y0:y1] for p in P]; a=B[0]
        for b in B[1:]: a=join(a,b,14)
        a=loop(a,14); ys=np.where(a[...,3].any(1))[0]; a=a[ys.min():ys.max()+1]; out[n]=(Image.fromarray(a),a.shape[0])
    return out
