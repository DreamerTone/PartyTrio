# Guide for all the small loose things: puffs, stars, flames, coins, hearts, marks, button parts.
from kit import *
import math
D1,D2,D3,D4=(255,242,214),(240,214,172),(214,176,130),(164,120,84)
rng=np.random.default_rng(11)
def cloud(p,B,edge=D4):
    for x,y,r in B: p.oval(x,y,r+1,r+1,edge)
    for x,y,r in B: p.oval(x,y,r,r,D3)
    for x,y,r in B: p.oval(x-.4,y-.7,r*.9,r*.86,D2)
    for x,y,r in B: p.oval(x-r*.18,y-r*.3,r*.66,r*.56,D1)
def poof(i):
    p=Pad(50,50); c=25
    if i==0: cloud(p,[(c,c,8),(c-6,c+2,6),(c+6,c+2,6),(c,c-6,6)])
    elif i<3:
        R=[0,13,17][i]; cloud(p,[(c+R*math.cos(a)*1.05,c+R*math.sin(a)*.9,[0,8,7.4][i]+1.2*math.sin(3*a)) for a in np.linspace(0,2*math.pi,9)[:-1]]+[(c,c,R*.9)])
    elif i==3:
        B=[(c+19*math.cos(a),c+17.5*math.sin(a),5.6+1.4*math.sin(3*a)) for a in np.linspace(0,2*math.pi,9)[:-1]]; cloud(p,B)
    elif i==4: cloud(p,[(c+21*math.cos(a),c+19*math.sin(a)-1,3.2) for a in np.linspace(.3,.3+2*math.pi,8)[:-1]])
    else: cloud(p,[(c+22*math.cos(a),c+20*math.sin(a)-2,1.6) for a in np.linspace(.7,.7+2*math.pi,6)[:-1]])
    return p.small(ink=False)
def star(p,x,y,R,r,n,c,a0=0): p.poly([(x+(R if k%2==0 else r)*math.cos(a0+math.pi*k/n),y+(R if k%2==0 else r)*math.sin(a0+math.pi*k/n)) for k in range(2*n)],c)
def burst(i):
    p=Pad(44,44); c=22; Y,O,W=(255,210,70),(240,138,40),(255,252,232)
    if i==0: star(p,c,c,11,4,4,INK); star(p,c,c,9.4,3.2,4,Y); star(p,c,c,5,2,4,W)
    if i==1: star(p,c,c,21,9,8,INK,.2); star(p,c,c,19.2,8,8,O,.2); star(p,c,c,16,7,8,Y,.2); star(p,c,c,9,5,8,W,.2)
    if i==2: star(p,c,c,21,12,8,INK,.5); star(p,c,c,19.4,11,8,Y,.5); star(p,c,c,14,9,8,W,.5); p.oval(c,c,7,7,(0,0,0,0))
    if i==3:
        for k in range(8): a=.5+k*math.pi/4; p.line([(c+15*math.cos(a),c+15*math.sin(a)),(c+20*math.cos(a),c+20*math.sin(a))],INK,3.6); p.line([(c+15*math.cos(a),c+15*math.sin(a)),(c+20*math.cos(a),c+20*math.sin(a))],Y,1.8)
    return p.small(ink=False)
def flame(i):
    p=Pad(38,26); 
    def f(x,h,w,c): s=2.2*math.sin(i*math.pi/3+x); p.poly([(x-w,25),(x-w*.9,25-h*.45),(x-w*.25+s*.4,25-h*.75),(x+s,25-h),(x+w*.35+s*.5,25-h*.6),(x+w,25-h*.4),(x+w,25)],c)
    hs=[13+4*math.sin(i*math.pi/3*k+k) for k in range(1,6)]
    for c,m,w in (((210,64,24),1.0,5.2),((248,138,36),.76,4.0),((255,214,82),.52,2.8),((255,250,214),.27,1.6)):
        for k,h in enumerate(hs): f(5+k*7,h*1.35*m,w,c)
    return p.small(ink=False)
