# Guide for the pieces of the new kitchen: trays, grill gauge, medals, the pointing paw.
from kit import *
import math
from bits import W,WL,WD,RO,ROD,PAW,PAWL,PAWD,heart
def arc(p,x,y,rx,ry,a0,a1,c,w): p.line([(x+rx*math.cos(math.radians(a0+(a1-a0)*i/24)),y+ry*math.sin(math.radians(a0+(a1-a0)*i/24))) for i in range(25)],c,w)
def shelf(k):               # one long tray: left end, a middle that repeats every 56 pixels, right end
    w={'L':20,'M':56,'R':20}[k]; p=Pad(w,56); x0,x1=(1,w+30) if k=='L' else (-30,w-1) if k=='R' else (-30,w+30); r=16
    p.rect(x0,0,x1,56,INK,r); p.rect(x0+(k=='L'),1,x1-(k=='R'),55,ROD,r)
    for i in range(-12,60): [p.line([(i*2.8,y),(i*2.8+1.8,y+2.6)],RO,1.3) for y in (1.8,51.6)] if not ((k=='L' and i*2.8<12) or (k=='R' and i*2.8>w-13)) else None
    if k!='M':
        for i in range(17): a=math.pi/2+math.pi*i/16; cx=18 if k=='L' else w-18; s=1 if k=='L' else -1; p.oval(cx+s*15.2*math.cos(a),28+ (24.4)*math.sin(a),1.4,1.4,RO)
    p.rect(x0+4,5,x1-4,51,INK,r-4); p.rect(x0+5,6,x1-5,50,WD,r-5); p.rect(x0+6,6,x1-6,46,W,r-6)
    for y in (15,25,35): p.line([(x0+8,y),(x1-8,y)],WD,.9); p.line([(x0+8,y+1.2),(x1-8,y+1.2)],WL,.6)
    if k=='M': p.oval(28,28,24,18,INK); p.oval(28,28,23,17,(74,42,32)); p.oval(28,29.4,22.4,15.4,(96,56,40)); arc(p,28,29,20,13.6,20,160,(150,96,62),1.4)
    return p.small(False)
def gauge(): 
    p=Pad(50,13); p.rect(0,0,50,13,INK,4); p.rect(1,1,49,12,W,3.4); p.rect(1,1,49,3,WL,2); p.rect(3,3.4,47,10,INK,2)
    for a,b,c,l in ((0,.55,(236,132,120),(255,190,176)),(.55,.85,(112,200,84),(196,244,140)),(.85,1,(86,52,46),(130,84,70))): p.rect(4+42*a,4.4,4+42*b,9,c); p.rect(4+42*a,4.4,4+42*b,5.8,l)
    return p.small()
def needle(): p=Pad(9,10); p.poly([(0,0),(9,0),(4.5,10)],INK); p.poly([(1.6,1),(7.4,1),(4.5,7.6)],(255,250,232)); return p.small()
METAL=dict(gold=((255,206,74),(255,240,164),(190,112,32)),silver=((206,216,228),(250,252,255),(122,134,156)),bronze=((206,126,70),(246,182,122),(122,64,38)))
def medal(n,m):
    c,l,d=METAL[m]; p=Pad(22,22); p.oval(11,11,10.4,10.4,INK); p.oval(11,11,9.4,9.4,d); p.oval(11,10.4,8.8,8.6,c); arc(p,11,10.6,7.4,7.2,200,320,l,1.4); I=(70,38,26)
    if n=='time': p.poly([(7,5.4),(15,5.4),(11.6,10.6),(15,16),(7,16),(10.4,10.6)],I); p.poly([(8.6,14.8),(13.4,14.8),(11,12.4)],l); p.poly([(9.4,7.4),(12.6,7.4),(11,9.4)],l)
    if n=='fire': p.poly([(6.4,14),(6.8,10),(9.4,7.4),(9.6,4.4),(13,7.4),(13.6,9.4),(15.4,9.8),(15.6,14),(13.4,16.6),(8.6,16.6)],I); p.poly([(9,14.6),(9.4,12),(11.2,9.8),(13,12.4),(12.8,15),(11,15.8)],l)
    if n=='tower': [p.rect(a,y,b,y+2.2,I,1) for a,b,y in ((6,16,14.2),(6.6,15.4,11.2),(6,16,8.2))]; p.poly([(6.4,7.4),(8,5),(14,5),(15.6,7.4)],I)
    return p.small()
def flipicon():
    p=Pad(34,34); C,D=(255,214,90),(196,124,40); arc(p,17,20,12,12,200,352,D,5); arc(p,17,19,12,12,200,350,C,4.4); p.poly([(22,17.4),(34,17.4),(28.6,26)],D); p.poly([(22.6,16.4),(33.4,16.4),(28.4,24.4)],C); p.rect(6,25,22,30,(112,58,38),2); p.rect(6,25,22,26.6,(166,94,60),1); return p.small()
def hand(down):             # shows beginners where to tap: an open fox paw from below
    p=Pad(32,38); o=3 if down else 0; F,L,D=(244,150,48),(255,196,170),(196,104,34)
    p.rect(10,22+o,22,38,F,3); p.oval(16,19+o,11,9.4,F); [p.oval(16+x,y+o,3.6,4.4,F) for x,y in ((-9.4,11.4),(-3.4,7.4),(3.4,7.4),(9.4,11.4))]
    p.oval(16,20+o,5.6,4.4,L); [p.oval(16+x,y+o,1.8,2.2,L) for x,y in ((-9.2,11),(-3.4,7),(3.4,7),(9.2,11))]; p.line([(11,31+o),(21,31+o)],D,1.2)
    if down: [p.line([(16+x*11,3+y),(16+x*14.4,.6+y)],(255,240,180),1.6) for x,y in ((-1,1),(1,1))]; p.line([(16,.8),(16,3)],(255,240,180),1.6)
    return p.small()
def cursor(c,l): p=Pad(20,20); p.oval(10,10,9.6,9.6,INK); p.oval(10,10,8.6,8.6,c); p.oval(10,12.4,4,3.4,l); [p.oval(10+a,10+b,1.7,2.2,l) for a,b in ((-4.4,-.4),(-1.6,-3.4),(1.8,-3.4),(4.6,-.4))]; return p.small()
def items():               # laid out like the other sheets, 512 by 341, so the painter and the packer can treat it the same way
    A=[]; x=24
    for k in 'LMR': im=shelf(k); A.append(('shelf'+k,im,x,20)); x+=im.width+24
    x+=20
    for n,im in (('gauge',gauge()),('needle',needle()),('icon/flip',flipicon()),('hand0',hand(False)),('hand1',hand(True))): A.append((n,im,x,28)); x+=im.width+26
    for r,n in enumerate(('time','fire','tower')):
        for c,m in enumerate(('gold','silver','bronze')): A.append((f'medal/{n}-{m}',medal(n,m),30+c*46,116+r*44))
    for k,(c,l) in enumerate((((232,66,52),(255,190,170)),((92,182,78),(206,244,170)),((66,132,226),(190,220,255)))): A.append((f'paw{k}',cursor(c,l),220+46*k,118))
    return A
if __name__=='__main__':
    import json; A=items(); print(max(x+im.width for _,im,x,y in A),max(y+im.height for _,im,x,y in A)); c=sheet(512,341,3,[(im,x,y) for _,im,x,y in A],'guide-serve.png'); json.dump({n:[x,y,im.width,im.height] for n,im,x,y in A},open('serve.json','w'))
