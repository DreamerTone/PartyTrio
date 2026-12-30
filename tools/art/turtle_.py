"""The tortoise, cut straight out of the picture the owner picked (docs/look/stack-shack/3-tortoise-b.png), pixel for pixel.
One pixel of the game is 2.4 pixels of that picture. Positions are in game pixels of the picture; add DX, DY for the world."""
import os, numpy as np; from PIL import Image, ImageDraw; from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; DX,DY=18,19; INK=np.array([18,13,16]); K=2.4
def shrink(a,w,h):         # every game pixel takes the colour most of its area agrees on
    from truepix import oklab
    H,W=a.shape[:2]; lab=oklab(a.reshape(-1,3)).reshape(H,W,3); out=np.zeros((h,w,3),np.uint8); ys=np.linspace(0,H,h+1); xs=np.linspace(0,W,w+1)
    for j in range(h):
        y0,y1=int(ys[j]),max(int(np.ceil(ys[j+1])),int(ys[j])+1)
        for i in range(w): x0,x1=int(xs[i]),max(int(np.ceil(xs[i+1])),int(xs[i])+1); b=lab[y0:y1,x0:x1].reshape(-1,3); c=a[y0:y1,x0:x1].reshape(-1,3); d=((b[:,None]-b[None])**2).sum(2); out[j,i]=c[np.exp(-d/.004).sum(1).argmax()]
    return out
def picture():
    f=HERE+'cache/tortoise.npy'; os.makedirs(HERE+'cache',exist_ok=True)
    if not os.path.exists(f): np.save(f,shrink(np.asarray(Image.open(HERE+'../../docs/look/stack-shack/3-tortoise-b.png').convert('RGB')),640,427))
    return np.load(f)
def region(P): im=Image.new('L',(640*4,427*4)); ImageDraw.Draw(im).polygon([(x/K*4,y/K*4) for x,y in P],fill=255); return np.asarray(im.resize((640,427),Image.BOX))>127
S=picture(); LUM=S.astype(int).sum(2)/3
R,G,Bl=[S[...,i].astype(int) for i in range(3)]; SAND=((R>222)&(G>150)&(Bl>104))|((Bl>R-26)&(LUM>62)&(LUM<150))|((LUM>150)&(R-Bl<62))    # sand, the bluish shadow on it, dust
def cut(P,inside=3,out=2):  # the rough line is right to a few pixels; only sand close to it is taken away
    r=region(P); core=nd.binary_erosion(r,iterations=inside); wide=nd.binary_dilation(r,iterations=out); band=wide&~core; bg=band&SAND; seed=bg&(nd.binary_dilation(~wide,iterations=2)); l,n=nd.label(bg); bad=np.isin(l,np.unique(l[seed]))&bg; m=wide&~bad; m=nd.binary_opening(m,np.ones((2,2)))|core; l,n=nd.label(m); m=l==l[core].max(); return nd.binary_fill_holes(m)
def edge(a,m):              # a closed dark outline
    o=np.zeros((427,640,4),np.uint8); o[m,:3]=a[m]; o[m,3]=255; e=m&(nd.binary_dilation(~m)); o[e&(o[...,:3].astype(int).sum(2)<330)]=(*INK,255); return o
