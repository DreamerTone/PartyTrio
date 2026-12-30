# A rough jointed gull. Its only job is to pin down the pose, size and spot of every frame for the painter.
import math, numpy as np
from PIL import Image, ImageDraw
S=12                      # drawing pixels per art pixel
MAG=(255,0,255); INK=(18,16,26); BODY=(238,238,240); SHADE=(196,200,212); WING=(158,164,180); TIP=(74,78,96); WINGF=(118,124,142); TIPF=(56,58,74)
CAP=(214,44,48); CAPD=(150,24,36); GAP=(70,14,24); BEAK=(247,164,34); BEAKD=(206,112,20); LEG=(246,146,34); LEGF=(190,98,24); EYE=(255,255,255); MOUTH=(150,28,44)
rad=math.radians
def rot(p,a,o=(0,0)):
    c,s=math.cos(rad(a)),math.sin(rad(a)); x,y=p[0]-o[0],p[1]-o[1]; return (o[0]+x*c-y*s,o[1]+x*s+y*c)
def ell(cx,cy,rx,ry,a=0,n=60): return [rot((cx+rx*math.cos(t),cy+ry*math.sin(t)),a,(cx,cy)) for t in np.linspace(0,2*math.pi,n,endpoint=False)]
def spline(pts,n=10,closed=True):
    out=[]; m=len(pts)
    for i in range(m if closed else m-1):
        p0,p1,p2,p3=[np.array(pts[(i+k)%m] if closed else pts[min(max(i+k,0),m-1)],float) for k in(-1,0,1,2)]
        for t in np.linspace(0,1,n,endpoint=False): out.append(tuple(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3)))
    return out
class Pad:                # y is up, origin on the floor under the gull
    def __init__(s,w,h,ox,oy): s.im=Image.new('RGB',(w*S,h*S),MAG); s.d=ImageDraw.Draw(s.im); s.ox,s.oy=ox,oy
    def q(s,pts): return [((s.ox+x)*S,(s.oy-y)*S) for x,y in pts]
    def fill(s,pts,c): s.d.polygon(s.q(pts),fill=c)
    def ink(s,pts,t=1.15,c=INK):
        q=s.q(pts); r=t*S; s.d.polygon(q,fill=c); s.d.line(q+[q[0],q[1]],fill=c,width=int(2*r),joint='curve')
        for x,y in q: s.d.ellipse((x-r,y-r,x+r,y+r),fill=c)
    def group(s,shapes,t=1.15):
        for pts,_ in shapes: s.ink(pts,t)
        for pts,c in shapes: s.fill(pts,c)
    def line(s,a,b,w,c): q=s.q([a,b]); s.d.line(q,fill=c,width=int(w*S)); [s.d.ellipse((x-w*S/2,y-w*S/2,x+w*S/2,y+w*S/2),fill=c) for x,y in q]
def capsule(a,b,r0,r1,n=10):
    dx,dy=b[0]-a[0],b[1]-a[1]; an=math.atan2(dy,dx); P=[(a[0]+r0*math.cos(an+math.pi/2+t),a[1]+r0*math.sin(an+math.pi/2+t)) for t in np.linspace(0,math.pi,n)]
    return P+[(b[0]+r1*math.cos(an-math.pi/2+t),b[1]+r1*math.sin(an-math.pi/2+t)) for t in np.linspace(0,math.pi,n)]
