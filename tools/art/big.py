"""Enlarges finished pixel art two or three times along its outlines, so the edges stay clean and every new pixel is as fine as the rest.
What comes out is good enough to play with, and it's the guide for painting the same thing again with more detail."""
import numpy as np; from PIL import Image
def _ids(im): a=np.asarray(im.convert('RGBA')).copy(); a[a[...,3]==0]=0; c,i=np.unique(a.reshape(-1,4),axis=0,return_inverse=True); return c,i.reshape(a.shape[:2])
def _near(g):
    p=np.pad(g,1,mode='edge'); return p[:-2,:-2],p[:-2,1:-1],p[:-2,2:],p[1:-1,:-2],p[1:-1,1:-1],p[1:-1,2:],p[2:,:-2],p[2:,1:-1],p[2:,2:]
def twice(im):
    c,g=_ids(im); A,B,C,D,E,F,G,H,I=_near(g); o=np.empty((g.shape[0]*2,g.shape[1]*2),g.dtype); ok=(B!=H)&(D!=F)
    o[::2,::2]=np.where(ok&(D==B),D,E); o[::2,1::2]=np.where(ok&(B==F),F,E); o[1::2,::2]=np.where(ok&(D==H),D,E); o[1::2,1::2]=np.where(ok&(H==F),F,E); return Image.fromarray(c[o].astype(np.uint8))
def thrice(im):
    c,g=_ids(im); A,B,C,D,E,F,G,H,I=_near(g); o=np.empty((g.shape[0]*3,g.shape[1]*3),g.dtype); ok=(B!=H)&(D!=F)
    o[0::3,0::3]=np.where(ok&(D==B),D,E); o[0::3,1::3]=np.where(ok&(((D==B)&(E!=C))|((B==F)&(E!=A))),B,E); o[0::3,2::3]=np.where(ok&(B==F),F,E)
    o[1::3,0::3]=np.where(ok&(((D==B)&(E!=G))|((D==H)&(E!=A))),D,E); o[1::3,1::3]=E; o[1::3,2::3]=np.where(ok&(((B==F)&(E!=I))|((H==F)&(E!=C))),F,E)
    o[2::3,0::3]=np.where(ok&(D==H),D,E); o[2::3,1::3]=np.where(ok&(((D==H)&(E!=I))|((H==F)&(E!=G))),H,E); o[2::3,2::3]=np.where(ok&(H==F),F,E); return Image.fromarray(c[o].astype(np.uint8))
