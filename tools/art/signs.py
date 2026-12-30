from kit import *
import math
WOOD=(168,98,54); WOODL=(204,130,76); WOODD=(118,64,38); CREAM=(255,236,196); SHADE=(214,160,104); ROPE=(230,196,140); ROPED=(170,120,76); RED=(214,66,52); TEAL=(56,150,146); GOLD=(250,190,70)
rng=np.random.default_rng(4)
def ropes(p,xs,y0,y1):
    for x in xs:
        p.rect(x-1.5,y0,x+1.5,y1,ROPE)
        for y in range(int(y0),int(y1),3): p.line([(x-1.4,y+2),(x+1.4,y)],ROPED,.9)
def plank(p,x0,y0,x1,y1,boards=2,c=WOOD,l=WOODL,d=WOODD):
    p.rect(x0,y0,x1,y1,c,1.2); H=(y1-y0)/boards
    for i in range(boards):
        a=y0+i*H; p.rect(x0+1,a+.6,x1-1,a+1.8,l); 
        if i: p.rect(x0,a-.5,x1,a+.5,INK)
        for _ in range(int((x1-x0)/13)): x=rng.uniform(x0+3,x1-12); y=a+rng.uniform(3,H-2); p.line([(x,y),(x+rng.uniform(4,10),y)],d,.8)
    p.rect(x0,y1-1.6,x1,y1,d,.8)
    for x,y in ((x0+3.5,y0+3.5),(x1-3.5,y0+3.5),(x0+3.5,y1-3.5),(x1-3.5,y1-3.5)): p.oval(x,y,1.6,1.6,INK); p.oval(x-.3,y-.3,1.,1.,(190,180,176))
def letters(p,x,y,t,size,font='alfa-slab-one',c=CREAM,s=SHADE,depth=1.6,track=.6,stretch=1.,wide=1.):
    for ox in (-1.2,0,1.2):
        for oy in (-1.2,0,1.2+depth): p.text(x+ox,y+oy,t,size,INK,font,stretch,track=track,wide=wide)
    p.text(x,y+depth,t,size,s,font,stretch,track=track,wide=wide); return p.text(x,y,t,size,c,font,stretch,track=track,wide=wide)
def title():
    W,H=222,152; p=Pad(W,H); cx=W/2; ropes(p,(62,160),0,30)
    # a giant wooden burger: bun, lettuce, STACK on a patty, cheese, SHACK on a patty, tomato, bun
    P=[(cx+102*math.cos(t),54-37*abs(math.sin(t))**.8) for t in np.linspace(math.pi,2*math.pi,60)]; BUN=(226,140,58); BL=(246,182,92); BD=(176,96,40)
    p.poly(P+[(cx+104,58),(cx-104,58)],INK); p.poly([(cx+(x-cx)*.985,y+1.2) for x,y in P]+[(cx+101,57),(cx-101,57)],BUN); p.poly([(cx+(x-cx)*.8-7,y*.93+5) for x,y in P if y<44],BL); p.poly([(cx+(x-cx)*.76-6,y*.93+9) for x,y in P if y<44],BUN); p.rect(cx-101,52,cx+101,57,BD)
    for x,y in ((-62,38),(-44,29),(-52,46),(-26,24),(-14,36),(4,22),(16,32),(34,26),(30,43),(52,34),(66,44),(-34,40),(-4,46),(48,47),(-74,48),(80,50)): p.oval(cx+x,y,3.2,2.2,INK); p.oval(cx+x,y-.2,2.4,1.5,CREAM)
    def wave(y,a,step,c,hang,edge=INK):
        T=[(x,y+a*math.sin((x-cx)/step)+hang*(.5+.5*math.sin((x-cx)/step*.61+1))) for x in range(int(cx-107),int(cx+108),2)]; p.poly([(cx-107,y-5)]+T+[(cx+107,y-5)],edge); p.poly([(cx-106,y-6)]+[(x,v-1.2) for x,v in T]+[(cx+106,y-6)],c)
    def band(y0,y1): p.rect(cx-100,y0,cx+100,y1,INK,6); p.rect(cx-99,y0+1,cx+99,y1-1,(112,58,38),5); [p.line([(x,y),(x+rng.uniform(3,8),y+rng.uniform(-1,1))],(82,40,28),1.4) for x,y in zip(rng.uniform(cx-95,cx+88,60),rng.uniform(y0+4,y1-3,60))]; p.rect(cx-95,y0+3,cx+95,y0+4.4,(150,84,54))
    band(60,98); band(100,136); wave(62,2.4,3.1,(116,184,62),0); wave(101,1.2,5.5,(255,196,62),8); p.rect(cx-103,134,cx+103,150,INK,7); p.rect(cx-102,135,cx+102,149,BUN,6); p.rect(cx-98,136,cx+98,138.4,BL,1); p.rect(cx-100,145,cx+100,149,BD,4)
    letters(p,cx,81.5,'STACK',38,'sancreek',track=1.6,wide=1.5); letters(p,cx,121.5,'SHACK',33,'sancreek',track=1.6,wide=1.68); return p.small()