def dust(i):
    p=Pad(44,24); 
    B=[[(22,20,3.4),(17,21,2.6),(27,21,2.6)],[(22,17,5),(14,19,4.4),(30,19,4.4),(8,21,2.6),(36,21,2.6)],[(16,15,5.4),(28,15,5.4),(8,19,4.6),(36,19,4.6),(22,19,4)],[(12,14,4.8),(32,13,4.8),(5,19,3.6),(39,18,3.6),(22,17,2.8)],[(9,12,3.2),(35,11,3.2),(3,17,2.2),(41,16,2.2)],[(7,9,1.6),(37,8,1.6),(24,12,1.2)]][i]
    cloud(p,B); return p.small(ink=False)
def coin(i):
    w=[7,5.6,3,1.2,3,5.6][i]; p=Pad(17,17); p.oval(8.5,8.5,w+.1,7,(176,104,30)); p.oval(8.5-(.6 if w>2 else 0),8.2,max(.8,w-1),6,(255,206,74)); w>3 and p.oval(8,7.6,w*.5,3.4,(226,152,44)); w>3 and p.oval(7.6,7.2,w*.36,2.6,(255,232,140)); w<=1.3 and p.rect(8,3,9,14,(255,232,140)); return p.small()
def heart(x,y,p,s,c,l,d):
    H=lambda k,oy=0:[(x+k*s*16*math.sin(t)**3/16,y+oy-k*s*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16) for t in np.linspace(0,2*math.pi,60)]; p.poly(H(1),d); p.poly(H(.86,-.4),c); p.oval(x-.42*s,y-.42*s,.2*s,.16*s,l)
def hearts(i):
    p=Pad(22,20); R,L,D=(232,58,62),(255,190,180),(160,28,48)
    if i<2: heart(11,10,p,8.6 if i==0 else 9.8,R,L,D); return p.small()
    if i<4:
        heart(11,10,p,8.8,R,L,D); g=1.4 if i==2 else 3.4; Z=[(11,-1),(9,4),(13,8),(9.4,12),(11,21)]; p.line(Z,(0,0,0,0),g); return p.small()
    p=Pad(22,20); heart(11,10,p,8.6,(86,58,60),(110,78,78),(64,42,46)); return p.small()
def mark(n):
    p=Pad(20,20); R=(226,60,46)
    if n=='cross': [p.poly([(10+a*x,10+b*y) for x,y in ((2,8.5),(2.2,2.2),(8.5,2),(8,5),(5,5),(5,8))],R) for a in (-1,1) for b in (-1,1)]
    if n=='sweat': p.poly([(10,2),(14.6,11),(5.4,11)],(120,204,232)); p.oval(10,12.4,4.8,4.8,(120,204,232)); p.oval(8.6,13,1.6,2.2,(230,250,255))
    if n=='bang': p.poly([(7,2),(13,2),(11.6,12),(8.4,12)],(255,206,74)); p.oval(10,16,2.2,2.2,(255,206,74))
    if n=='note': p.oval(6.5,15,3.4,2.6,(255,236,196)); p.rect(8.4,3,10,15,(255,236,196)); p.poly([(9,3),(15,5),(15,9),(9,6.6)],(255,236,196))
    if n=='love': heart(10,10,p,6,(240,92,110),(255,214,210),(184,44,72))
    if n=='spark': star(p,10,10,8,2,4,(255,232,140)); star(p,10,10,4,1.4,4,(255,255,240))
    return p.small()
def steam(i):
    p=Pad(26,34); C=(236,236,240); E=(178,180,194); h=[8,14,20,24,26,26][i]; y0=32-[0,1,3,7,12,17][i]; w=[4,4.6,4.4,3.8,3,2][i]
    P=[(13+3.6*math.sin((y0-y)*.34+i*.5)*min(1,(y0-y)/8),y) for y in np.arange(y0,max(1.5,y0-h),-1.)]
    for q,c,g in ((P,E,w+1.6),(P,C,w)): [p.oval(x,y,g/2*(.6+.5*math.sin(k/len(q)*math.pi)),g/2*(.6+.5*math.sin(k/len(q)*math.pi)),c) for k,(x,y) in enumerate(q)]
    return p.small(ink=False)
