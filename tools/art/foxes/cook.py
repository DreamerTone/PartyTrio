# A rough jointed fox, built like the ones in the picture the owner picked: slim, a pointed face with one happy closed eye,
# huge ears, long scarf, white apron, big tail with a cream tip. It pins down pose, size and spot of every frame for the painter.
import math, numpy as np
from PIL import Image
from base import Pad, spline, ell, capsule, rot, shrink, S, INK, MAG
KIND={'mouse':dict(fur=(168,132,104),dark=(122,92,72),pale=(236,220,200),ear='round',tail='thin',tailc=(222,160,150),hat='cap'),
      'raccoon':dict(fur=(128,126,136),dark=(56,52,66),pale=(226,222,224),ear='small',tail='ring',tailc=(128,126,136),hat='beanie'),
      'fox':dict(fur=(244,150,48),dark=(196,104,34),pale=(255,240,220),ear='huge',tail='bush',tailc=(244,150,48),hat='scarf')}
CAPS={'red':((214,52,48),(150,28,36)),'green':((84,160,66),(48,104,46)),'blue':((66,120,208),(36,70,144))}
APRON=(255,246,234); APRONS=(228,204,190); SKIN=(238,186,170)
add=lambda p,q:(p[0]+q[0],p[1]+q[1])
def limb(a,b,l1,l2,bend):
    dx,dy=b[0]-a[0],b[1]-a[1]; D=max(.1,min(math.hypot(dx,dy),l1+l2-.05)); t=math.atan2(dy,dx); q=math.acos(max(-1,min(1,(l1*l1+D*D-l2*l2)/(2*l1*D))))
    k=(a[0]+l1*math.cos(t+bend*q),a[1]+l1*math.sin(t+bend*q)); e=(a[0]+D*math.cos(t),a[1]+D*math.sin(t)); return k,e