FRONT=[(275,968),(271,948),(282,933),(292,915),(300,900),(303,885),(312,870),(322,852),(335,838),(345,820),(355,808),(362,795),(378,785),(398,777),(420,768),(445,760),(480,757),(505,762),(522,777),(516,810),(506,836),(480,862),(458,884),(438,905),(424,925),(421,950),(418,970)]
HIND=[(1172,966),(1171,945),(1180,922),(1170,918),(1160,905),(1143,893),(1140,880),(1130,880),(1122,864),(1110,856),(1098,843),(1085,828),(1090,810),(1108,795),(1125,785),(1150,778),(1195,780),(1215,800),(1238,815),(1250,832),(1262,842),(1268,856),(1280,864),(1290,885),(1300,900),(1308,920),(1309,938),(1303,955),(1296,967)]
HEAD=[(78,700),(84,675),(100,660),(130,650),(165,641),(185,639),(200,645),(212,655),(225,660),(240,672),(250,684),(262,716),(276,752),(270,775),(262,796),(240,812),(205,821),(195,811),(160,795),(120,782),(105,765),(103,753),(90,749),(80,735)]
BODY=[(300,620),(292,700),(276,750),(268,776),(258,798),(238,814),(204,822),(192,812),(200,832),(236,846),(262,854),(276,862),(300,869),(316,874),(420,884),(500,886),(560,894),(660,893),(760,891),(860,881),(960,877),(1040,877),(1098,868),(1124,866),(1200,860),(1255,845),(1290,832),(1302,817),(1330,802),(1352,796),(1357,780),(1342,752),(1330,730),(1312,712),(1302,700),(1300,690),(1310,650),(1322,622)]
FARF=[(509,872),(510,882),(522,904),(538,924),(557,940),(559,958),(610,959),(622,944),(650,924),(654,896),(648,872)]; FARH=[(866,872),(866,896),(857,912),(846,932),(841,958),(938,959),(962,957),(966,924),(986,900),(998,872)]
JOINT=(108,318); xy=lambda P:[(x/K,y/K) for x,y in P]
def leg(P):
    m=cut(P); foot=np.where(m)[0].max(); y=np.arange(427)[:,None]; m|=nd.binary_erosion(region(P))&(y>foot-9); return edge(S,m)
def poly(a,P,c): im=Image.fromarray(a); ImageDraw.Draw(im).polygon([(round(x),round(y)) for x,y in P],fill=(*c,255)); return np.array(im)
def line(a,P,c=INK,w=1): im=Image.fromarray(a); ImageDraw.Draw(im).line([(round(x),round(y)) for x,y in P],fill=(*map(int,c),255),width=w,joint='curve'); return np.array(im)
def spin(a,deg,at=JOINT):   # turned around one point, clean edges
    from pack import turned
    im=Image.fromarray(a); b=im.getbbox(); t,ax,ay=turned(im.crop(b),at[0]-b[0],at[1]-b[1],deg); o=Image.new('RGBA',(640,427)); o.paste(t,(at[0]-ax,at[1]-ay),t); return np.array(o)
def skin(a,box,src):        # covers a box with skin from somewhere else on the head
    x0,y0,x1,y1=box; w,h=x1-x0,y1-y0; m=np.zeros((h,w),bool); yy,xx=np.mgrid[:h,:w]; m=((xx-w/2+.5)/(w/2))**2+((yy-h/2+.5)/(h/2))**2<1; p=a[src[1]:src[1]+h,src[0]:src[0]+w].copy(); q=a[y0:y1,x0:x1]; m&=(p[...,3]>0)&(q[...,3]>0); q[m]=p[m]; return a