def weed():
    p=Pad(32,32); p.oval(16,16,14,14,(150,104,60)); 
    for k in range(46): a,b=rng.uniform(0,6.28,2); r=rng.uniform(6,13.6); q=rng.uniform(4,13); p.line([(16+r*math.cos(a),16+r*math.sin(a)),(16+q*.5*math.cos((a+b)/2),16+q*.5*math.sin((a+b)/2)),(16+r*math.cos(b),16+r*math.sin(b))],[(206,160,96),(110,72,44),(234,196,128)][k%3],1)
    for k in range(9): a=k*.7; p.line([(16+12*math.cos(a),16+12*math.sin(a)),(16+15*math.cos(a+.16),16+15*math.sin(a+.16))],(120,80,48),1)
    return p.small()
def marker(c,l,d): p=Pad(16,13); p.poly([(1,1),(15,1),(8,12)],d); p.poly([(2.4,1.6),(13.6,1.6),(8,10.4)],c); p.poly([(3.4,2),(9,2),(6,5)],l); return p.small()
# ---------- the round wooden buttons and what's on them
W,WL,WD,RO,ROD=(150,86,48),(190,118,68),(104,56,34),(232,200,146),(172,122,78)
def base(R,down):
    p=Pad(2*R+2,2*R+2); c=R+1; p.oval(c,c,R,R,ROD)
    for k in range(int(R*1.5)): a=2*math.pi*k/int(R*1.5); p.line([((c+(R-3.6)*math.cos(a)),c+(R-3.6)*math.sin(a)),(c+(R-.8)*math.cos(a+.13),c+(R-.8)*math.sin(a+.13))],RO,2.2)
    p.oval(c,c,R-4,R-4,INK); p.oval(c,c,R-5,R-5,WD if not down else (84,44,28)); p.oval(c,c-(1.4 if not down else -.8),R-5.4,R-6.2,W if not down else (122,68,40)); 
    for y in range(int(c-R+9),int(c+R-8),7): w=math.sqrt(max(0,(R-7)**2-(y-c)**2)); p.line([(c-w,y),(c+w,y)],WD,.8); p.line([(c-w*.8,y+1.4),(c-w*.1,y+1.4)],WL if not down else W,.8)
    return p.small()
def ring():
    p=Pad(112,46); p.rect(1,1,111,45,ROD,22)
    for k in range(34): x=22+k*2.03; [p.line([(x,y),(x+1.6,y+2.4)],RO,1.2) for y in (1.6,42)]
    for s in (-1,1):
        for k in range(16): a=-math.pi/2+math.pi*k/15; x=56+s*(34+20.6*math.cos(a)); y=23+20.6*math.sin(a); p.oval(x,y,1.3,1.3,RO)
    p.rect(5,5,107,41,INK,18); p.rect(6,6,106,40,(74,42,32),17); p.poly([(12,23),(22,15),(22,31)],(255,236,196)); p.poly([(100,23),(90,15),(90,31)],(255,236,196)); return p.small()
PAW,PAWL,PAWD=(112,62,38),(156,96,60),(74,38,26)
def paw(p,x,y,s=1.,open_=True):
    p.oval(x,y+3*s,7*s,6.4*s,PAW); [p.oval(x+a*s,y+b*s,2.7*s,3.6*s,PAW) for a,b in ((-6.4,-3),(-2.2,-6),(2.6,-6),(6.6,-2.6))]; p.oval(x,y+4*s,3.6*s,2.8*s,(240,150,140)); [p.oval(x+a*s,y+b*s,1.2*s,1.5*s,(240,150,140)) for a,b in ((-6.4,-3),(-2.2,-6),(2.6,-6),(6.6,-2.6))]
def arrow(p,x,y,s,up=True,c=(255,214,90),d=(196,124,40)):
    k=-1 if up else 1; P=[(0,9),(8,1),(3.4,1),(3.4,-8),(-3.4,-8),(-3.4,1),(-8,1)]; p.poly([(x+a*s,y+k*b*s+1.2) for a,b in P],d); p.poly([(x+a*s,y+k*b*s) for a,b in P],c)