def wing(pad,sh,ang,L=27,fan=62,c=(WING,TIP),k=1.,side=None):
    # arm from the shoulder, four long finger feathers off its end, short ones along the back edge. ang 180 = straight back, 90 = up
    d=lambda a,l:(math.cos(rad(a))*l,math.sin(rad(a))*l); add=lambda p,q:(p[0]+q[0],p[1]+q[1]); side=side or (1 if math.cos(rad(ang))<=0 else -1)
    e=add(sh,d(ang,L*.40)); back=ang+side*90; fingers=[]
    for i,(f,l) in enumerate(((-.10,.63),(.20,.60),(.50,.50),(.80,.40))): r=add(e,d(back,(-3.0+2.3*i)*k)); A=ang+side*fan*f; fingers.append((r,add(r,d(A,L*l)),2.35*k,1.35*k))
    short=[(add(sh,add(d(ang,L*g),d(back,2.4*k))),add(sh,add(d(ang,L*(g+.13)),d(back,(8.6-1.2*j)*k))),2.7*k,1.7*k) for j,g in enumerate((.36,.22,.08))]
    arm=capsule(sh,e,4.7*k,4.6*k); fe=[capsule(*q) for q in short]+[capsule(*q) for q in fingers][::-1]
    for f in fe+[arm]: pad.ink(f,1.1)
    for q in short: pad.ink(capsule(*q),.35,INK); pad.fill(capsule(*q),c[0])
    for r,p,r0,r1 in fingers[::-1]: pad.ink(capsule(r,p,r0,r1),.45,INK); pad.fill(capsule(r,p,r0,r1),c[0]); m=(r[0]+(p[0]-r[0])*.38,r[1]+(p[1]-r[1])*.38); pad.fill(capsule(m,p,r0*.93,r1),c[1])
    pad.fill(arm,c[0])
def folded(pad,sh,a=0,c=(WING,TIP)):
    P=spline([(4,2),(-2,5.5),(-12,4),(-23,-3.5),(-17,-4.6),(-20,-7.6),(-12,-7.2),(-13,-9.6),(-4,-8),(3,-4)],8); P=[rot(p,a) for p in P]; P=[(sh[0]+x,sh[1]+y) for x,y in P]; pad.ink(P); pad.fill(P,c[0])
    T=spline([(-11,1.5),(-23,-3.5),(-17,-4.6),(-20,-7.6),(-12,-7.2),(-12.6,-9.2),(-8,-5)],8); T=[rot(p,a) for p in T]; pad.fill([(sh[0]+x,sh[1]+y) for x,y in T],c[1])
def leg(pad,hip,foot,fa,c,bend=1,l1=7.4,l2=7.4):
    ank=(foot[0],foot[1]+1.2); dx,dy=ank[0]-hip[0],ank[1]-hip[1]; D=max(.1,min(math.hypot(dx,dy),l1+l2-.05)); a=math.atan2(dy,dx); q=math.acos(max(-1,min(1,(l1*l1+D*D-l2*l2)/(2*l1*D)))); kn=(hip[0]+l1*math.cos(a-bend*q),hip[1]+l1*math.sin(a-bend*q))
    F=[(-1.7,1.4),(1.6,2.1),(5.6,1.5),(9.6,.5),(9.4,-1.3),(6.6,-1.0),(5.2,-1.9),(2.4,-1.4),(-1.7,-1.3)]; F=[rot(p,fa) for p in F]; F=[(ank[0]+x,ank[1]+y) for x,y in F]
    a1,a2=capsule(hip,kn,1.35,1.2),capsule(kn,ank,1.2,1.2); pad.group([(a1,c),(a2,c),(F,c)],1.0)
