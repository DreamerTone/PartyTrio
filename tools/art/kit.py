# Draw big, keep the commonest colour of every 8 by 8 block: clean pixel shapes without grey edges.
import numpy as np; from PIL import Image, ImageDraw, ImageFont; from scipy import ndimage as nd
N=8; INK=(18,13,16); MAG=(255,0,255); import os; F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'fonts/')
class Pad:
    def __init__(s,w,h): s.w,s.h=w,h; s.im=Image.new('RGBA',(w*N,h*N)); s.d=ImageDraw.Draw(s.im)
    def q(s,P): return [(x*N,y*N) for x,y in P]
    def poly(s,P,c): s.d.polygon(s.q(P),fill=c)
    def rect(s,x0,y0,x1,y1,c,r=0): s.d.rounded_rectangle((x0*N,y0*N,x1*N-1,y1*N-1),r*N,fill=c)
    def oval(s,x,y,rx,ry,c): s.d.ellipse(((x-rx)*N,(y-ry)*N,(x+rx)*N,(y+ry)*N),fill=c)
    def line(s,P,c,w=1): s.d.line(s.q(P),fill=c,width=round(w*N),joint='curve'); [s.oval(x,y,w/2,w/2,c) for x,y in (P[0],P[-1])]
    def text(s,x,y,t,size,c,font='sancreek',stretch=1.,anchor='mm',track=0,wide=1.):
        f=ImageFont.truetype(F+font+'.ttf',round(size*N)); W=sum(f.getlength(ch)+track*N for ch in t)-track*N; im=Image.new('L',(int(W+size*N),int(size*2*N))); d=ImageDraw.Draw(im); X=size*N/2
        for ch in t: d.text((X,size*N),ch,font=f,fill=255,anchor='lm'); X+=f.getlength(ch)+track*N
        b=im.getbbox(); im=im.crop(b); im=im.resize((max(1,round(im.width*wide)),max(1,round(im.height*stretch)))); s.im.paste(Image.new('RGBA',im.size,(*c[:3],255)),(round(x*N-im.width/2),round(y*N-im.height/2)),im.point(lambda v:255 if v>127 else 0)); return im.width/N,im.height/N
    def small(s,ink=True,outline=INK):
        a=np.asarray(s.im); H,W=s.h,s.w; b=a.reshape(H,N,W,N,4).transpose(0,2,1,3,4).reshape(H,W,N*N,4); on=(b[...,3]>127); al=on.mean(2)>=.5; o=np.zeros((H,W,4),np.uint8)
        k=(b[...,0].astype(int)<<16)|(b[...,1].astype(int)<<8)|b[...,2]
        for y,x in zip(*np.where(al)): v,c=np.unique(k[y,x][on[y,x]],return_counts=True); m=v[c.argmax()]; o[y,x]=(m>>16,(m>>8)&255,m&255,255)
        if ink:
            p=np.pad(o,((1,1),(1,1),(0,0))); al=p[...,3]>0; e=nd.binary_dilation(al,np.array([[0,1,0],[1,1,1],[0,1,0]]))&~al; p[e]=(*outline,255); return Image.fromarray(p)
        return Image.fromarray(o)
def sheet(w,h,Z,items,path):   # items: (image, left, top)
    c=Image.new('RGB',(w,h),MAG)
    for im,x,y in items: c.paste(im,(x,y),im)
    c.resize((w*Z,h*Z),0).save(path); return c