def sign(t,w,h,size,arrow=0,rope=9,boards=2,c=CREAM,s=SHADE,wood=(WOOD,WOODL,WOODD)):
    p=Pad(w,h+rope); rope and ropes(p,(w*.2,w*.8),0,rope+3)
    if arrow: e=11; p.poly([(0,rope),(w-e,rope),(w,rope+h/2),(w-e,rope+h),(0,rope+h)],wood[2]); 
    plank(p,0,rope,w-(11 if arrow else 0),rope+h,boards,*wood)
    if arrow: p.poly([(w-12,rope+.5),(w-10.5,rope+.5),(w-.6,rope+h/2),(w-10.5,rope+h-.6),(w-12,rope+h-.6)],wood[0]); p.line([(w-12,rope+1.2),(w-1.6,rope+h/2)],wood[1],1.2)
    letters(p,(w-(8 if arrow else 0))/2,rope+h/2-.6,t,size,c=c,s=s); return p.small()
def day():
    w,h=104,34; p=Pad(w,h+16); 
    for i in range(9): a=math.pi+math.pi*i/8; p.line([(52,18),(52+20*math.cos(a),18+16*math.sin(a))],GOLD,3)
    p.oval(52,18,13,12,(255,214,110)); plank(p,0,16,w,16+h,2); letters(p,30,16+h/2-.6,'DAY',21); return p.small()
def digits(size=21): return [ (lambda p:(letters(p,10,13,str(i),size),p.small(ink=False))[1])(Pad(20,27)) for i in range(10)]
def close(): p=Pad(28,28); p.oval(14,14,14,14,WOODD); p.oval(14,13.4,12.6,12.6,WOOD); p.oval(12.5,11.5,9.5,9,WOODL); p.oval(14,13.6,10.4,10.2,WOOD); [p.line(L,INK,5.6) for L in ([(9,9),(19,19)],[(19,9),(9,19)])]; [p.line(L,CREAM,3) for L in ([(9,8.6),(19,18.6)],[(19,8.6),(9,18.6)])]; return p.small()
def board():     # the menu board that will hold a square code to scan
    W,H=138,172; p=Pad(W,H); ropes(p,(30,108),0,16); plank(p,0,14,W,H,9); p.rect(8,22,W-8,H-28,INK,1.5); p.rect(9,23,W-9,H-29,(250,232,196),1); p.rect(9,H-31,W-9,H-29,(214,184,140)); return p.small()
if __name__=='__main__':
    T=title(); A=[(T,8,6),(sign('PLAY',104,38,25,arrow=1),240,6),(sign('AGAIN',116,36,23),240,66),(sign('FRIENDS',118,32,18,wood=((60,140,136),(112,190,178),(36,94,96))),366,6),(sign('SHARE',96,32,19,wood=((60,140,136),(112,190,178),(36,94,96))),366,66),(close(),474,74),(day(),240,120),(sign('COPIED',96,28,16),366,122)]
    B=board(); A.append((B,8,166)); D=digits(); [A.append((d,160+(i%5)*26,186+(i//5)*34)) for i,d in enumerate(D)]
    N=['title','play','again','friends','share','x','day','copied','board']+['digit%d'%i for i in range(10)]; import json; json.dump({n:[x,y,im.width,im.height] for n,(im,x,y) in zip(N,A)},open('signs.json','w')); c=sheet(512,341,3,A,'guide-signs.png'); print(c.size,len(N),len(A))