def icon(n):
    p=Pad(34,34)
    if n=='jump': arrow(p,17,16,1.5)
    if n=='grab': paw(p,17,17,1.55)
    if n=='throw': p.line([(6,27),(7,17),(13,9),(22,8)],(255,214,90),4); p.poly([(20,1.5),(31,9),(20,16)],(255,214,90)); p.line([(6.6,28),(7,24)],(196,124,40),4)
    if n=='stack': arrow(p,17,10,.95,False); p.rect(4,22,30,26,(112,58,38),1.6); p.rect(3,26,31,31,(226,140,58),2.4); p.rect(4,19.6,30,22,(116,184,62),.8)
    if n=='grill': 
        for c,s in (((226,70,30),1),((250,146,40),.72),((255,220,96),.42)): p.poly([(17-10*s,31),(17-11*s,31-10*s),(17-5*s,31-15*s),(17-3*s,31-28*s),(17+4*s,31-19*s),(17+7*s,31-23*s),(17+11*s,31-10*s),(17+9*s,31)],c)
    if n=='feed': G,GL,GD=(176,140,92),(212,176,120),(122,88,58); p.oval(14,12,11,9,G); p.oval(12,9,7,4.6,GL); p.poly([(8,14),(33,10),(33,14),(14,20)],G); p.poly([(8,20),(12,19),(30,26),(29,31),(12,31),(5,25)],G); p.poly([(12,18.6),(32,14.4),(29,25.6)],(132,40,48)); p.oval(15,8.6,3.6,3.8,(255,252,240)); p.oval(16.2,9,1.7,2.1,INK)
    if n=='down': arrow(p,17,11,1.2,False); p.rect(4,25,30,29,(236,240,244),2); p.rect(8,29,26,31,(180,190,204),1)
    if n=='lift': arrow(p,17,10.4,1.1); p.rect(4,25,30,29,(236,240,244),2); p.rect(8,29,26,31,(180,190,204),1)
    if n=='set': arrow(p,17,11,1.2,False); p.rect(3,25,31,31,W,1); p.rect(3,25,31,26.4,WL,.6)
    return p.small()
def thumb(down): p=Pad(32,32); p.oval(16,16,15,15,WD); p.oval(16,15,14,13.6,(236,204,150) if not down else (250,190,70)); p.oval(14,12,10,8,(255,232,184) if not down else (255,222,130)); p.oval(16,15.6,9.4,9,(236,204,150) if not down else (250,190,70)); return p.small()
def items():
    A=[]
    def row(y,L,x=6,gap=8,h=0):
        for n,im in L: A.append((n,im,x,y+(h-im.height if h else 0))); x+=im.width+gap
        return x
    row(6,[(f'poof{i}',poof(i)) for i in range(6)]+[(f'burst{i}',burst(i)) for i in range(4)],4,1)
    x=row(66,[(f'flame{i}',flame(i)) for i in range(6)],3,4,28); row(66,[(f'dust{i}',dust(i)) for i in range(5)],x+2,2,28)
    x=row(108,[(f'coin{i}',coin(i)) for i in range(6)]+[(f'heart{i}',hearts(i)) for i in range(5)],6,4,24); row(108,[(n,mark(n)) for n in ('cross','sweat','bang','note','love','spark')],x+4,7,24)
    x=row(148,[(f'steam{i}',steam(i)) for i in range(6)],6,3,36); x=row(148,[('weed',weed())],x+4,8,36); x=row(148,[('you0',marker((232,66,52),(255,170,140),(150,30,34))),('you1',marker((92,182,78),(190,236,150),(44,104,48))),('you2',marker((66,132,226),(170,210,255),(30,66,140))),('dust5',dust(5))],x+4,9,30)
    row(200,[('icon/'+n,icon(n)) for n in ('jump','grab','throw','stack','grill','feed','down','lift','set')],8,18)
    row(254,[('button/big',base(34,False)),('button/bigDown',base(34,True)),('button/small',base(26,False)),('button/smallDown',base(26,True)),('button/ring',ring()),('button/thumb',thumb(False)),('button/thumbDown',thumb(True))],6,7)
    return A
if __name__=='__main__':
    import json; A=items(); c=sheet(512,341,3,[(im,x,y) for _,im,x,y in A],'guide-bits.png'); json.dump({n:[x,y,im.width,im.height] for n,im,x,y in A},open('bits.json','w')); print(max(x+im.width for _,im,x,y in A),max(y+im.height for _,im,x,y in A))