def cook(pad,kind='mouse',cap='red',x=0,dy=0,lean=0,sq=(1,1),head=(0,0,0),near=(9,14),far=(13,16),nb=-1,fb=-1,nleg=(-4,0,0),fleg=(4,0,0),bends=(1,1),look=(1.2,0),mouth=0,mood=None,tail=0,reach=11.5,hold=None,ears=0,tool=None):
    K=KIND[kind]; fur,dark,pale=K['fur'],K['dark'],K['pale']; far_c=tuple(int(v*.78) for v in fur); C,CD=CAPS[cap]
    B=(x,11+dy); g=lambda p:rot((B[0]+p[0]*sq[0],B[1]+p[1]*sq[1]),-lean,B)
    N=g((1.5,12)); H=(N[0]+2+head[0],N[1]+9.5+head[1]); hr=-lean*.35-head[2]; h=lambda p:rot((H[0]+p[0],H[1]+p[1]),hr,H)
    # tail behind everything
    T=g((-7,-1))
    if K['tail']=='thin':
        pts=[T,add(T,(-7,-3+tail*.2)),add(T,(-14,1+tail*.7)),add(T,(-18,8+tail)),add(T,(-23,10+tail*1.3))]; q=spline(pts,8,False)+[pts[-1]]
        for a,b in zip(q,q[1:]): pad.line(a,b,3.6,INK)
        for a,b in zip(q,q[1:]): pad.line(a,b,1.7,K['tailc'])
    else:
        w=1.36; pts=[T,add(T,(-6,-1.4+tail*.2)),add(T,(-13,1.6+tail*.6)),add(T,(-19,8+tail)),add(T,(-22.6,17+tail*1.2))]; q=spline(pts,8,False)+[pts[-1]]; R=[(1.6+4.6*math.sin(math.pi*min(1,.12+i/len(q)*.84))**.8)*w for i in range(len(q))]
        for a,r in zip(q,R): pad.fill(ell(*a,r+1.1,r+1.1),INK)
        for i,(a,r) in enumerate(zip(q,R)): c=K['tailc']; pad.fill(ell(*a,r,r),(K['dark'] if K['tail']=='ring' and (i//4)%2 else pale if K['tail']=='bush' and i>len(q)*.6 else c))
    # far arm and far leg
    def arm(sh,hand,bend,c,front):
        k,e=limb(sh,hand,reach,reach,bend); a1,a2=capsule(sh,k,2.3,1.9),capsule(k,e,1.9,1.7); pad.group([(a1,c),(a2,c),(ell(*e,2.7,2.5),(252,190,104))],1.0)
    def leg(hip,foot,fa,c,bend):
        k,e=limb(hip,(foot[0]+x,foot[1]+1.8),6.2,6.2,bend); F=[rot(p,fa) for p in spline([(-2.6,1.9),(1.5,2.6),(6.6,1.6),(8.6,-.4),(6,-1.8),(-1.6,-1.8)],6)]; F=[add(e,p) for p in F]; pad.group([(capsule(hip,k,3.2,2.4),c),(capsule(k,e,2.4,1.9),c),(F,c)],1.0)
    armsup=near[1]>30
    arm(g((5.5,8.5)),(x+far[0],far[1]),fb,far_c,False); leg(g((3,-1.5)),fleg,fleg[2],far_c,bends[1])
    leg(g((-2.6,-2)),nleg,nleg[2],fur,bends[0])
    body=[g(p) for p in spline([(-6.4,-2),(-6.6,4),(-4.4,11),(1,13.6),(6,11),(7.4,4),(6.6,-2.6),(3,-4.6),(-3,-4.4)],8)]; pad.ink(body); pad.fill(body,fur)
    ap=[g(p) for p in spline([(-1.6,10.6),(5.4,10.4),(7.6,4),(9.6,-4.4),(4,-6.6),(-3.6,-6),(-7.2,-4),(-5.4,3)],8)]; pad.ink(ap,.35); pad.fill(ap,APRON); pad.line(g((-3,-1)),g((-1.6,-4.6)),1.3,APRONS); pad.line(g((3.4,-1)),g((4.6,-5)),1.3,APRONS); pad.fill(ell(*g((-6.6,2.6)),2.3,1.7),APRON)
    # ears behind the cap
    def ear(c,far_):
        col=far_c if far_ else fur; inn=(255,214,196)
        if K['ear']=='round': o=ell(*h(c),7.4,7.8); i=ell(*h((c[0]+.6,c[1]-.4)),4.8,5.2)
        elif K['ear']=='small': o=[h(add(c,p)) for p in spline([(-4.6,-4),(-4,2.6),(0,5.4),(4,2),(4.4,-4)],7)]; i=[h(add(c,p)) for p in spline([(-2.2,-3),(-1.8,1),(0,2.8),(2,.6),(2.2,-3)],7)]
        else:
            t=lambda p: h(add(c,rot(p,ears*(.86 if far_ else 1),(0,-3)))); o=[t(p) for p in spline([(-5,-6),(-10,3),(-14,13),(-14.6,19.5),(-7,16.4),(1,8),(5.4,-3)],9)]; i=[t(p) for p in spline([(-3.4,-4),(-7.8,4),(-11.6,14),(-6.4,12.4),(-.4,5.4),(2,-3)],9)]
        pad.ink(o); pad.fill(o,col); pad.fill(i,inn)
    E={'round':((8.5,11.5),(-9.5,9.0)),'small':((9.5,10.0),(-9.6,8.6)),'huge':((5.5,7.5),(-5.5,5.6))}[K['ear']]
    ear(E[0],True)
    skull=[h(p) for p in spline([(-10.4,0),(-8,7),(0,9.2),(7,6.6),(13,2.6),(18.4,.6),(18.6,-2.4),(13,-6),(5,-8.6),(-4,-8.4),(-9.4,-5)],10)]
    pad.group([(skull,fur)]); pad.fill([h(p) for p in spline([(-7,-4.6),(1,-2.4),(8,-2),(13,.6),(17,-.6),(17.6,-2.2),(12.6,-5.4),(5,-7.8),(-3,-7.6)],9)],pale); pad.fill(ell(*h((18.2,.2)),2.1,1.8),INK)
    ear(E[1],False)
    if kind=='raccoon':
        for c,r in (((2.6,-.2),(6.6,5.0)),((11.0,.6),(4.4,4.4))): pad.fill([rot(p,-14,h(c)) for p in ell(*h(c),*r)],dark)
    if mouth: m=[h(p) for p in spline([(9,-3.4),(16,-2.4),(14.6,-4-mouth),(10.6,-5-mouth)],7)]; pad.ink(m,.7); pad.fill(m,(150,34,46)); pad.fill(ell(*h((12.6,-4-mouth*.7)),1.8,1.1),(240,120,120))
    else: pad.line(h((9.4,-3.6)),h((13,-4.2)),.9,INK); pad.line(h((13,-4.2)),h((16,-2.6)),.9,INK)
    # one happy closed eye, wide open only in a fright
    ex,ey=6.4,2.2
    if mood=='panic': e=ell(*h((ex,ey+.4)),3.1,3.9); pad.ink(e,.9); pad.fill(e,(255,255,255)); pad.fill(ell(*h((ex+.7,ey+.3)),1.5,1.9),INK); pad.line(h((ex-4,ey+5.4)),h((ex+2.4,ey+7)),1.3,INK)
    elif mood=='dizzy': pad.line(h((ex-2.6,ey-2.2)),h((ex+2.6,ey+2.6)),1.5,INK); pad.line(h((ex-2.6,ey+2.6)),h((ex+2.6,ey-2.2)),1.5,INK)
    else: q=[h(p) for p in spline([(ex-3.8,ey-1.6),(ex-1.6,ey+1.5),(ex+1.4,ey+1.5),(ex+3.8,ey-1.2)],6,False)]; [pad.line(u,v,1.7,INK) for u,v in zip(q,q[1:])]
    # what he wears on his head
    if K['hat']=='cap':
        dome=[h(p) for p in spline([(-7.6,7.4),(-6.8,13),(-1.4,16.2),(5.2,15),(9,10.6),(8.4,7.8),(1,8.8)],9)]; brim=[h(p) for p in spline([(4,8.8),(10.4,10),(17,8.6),(16.2,6.8),(9.4,7.2),(3.6,7.2)],8)]
        pad.group([(dome,C),(brim,CD)])
    if K['hat']=='beanie':
        pom=ell(*h((-6.4,19.2)),3.9,3.8); dome=[h(p) for p in spline([(-11.4,5.4),(-10.4,12.6),(-4,16.8),(4,15.6),(9.4,10.6),(9.8,7.6),(0,7.6)],9)]; cuff=[h(p) for p in spline([(-12.6,3.6),(-11.8,8),(-2,9.8),(8.4,10.4),(12,8.6),(11,6),(2,5.4),(-6,3.4),(-11,1.6)],8)]
        pad.group([(pom,tuple(min(255,int(v*.5+128)) for v in C)),(dome,C)]); pad.ink(cuff,.9); pad.fill(cuff,CD)
    if K['hat']=='scarf':
        w=tail*.5; e1=[g(p) for p in spline([(-3,13),(-10,14.6+w),(-19,12.6+w),(-22,8.4+w),(-13,8.6+w),(-4,9.6)],8)]; e2=[g(p) for p in spline([(-1,11),(-7,8+w),(-13,3+w),(-7,3.4+w),(1,8)],7)]; sc=[g(p) for p in spline([(-5.6,10.4),(-5,14),(1,15),(7.4,13.2),(8.6,9.4),(4,6),(0,8.4)],8)]; pad.group([(e2,CD),(e1,C),(sc,C)])
    arm(g((-3.4,8.6)),(x+near[0],near[1]),nb,fur,True)
    if tool is not None:    # the spatula in the near paw: a wooden handle and a wide steel blade
        a=math.radians(tool); u=(math.cos(a),math.sin(a)); v=(-u[1],u[0]); H0=(x+near[0],near[1]); at=lambda d,k:(H0[0]+u[0]*d+v[0]*k,H0[1]+u[1]*d+v[1]*k)
        pad.group([(capsule(at(-3,0),at(10,0),1.,1.),(150,86,48)),([at(9,-3.6),at(9,3.6),at(18,4.6),at(18,-4.6)],(226,232,238))],.9); [pad.line(at(11,k),at(16,k),.8,(120,130,146)) for k in (-1.8,1.8)]; pad.fill(ell(*H0,2.6,2.4),(252,190,104))
    if hold: w,yy=hold; pad.group([([(x-w/2,yy),(x+w/2,yy),(x+w/2-3,yy+3.4),(x-w/2+3,yy+3.4)],(232,236,240))],1.0)
CW,CH,OX,OY=84,94,42,84
def sheet(poses,name,kind,cap='red'):
    W,Hh=CW*4,CH*((len(poses)+3)//4); big=Image.new('RGB',(W,Hh),MAG)
    for i,p in enumerate(poses): pad=Pad(CW,CH,OX,OY); cook(pad,kind,**{'cap':cap,**p}); big.paste(shrink(pad.im),((i%4)*CW,(i//4)*CH))
    big.save(f'{name}-1x.png'); big=big.resize((W*5,Hh*5),Image.NEAREST); big.save(f'{name}.png'); return big
