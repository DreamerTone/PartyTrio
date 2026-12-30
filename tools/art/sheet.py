"""Turn any painted sheet back into true pixels.
read(path, cols, rows, cw, ch, ox, oy) finds each piece's own pixel grid and takes one clean colour per pixel.
clean(frames, k) drops crumbs, closes outlines and gives all pieces one small shared palette."""
import numpy as np; from PIL import Image; from scipy import ndimage as nd
from truepix import oklab
INK=np.array([14,12,22])
def cuts(edge,lo,hi,P):
    n=hi-lo; e=edge[lo:hi]; e=np.minimum(e/(np.percentile(e,97)+1e-6),1.3); best=np.full(n+1,-1e9); prev=np.zeros(n+1,int); m=int(round(P))+1; best[:m]=e[:m] if n>m else 0
    S=range(max(2,int(P)-2),int(P)+4)
    for i in range(2,n):
        for s in S:
            j=i-s
            if j>=0 and best[j]>-1e8:
                v=best[j]+e[i]-.34*(s-P)**2*(5/P)**2-.02
                if v>best[i]: best[i]=v; prev[i]=j
    i=n-1-int(np.argmax(best[n-m:n][::-1])); out=[i]
    while prev[i]>0 or i>P: i=prev[i]; out.append(i)
    return np.array(out[::-1])+lo+1