HINGE=(83,292); LIPS=[(103,753),(116,742),(128,733),(148,724),(165,720),(184,712),(200,702)]
def head(kind):
    a=edge(S,cut(HEAD)); eye=(68,272,86,289); jaw=dict(open=40,wide=34,yuck=16,hungry=12,scared=14).get(kind,0); tilt=dict(open=34,wide=8,hungry=-4,yuck=-6,chew=4).get(kind,0)
    if kind in ('shut','chew','yuck'):
        a=skin(a,(66,271,88,291),(52,281)); C=dict(shut=[(70,282),(74,285),(79,285),(84,281)],chew=[(70,285),(74,280),(79,280),(84,285)],yuck=[(71,276),(82,281),(71,287)])[kind]; a=line(a,C,w=2)
    if kind=='away': q=a[272:289,68:86].copy(); a[272:289,68:86]=q[:,::-1]
    if kind in ('scared','wide'): a=poly(a,[(77+9*np.cos(t),280+9.4*np.sin(t)) for t in np.linspace(0,6.283,24)],INK); a=poly(a,[(77+7.4*np.cos(t),280+7.8*np.sin(t)) for t in np.linspace(0,6.283,24)],(255,252,240)); a=poly(a,[(79+3*np.cos(t),279+3.4*np.sin(t)) for t in np.linspace(0,6.283,16)],(70,34,18)); a[277,80]=(255,255,255,255)
    if kind=='cross': a=line(a,[(66,276),(76,274),(87,268)],w=3)
    if kind in ('chew','cross'):   # lips closed, one long line
        for x in range(44,72): a=skin(a,(x,298,x+4,313),(x,316 if x>52 else 286)) if a[300,x,3] else a
        a=line(a,[(44,309),(52,308),(62,303),(73,299),(82,293)] if kind=='chew' else [(44,307),(54,304),(66,304),(78,300)],w=1)
    if kind=='chew': cx,cy=62,302; e=lambda r,s:[(cx+r*np.cos(t),cy+s*np.sin(t)) for t in np.linspace(0,6.283,26)]; a=poly(a,e(12,9.6),(96,68,46)); a=poly(a,e(11,8.6),(204,164,108)); a=skin(a,(52,294,73,311),(80,300)); a=poly(a,[(x-3,y-3) for x,y in e(4.6,2.6)],(236,200,142))
    if jaw:
        lip=xy(LIPS); up=np.zeros((427,640),bool); im=Image.new('L',(640,427)); ImageDraw.Draw(im).polygon([(x,y) for x,y in lip]+[(200,282),(200,200),(0,200),(0,316)],fill=255); up=np.asarray(im)>0; U=a.copy(); U[~up]=0; L=a.copy(); L[up&(np.arange(640)[None]<HINGE[0]+2)]=0
        # what used to be the tongue is painted over, the inside of the mouth comes back between the jaws
        red=(L[...,0]>L[...,1]*1.75)&(L[...,3]>0)&(np.arange(640)[None]<76); L[red]=0; U=spin(U,jaw*.72,HINGE); L=spin(L,-jaw*.28,HINGE); t=np.deg2rad(jaw*.72); r=np.deg2rad(-jaw*.28); turn=lambda P,t:[(HINGE[0]+(x-HINGE[0])*np.cos(t)-(y-HINGE[1])*np.sin(t),HINGE[1]+(x-HINGE[0])*np.sin(t)+(y-HINGE[1])*np.cos(t)) for x,y in P]
        A,Bt=turn(lip[1:],t),turn([(46,316)]+[(x,y+4) for x,y in lip[1:]],r); m=np.zeros((427,640,4),np.uint8); m=poly(m,A+Bt[::-1],(20,10,14)); m=poly(m,[(x*.94+HINGE[0]*.06,y*.94+HINGE[1]*.06) for x,y in A+Bt[::-1]],(112,30,38)); T=[(.62*x+.38*HINGE[0]-(6 if kind=='yuck' else 0),.66*y+.34*HINGE[1]+(5 if kind=='yuck' else 1)) for x,y in Bt]; mid=T[len(T)//3]; g=[(mid[0]+(13 if kind=='yuck' else 10)*np.cos(q)*np.cos(r)-4.4*np.sin(q)*np.sin(r)*-1,mid[1]+(13 if kind=='yuck' else 10)*np.cos(q)*np.sin(-r)*-1+4.4*np.sin(q)) for q in np.linspace(0,6.283,24)]; m=poly(m,g,(222,108,104))
        o=Image.fromarray(m); 
        for q in (L,U): q=Image.fromarray(q); o.paste(q,(0,0),q)
        a=np.array(o); al=a[...,3]>0; hole=nd.binary_fill_holes(al)&~al; a[hole]=(112,30,38,255)
        if kind=='hungry': x,y=[int(v) for v in Bt[0]]; a=poly(a,[(x+3,y+2),(x+6,y+9),(x+4,y+12),(x+1,y+9)],(150,214,236)); a[y+7,x+3]=(240,252,255,255)
    if tilt: a=spin(a,tilt)
    al=a[...,3]>0; e=nd.binary_dilation(al,np.array([[0,1,0],[1,1,1],[0,1,0]]))&~al; low=a[...,:3].astype(int).sum(2); rim=al&nd.binary_dilation(~al)&(low>330); a[rim]=(*INK,255); return a
def body():
    m=cut(BODY); a=edge(S,m); legs=nd.binary_dilation(cut(FRONT)|cut(HIND),iterations=1)&m; strip=S[353:366,262:372]; low=legs&(np.arange(427)[:,None]>354); a[low]=0; legs&=~low; yy,xx=np.where(legs); a[yy,xx,:3]=(strip[(yy*1)%13,(xx*1)%110]*.72).astype(np.uint8); return a
def like(im,ref):           # the same skin colours as the head
    from truepix import oklab; from sheet import inv
    a=np.asarray(im).copy(); m=(a[...,3]>0)&(a[...,:3].astype(int).sum(2)>150); r=ref[(ref[...,3]>0)&(ref[...,:3].astype(int).sum(2)>150)][:,:3]; p,q=oklab(a[m][:,:3][None])[0],oklab(r[None])[0]; a[m,:3]=inv((p-p.mean(0))/p.std(0)*q.std(0)+q.mean(0)).round().clip(0,255); return Image.fromarray(a)
def pieces():
    o={}
    def put(n,a,ax,ay): im=Image.fromarray(a); b=im.getbbox(); o[n]=(im.crop(b),ax-b[0],ay-b[1])
    put('body',body(),-DX,-DY)
    for n,P in (('front',FRONT),('hind',HIND),('farFront',FARF),('farHind',FARH)):
        a=leg(P); ys,xs=np.where(a[...,3]>0); f=ys.max(); fx=xs[ys>f-6]
        if n[:3]=='far':        # they go on upwards behind the belly
            t=ys.min()+8; a[t-18:t]=a[t:t+18][::-1]; a[t-18:t,:,:3]=(a[t-18:t,:,:3]*.8).astype(np.uint8)
        put('leg/'+n,a,int(round((fx.min()+fx.max())/2)),f)
    for n in ('calm','shut','open','chew','yuck','away','hungry','scared'): put('head/'+n,head(n),*JOINT)
    # At night: the same head, turned round, on a neck that goes straight up.
    ref=head('calm'); ref=np.where((np.arange(640)>80)[None,:,None],ref,0)
    from PIL import ImageOps
    N=Image.open(HERE+'../../docs/look/stack-shack/tortoise/neck.png'); BE=Image.open(HERE+'../../docs/look/stack-shack/tortoise/bend.png'); N,BE=like(N,ref),like(BE,ref); o['neck']=(N,N.width//2,0); o['bend']=(BE,0,0)
    for n,k in (('hungry','hungry'),('wide','wide'),('chew','chew'),('cross','cross')):
        h=ImageOps.mirror(Image.fromarray(head(k))); b=h.getbbox(); h=h.crop(b); jx=640-1-JOINT[0]-b[0]; jy=JOINT[1]-b[1]; W=h.width+30; c=Image.new('RGBA',(W,h.height+34)); nx=jx+15-16; tile=N.crop((0,0,N.width,60)); c.paste(tile,(nx,h.height+34-60),tile); q=np.array(c); top=h.height+34-60; q[top:top+10]=0; c=Image.fromarray(q); c.paste(h,(15,0),h); o['face/'+n]=(c.crop(c.getbbox()),nx+N.width//2-c.getbbox()[0],h.height+34-c.getbbox()[1])
    return o
if __name__=='__main__':
    P=pieces(); o=Image.new('RGB',(1500,1000),(110,150,170)); x=y=h=0
    for n,(im,ax,ay) in P.items():
        q=im.resize((im.width*2,im.height*2),0)
        if x+q.width>1500: x=0; y+=h+8; h=0
        o.paste(q,(x,y),q); x+=q.width+10; h=max(h,q.height)
    o.save('/tmp/cuts.png'); print({n:(v[0].size,v[1],v[2]) for n,v in P.items()})
