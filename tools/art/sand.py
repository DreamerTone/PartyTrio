# The painted desert floor taken apart: plain sand (one long strip per row) and every red patch and pebble as a piece of its own.
import os
import numpy as np; from PIL import Image; from scipy import ndimage as nd
import snapshack as K
LOOK=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../docs/look/stack-shack/place/')
def floor():
    rgb,al=K.scene(LOOK+'painted-floor.png',Z=3); return np.asarray(K.finish(rgb,np.ones(al.shape,bool),56,dark=0)).astype(int)
def apart(a):
    H,W=a.shape[:2]; c=a[...,:3].astype(float); med=np.zeros((H,3))
    for y in range(H): lum=c[y].sum(1); med[y]=np.median(c[y][lum>=np.percentile(lum,45)],0)
    med=nd.gaussian_filter1d(med,3,axis=0); d=med[:,None]-c; red=(d[...,1]>26)|(d.sum(2)>90)          # clearly darker or redder than the sand of this row
    l,n=nd.label(nd.binary_dilation(red,np.ones((2,4)))); S=nd.find_objects(l); marks=[]
    for i,b in enumerate(S):
        m=(l[b]==i+1)&red[b]
        if m.sum()<5: continue
        p=a[b].copy(); p[~m]=0; marks.append((b[1].start,b[0].start,Image.fromarray(p.astype(np.uint8)),int(m.sum())))
    rng=np.random.default_rng(5); s=a.copy()
    for y in range(H):
        ok=np.where(~red[y])[0]; bad=np.where(red[y])[0]
        if len(bad): s[y,bad]=s[y,rng.choice(ok,len(bad))]
    return s,marks,med