def gull(pad,x=0,dy=0,tilt=18,sq=(1,1),head=(0,0,0),near=None,far=None,nleg=(3,0,0),fleg=(-3,0,0),bends=(1,1),brim=0,look=(1.6,0),beak=0,fold=None,hips=None,hat='cap',mood=None,behind=False):
    B=(x-1.5,20+dy); g=lambda p:rot((B[0]+p[0]*sq[0],B[1]+p[1]*sq[1]),tilt-18,B)      # body space
    H=(g((7.4,15.2))[0]+head[0],g((7.4,15.2))[1]+head[1]); hr=head[2]; K=1.16; h=lambda p:rot((H[0]+p[0]*K,H[1]+p[1]*K),hr,H)
    hipn,hipf=(hips or ((g((-2.5,-7.0))),(g((3.0,-6.5)))))
    if far: wing(pad,g((8,4)),*far[:1],**{'L':25,'c':(WINGF,TIPF),'k':.92,**(far[1] if len(far)>1 else {})})
    leg(pad,hipf,(x+fleg[0],fleg[1]),fleg[2],LEGF,bends[1])
    body=[g(p) for p in spline([(-19,1.5),(-11.5,8),(-1,10),(8.5,10),(14.5,3.5),(13.8,-5),(6,-11.6),(-5,-11.8),(-13.4,-6.6)],9)]
    neck=capsule(g((4,3)),H,9.4,9.8); skull=ell(H[0],H[1],9.6*K,9.6*K)
    leg(pad,hipn,(x+nleg[0],nleg[1]),nleg[2],LEG,bends[0])
    # far eye peeks past the head, then the fused body and head
    fe=ell(*h((9.2,3.9)),4.4*K*.96,4.7*K*.96); pad.ink(fe,1.0); pad.fill(fe,EYE)
    pad.group([(body,BODY),(neck,BODY),(skull,BODY)])
    pad.fill([g(p) for p in spline([(-17,.8),(-7,-4),(3,-5.8),(12.8,-4.6),(6,-10.9),(-5,-11.1),(-12.8,-6.2)],9)],SHADE)
    pad.ink(fe,.55); pad.fill(fe,EYE)
    pf=h((9.6+look[0]*.9,3.9+look[1]*.9)); pad.fill(ell(pf[0],pf[1],1.4,1.7),INK)
    # beak
    up=[h(p) for p in spline([(6.2,-.4),(9,2.0),(14,1.6),(20,-.6),(22.6,-4.6),(20.2,-4.4),(17.6,-3.4),(12,-3.6),(7,-4.2)],8)]
    if beak: lo=[h(rot(p,-beak,(6.5,-4))) for p in spline([(6,-3.2),(12,-3.6),(17.5,-4.0),(15,-6.6),(9,-7.2),(5.6,-5.6)],8)]; mo=[h((6.4,-3)),h((16,-3.6)),h(rot((15.5,-4),-beak,(6.5,-4)))]; pad.group([(lo,BEAKD),(mo,MOUTH),(up,BEAK)],1.0)
    else:
        lo=[h(p) for p in spline([(6,-3.2),(12,-3.4),(18,-3.6),(15,-6.0),(9,-6.8),(5.6,-5.6)],8)]; pad.group([(lo,BEAKD),(up,BEAK)],1.0); pad.line(h((7.5,-3.9)),h((18.5,-3.7)),.7,INK)
    ne=ell(*h((2.6,.9)),5.0*K,5.2*K); pad.ink(ne,1.0); pad.fill(ne,EYE); pn=h((2.8+look[0]*1.4,.9+look[1]*1.4)); pad.fill(ell(pn[0],pn[1],1.7,2.1),INK)
    if mood=='angry':
        for c,s in (((2.6,.9),1.),((9.2,3.9),.8)): pad.line(h((c[0]-5.2*s,c[1]+5.4*s)),h((c[0]+4.4*s,c[1]+1.6*s)),2.3,INK)
    if mood=='dizzy':
        for c,s in (((2.6,.9),1.),((9.2,3.9),.8)):
            pad.fill(ell(*h(c),4.6*K*s,4.8*K*s),EYE); pad.line(h((c[0]-2.6*s,c[1]-2.6*s)),h((c[0]+2.6*s,c[1]+2.6*s)),1.5,INK); pad.line(h((c[0]-2.6*s,c[1]+2.6*s)),h((c[0]+2.6*s,c[1]-2.6*s)),1.5,INK)
    if mood=='happy':
        for c,s in (((2.6,.9),1.),((9.2,3.9),.8)):
            pad.fill(ell(*h(c),5.0*K*s*.96,5.2*K*s*.96),BODY); pad.line(h((c[0]-3.4*s,c[1]-1.2*s)),h((c[0],c[1]+2.2*s)),1.5,INK); pad.line(h((c[0],c[1]+2.2*s)),h((c[0]+3.4*s,c[1]-1.2*s)),1.5,INK)
    if hat=='beanie':
        pom=ell(*h((-9.5,16.5)),4.4,4.3); dome=[h(p) for p in spline([(-10.6,3.5),(-9.4,10.5),(-3.6,14.8),(4.0,14.4),(9.0,10.6),(9.8,7.2),(0,6.4)],9)]; cuff=[h(p) for p in spline([(-12.0,1.0),(-10.8,6.4),(-2,8.8),(7.6,10.0),(11.2,8.4),(10.6,5.6),(2,4.2),(-6,1.6),(-10.6,-1.4)],8)]
        pad.group([(pom,(150,206,84)),(dome,(78,150,62))]); pad.ink(cuff,.9); pad.fill(cuff,(104,176,74))
    if hat=='sailor':
        r1=[h(p) for p in spline([(-9,9),(-17,12.5),(-23,18.5),(-20.5,19.4),(-13.5,14.6),(-8,12)],7)]; r2=[h(p) for p in spline([(-9,8),(-17.5,9),(-24,12),(-23,9.6),(-16,6.4),(-9,5.6)],7)]; band=[h(p) for p in spline([(-9.8,3.6),(-9.4,8.6),(0,10.2),(9.8,10.6),(10.6,7.6),(3,5.2),(-5,3.0)],8)]; top=[h(p) for p in spline([(-12.6,8.4),(-12.8,13.6),(-3,16.6),(8,16.2),(12.6,12.6),(10.4,10.2),(0,9.6)],9)]
        pad.group([(r1,(34,48,108)),(r2,(34,48,108))]); pad.group([(top,(240,240,246)),(band,(38,56,128))]); pad.fill(ell(*h((2.4,7.8)),1.5,1.9),(246,196,64))
    if hat!='cap': K_=0
    # backwards cap: brim behind, strap gap in front
    br=[h(rot(p,brim,(-7,4))) for p in spline([(-6,7.5),(-13,4.6),(-20.5,1.2),(-20,-1.4),(-12,-.2),(-6.5,1.6)],8)]
    dome_=[h(p) for p in spline([(-9.6,2.0),(-9.8,8),(-5.6,13.2),(1.5,14.6),(7.6,12.0),(10.0,7.2),(5,6.4),(-3,5.0)],9)]
    if hat=='cap': pad.group([(br,CAPD),(dome_,CAP)]); pad.ink([h(p) for p in spline([(2.4,10.8),(5.6,11.4),(8.2,8.6),(5.4,7.8),(2.6,8.4)],8)],.2,GAP)
    if fold is not None: folded(pad,g((1.4,2.2)),tilt-18+fold)
    if near: wing(pad,g((-1.6,1.4)),*near[:1],**{**(near[1] if len(near)>1 else {})})
def shrink(im):           # most common color in each block, so edges stay hard
    a=np.asarray(im); h,w=a.shape[0]//S,a.shape[1]//S; b=a[:h*S,:w*S].reshape(h,S,w,S,3).transpose(0,2,1,3,4).reshape(h*w,S*S,3).astype(np.int64); k=(b[...,0]<<16)|(b[...,1]<<8)|b[...,2]; out=np.zeros((h*w,3),np.uint8)
    for i,r in enumerate(k):
        v,c=np.unique(r,return_counts=True); ink=(INK[0]<<16)|(INK[1]<<8)|INK[2]; c=c*np.where(v==ink,1.25,1); o=v[c.argmax()]; out[i]=(o>>16,(o>>8)&255,o&255)
    return Image.fromarray(out.reshape(h,w,3))
