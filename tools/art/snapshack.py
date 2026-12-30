# The painted shack on one real pixel grid, with a clean edge and its own palette. World spot of its top left corner: 92, 6.
import numpy as np; from PIL import Image; from scipy import ndimage as nd
from truepix import oklab; from sheet import inv, INK, CR
def scene(path,Z=3,t=105):
    a=np.asarray(Image.open(path).convert('RGB')).astype(np.int32); H,W=a.shape[0]//Z,a.shape[1]//Z; a=a[:H*Z,:W*Z]; mag=(np.minimum(a[...,0],a[...,2])-a[...,1])>t
    b=a.reshape(H,Z,W,Z,3).transpose(0,2,1,3,4).reshape(H,W,Z*Z,3); m=mag.reshape(H,Z,W,Z).transpose(0,2,1,3).reshape(H,W,Z*Z); al=m.mean(2)<.5
    lab=oklab(b.reshape(-1,3)).reshape(H,W,Z*Z,3); d=((lab[:,:,:,None]-lab[:,:,None])**2).sum(4); w=np.full(Z*Z,1.); w[Z*Z//2]=1.6; s=(np.exp(-d/.0032)*(~m)[:,:,None,:]*w).sum(3); s[m]=-1; k=s.argmax(2)
    rgb=np.take_along_axis(b,k[:,:,None,None].repeat(3,3),2)[:,:,0].astype(float); return rgb,al
def finish(rgb,al,k=88,seed=3,dark=74,speck=6):
    l,n=nd.label(al,np.ones((3,3))); c=np.bincount(l.ravel()); al=al&(c[l]>speck); l,n=nd.label(~al); c=np.bincount(l.ravel()); hole=(~al)&(c[l]<=2); al=al|hole
    out=~al; nb=sum(np.roll(out,s,(0,1)) for s in CR); edge=al&(nb>0); r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]; lum=rgb.mean(2); tint=(r-g>10)&(b-g>10)&(lum<170); rgb[edge&((lum<dark)|tint)]=INK
    bad=al&(np.minimum(r,b)-g>60); rgb[bad]=INK
    P=rgb[al]; L=oklab(P[None])[0]*np.array([1,1.35,1.35]); rng=np.random.default_rng(seed); s=L[rng.choice(len(L),min(26000,len(L)),replace=False)]; C=s[rng.choice(len(s),1)]
    for _ in range(k-1):
        d=((s[:,None]-C[None])**2).sum(2).min(1)
        if d.sum()<1e-9: break
        C=np.vstack([C,s[rng.choice(len(s),p=d/d.sum())]])
    for _ in range(30): q=((s[:,None]-C[None])**2).sum(2).argmin(1); C=np.array([s[q==j].mean(0) if (q==j).any() else C[j] for j in range(len(C))])
    pal=np.vstack([INK[None],inv(C/np.array([1,1.35,1.35]))]).round().clip(0,255); pl=oklab(pal[None])[0]*np.array([1,1.35,1.35]); q=np.concatenate([((L[i:i+20000,None]-pl[None])**2).sum(2).argmin(1) for i in range(0,len(L),20000)]); o=np.zeros((*al.shape,4),np.uint8); o[al,:3]=pal[q]; o[al,3]=255; return Image.fromarray(o)