def magenta(a,t=120): return np.minimum(a[...,0],a[...,2])-a[...,1]>t
def read(path,cols,rows,cw,ch,ox,oy,names=None,many=(),grow=3,t=120):
    a=np.asarray(Image.open(path).convert('RGB')).astype(float); H,W=a.shape[:2]; k=W/(cw*cols); lab=oklab(a); mag=magenta(a,t); lb,n=nd.label(nd.binary_dilation(~mag,iterations=grow)); out=[]
    for i in range(cols*rows):
        cx,cy=i%cols,i//cols; box=(slice(int(cy*ch*k),int((cy+1)*ch*k)),slice(int(cx*cw*k),int((cx+1)*cw*k))); ids=lb[box]; ids=ids[ids>0]
        if not len(ids): continue
        cnt=np.bincount(ids); pick=[cnt.argmax()] if i not in many else [j for j in np.where(cnt>30)[0]]
        for part,b in enumerate(pick):
            m=(lb==b)&~mag; ys,xs=np.where(m)
            if len(ys)<20: continue
            pad=int(k*2.4); x0,x1,y0,y1=max(xs.min()-pad,0),min(xs.max()+pad+1,W-1),max(ys.min()-pad,0),min(ys.max()+pad+1,H-1); other=(lb[y0:y1,x0:x1]!=b)
            L=lab[y0:y1,x0:x1]*np.array([1,1.4,1.4]); gx=np.zeros(W); gy=np.zeros(H); dx=np.sqrt((np.diff(L,axis=1)**2).sum(2)); dy=np.sqrt((np.diff(L,axis=0)**2).sum(2)); gx[x0:x1-1]=np.minimum(dx,.35).sum(0); gy[y0:y1-1]=np.minimum(dy,.35).sum(1)
            X,Y=cuts(gx,x0,x1-1,k),cuts(gy,y0,y1-1,k); h,w=len(Y)-1,len(X)-1; rgb=np.zeros((h,w,3)); al=np.zeros((h,w),bool)
            for r in range(h):
                for c in range(w):
                    p=a[Y[r]:Y[r+1],X[c]:X[c+1]]; q=mag[Y[r]:Y[r+1],X[c]:X[c+1]]|(lb[Y[r]:Y[r+1],X[c]:X[c+1]]!=b); ph,pw=q.shape; core=np.zeros((ph,pw)); core[1:-1,1:-1]=1; core+=.25; al[r,c]=(core*(~q)).sum()>core.sum()*.5
                    if al[r,c]: s=p[~q]; wt=core[~q]; d=((s[:,None]-s[None])**2).sum(2); sc=(np.exp(-d/900.)*wt).sum(1); rgb[r,c]=s[np.argsort(sc)[-max(1,len(sc)//3):]].mean(0)
            axp=(cx*cw+ox)*k; ayp=(cy*ch+oy)*k; ip=lambda v,E: np.interp(v,E,np.arange(len(E))) if E[0]<=v<=E[-1] else (len(E)-1+(v-E[-1])/k if v>E[-1] else (v-E[0])/k)
            out.append(dict(rgb=rgb,a=al,ax=ip(axp,X),ay=ip(ayp,Y),i=i,part=part,name=(names[i] if names else str(i))+(f'-{part}' if len(pick)>1 else ''),scale=(np.diff(X).mean(),np.diff(Y).mean())))
    return out
def inv(l):
    L,a,b=l[...,0],l[...,1],l[...,2]; x=(L+.3963377774*a+.2158037573*b)**3; y=(L-.1055613458*a-.0638541728*b)**3; z=(L-.0894841775*a-1.2914855480*b)**3
    r=np.stack([4.0767416621*x-3.3077115913*y+.2309699292*z,-1.2684380046*x+2.6097574011*y-.3413193965*z,-.0041960863*x-.7034186147*y+1.7076147010*z],-1); r=np.clip(r,0,1); return np.where(r<=.0031308,12.92*r,1.055*r**(1/2.4)-.055)*255
CR=[(1,0),(-1,0),(0,1),(0,-1)]
def clean(F,k=30,seed=4,outline=True,keep_all=False,dark=78):
    W=np.array([1,1.35,1.35])
    for f in F:
        a=np.pad(f['a'],3); c=np.pad(f['rgb'],((3,3),(3,3),(0,0))); f['ax']+=3; f['ay']+=3
        if not keep_all: l,n=nd.label(a,np.ones((3,3))); a=l==(np.bincount(l[l>0]).argmax())
        out=~a; nb=sum(np.roll(out,s,(0,1)) for s in CR); edge=a&(nb>0); r,g,b=c[...,0],c[...,1],c[...,2]; lum=c.mean(2); tint=(r-g>14)&(b-g>14)
        if outline: c[edge&((lum<dark)|(tint&(lum<150)))]=INK; c[a&(lum<34)]=INK
        f['a'],f['rgb']=a,c
    P=np.concatenate([f['rgb'][f['a']&(f['rgb'].mean(2)>24)] for f in F]); L=oklab(P[None])[0]*W; rng=np.random.default_rng(seed); C=L[rng.choice(len(L),1)]
    if len(L)>40000: L=L[rng.choice(len(L),40000,replace=False)]
    for _ in range(k-1):
        d=((L[:,None]-C[None])**2).sum(2).min(1)
        if d.sum()<1e-9: break
        C=np.vstack([C,L[rng.choice(len(L),p=d/d.sum())]])
    for _ in range(40): q=((L[:,None]-C[None])**2).sum(2).argmin(1); C=np.array([L[q==j].mean(0) if (q==j).any() else C[j] for j in range(len(C))])
    pal=np.vstack([INK[None],inv(C/W)]).round(); pl=oklab(pal[None])[0]*W
    for f in F: q=oklab(f['rgb'])*W; j=((q[:,:,None]-pl[None,None])**2).sum(3).argmin(2); f['idx']=np.where(f['a'],j,-1)
    return F,pal
def image(f,pal): return Image.fromarray(np.dstack([pal[f['idx'].clip(0)].astype(np.uint8),(f['a']*255).astype(np.uint8)]),'RGBA')
def cell(f,pal,cw,ch,ox,oy,dx=0,dy=0):   # the piece in its own cell, floor spot on ox, oy
    im=Image.new('RGBA',(cw,ch)); p=image(f,pal); im.paste(p,(ox-int(round(f['ax']))+dx,oy-int(round(f['ay']))+dy)); return im
