"""Every piece of Stack Shack in one picture: atlas.png (colours), relief.png (which way each pixel faces, outer edge, own glow) and atlas.json.
A painted sheet is used as soon as it exists. Until then its guide stands in."""
import sys, os, json
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; REPO=HERE+'../../'
import numpy as np; from PIL import Image, ImageDraw; from scipy import ndimage as nd
import sheet as S
from snapshack import scene, finish
LOOK=REPO+'docs/look/stack-shack/'; OUT=REPO+'stack/art/'; CACHE=HERE+'cache/'; os.makedirs(CACHE,exist_ok=True); os.makedirs(OUT,exist_ok=True)
pieces={}     # name -> (RGBA image, anchor x, anchor y, options)
def add(name,im,ax,ay,**o):
    a=np.asarray(im)[...,3]>0; ys,xs=np.where(a); assert len(ys),name; b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    if 'code' in o: o['code']=o['code'][b[1]:b[3],b[0]:b[2]]
    pieces[name]=(im.crop(b),ax-b[0],ay-b[1],o)
def pick(folder,name):      # painted if it's there
    p=LOOK+folder+'/painted-'+name+'.png'; g=LOOK+folder+'/guide-'+name+'.png'; return (p,True) if os.path.exists(p) else (g,False)
def frames(folder,name,cols,rows,cw,ch,ox,oy,k=44,many=(),keep=False,t=120,dark=78):
    path,done=pick(folder,name); key=f'{CACHE}{folder.replace("/","_")}-{name}-{int(done)}-{int(os.path.getmtime(path))}.npy'
    if os.path.exists(key): return np.load(key,allow_pickle=True).tolist(),done
    F=S.read(path,cols,rows,cw,ch,ox,oy,many=many,t=t); F,pal=S.clean(F,k,keep_all=keep,dark=dark); R=[(f['i'],f['part'],S.image(f,pal),float(f['ax']),float(f['ay'])) for f in F]; np.save(key,np.array(R,dtype=object),allow_pickle=True); return R,done
def layer(folder,name,k=88,**o):
    path,done=pick(folder,name); key=f'{CACHE}{folder.replace("/","_")}-{name}-{int(done)}-{int(os.path.getmtime(path))}.png'
    if not os.path.exists(key): finish(*scene(path),k,**o).save(key)
    return Image.open(key).convert('RGBA'),done
# ---------- which way every pixel faces: each patch between ink lines is a small pillow, the whole piece a big one
def relief(im,code=None,big=12.,flat=False):
    a=np.pad(np.asarray(im).astype(float),((2,2),(2,2),(0,0))); al=a[...,3]>0; lum=a[...,:3].mean(2); ink=al&(lum<46); nx=np.zeros(al.shape); ny=nx.copy()
    def dome(m,R0,amp,blur): d=nd.distance_transform_edt(m); R=max(1.,min(d.max(),R0)); h=np.sqrt(np.clip(1-(1-np.minimum(d/R,1))**2,0,1))*R*amp; h=nd.gaussian_filter(h,blur); gy,gx=np.gradient(h); return gx,gy
    if not flat:
        l,n=nd.label(al&~ink); gx,gy=dome(al&~ink,7.,.9,.8); nx,ny=-gx,-gy; gx,gy=dome(al,big,1.,1.6); nx,ny=nx*.55-gx*.75,ny*.55-gy*.75
    s=nd.gaussian_filter(al.astype(float),1.3); gy,gx=np.gradient(s); g=np.hypot(gx,gy)+1e-6; out=nd.binary_dilation(~al)&al&ink; nx[out],ny[out]=(-gx/g)[out],(-gy/g)[out]; m=np.hypot(nx,ny); f=np.where(m>.98,.98/np.maximum(m,1e-6),1); q=lambda v:(np.round(v*f*10)/10*127+128).clip(0,255)
    r=np.dstack([q(nx),q(ny),out*255,np.full(al.shape,255.)])
    if code is not None: g=np.pad(code,2); r[...,2]=np.where(g>0,g,r[...,2])
    r[~al]=0; return Image.fromarray(r[2:-2,2:-2].round().astype(np.uint8))
def recolour(im,fn): a=np.asarray(im).astype(float).copy(); m=a[...,3]>0; a[m,:3]=fn(a[m,:3]).clip(0,255); return Image.fromarray(a.round().astype(np.uint8))
def hsv(c): mx,mn=c.max(1),c.min(1); d=mx-mn+1e-6; h=np.where(mx==c[:,0],(c[:,1]-c[:,2])/d%6,np.where(mx==c[:,1],(c[:,2]-c[:,0])/d+2,(c[:,0]-c[:,1])/d+4))/6; return h,d/(mx+1e-6),mx
# ---------- the same picture turned, without ragged edges: enlarge eight times along the outlines, turn, take the commonest colour
def turned(im,ax,ay,deg):
    a=np.asarray(im).copy(); a[a[...,3]==0]=0; cols,idx=np.unique(a.reshape(-1,4),axis=0,return_inverse=True); g=np.pad(idx.reshape(a.shape[:2]),2,constant_values=int(np.where((cols==0).all(1))[0][0])); empty=int(np.where((cols==0).all(1))[0][0]); ax+=2; ay+=2
    for _ in range(3):
        p=np.pad(g,1,mode='edge'); A,D,P,C,B=p[:-2,1:-1],p[1:-1,:-2],p[1:-1,1:-1],p[1:-1,2:],p[2:,1:-1]; e=np.empty((g.shape[0]*2,g.shape[1]*2),g.dtype); ok=(A!=B)&(C!=D)
        e[::2,::2]=np.where(ok&(A==D),D,P); e[::2,1::2]=np.where(ok&(A==C),C,P); e[1::2,::2]=np.where(ok&(D==B),D,P); e[1::2,1::2]=np.where(ok&(B==C),C,P); g=e
    R=int(np.hypot(*a.shape[:2])/2+max(abs(ax-2-a.shape[1]/2),abs(ay-2-a.shape[0]/2)))+3; n=2*R*8; t=np.deg2rad(deg); y,x=np.mgrid[:n,:n]; dx=(x+.5)/8-R; dy=(y+.5)/8-R; sx=((np.cos(t)*dx+np.sin(t)*dy+ax)*8).astype(int); sy=((-np.sin(t)*dx+np.cos(t)*dy+ay)*8).astype(int)
    inside=(sx>=0)&(sy>=0)&(sx<g.shape[1])&(sy<g.shape[0]); r=np.where(inside,g[np.clip(sy,0,g.shape[0]-1),np.clip(sx,0,g.shape[1]-1)],empty); b=r.reshape(2*R,8,2*R,8).transpose(0,2,1,3).reshape(2*R,2*R,64); k=len(cols); cnt=np.zeros((2*R,2*R,k),np.int16)
    for i in range(64): np.add.at(cnt,(np.arange(2*R)[:,None],np.arange(2*R)[None],b[...,i]),1)
    cover=64-cnt[...,empty]; cnt[...,empty]=-1; best=cnt.argmax(2); o=cols[best].astype(np.uint8); o[cover<32]=0; return Image.fromarray(o),R,R
# ---------- the cast
FOX=dict(run=['run%d'%i for i in range(8)],carry=['carry%d'%i for i in range(8)],stand=['stand0','stand1','stand2','stand3','hold0','hold1','hold2','hold3'],jump=['crouch','rise','float','fall','holdCrouch','holdRise','holdFloat','holdFall'],acts=['windup','let','reach','bend','catch','tip0','tip1','shock'],fun=['cheer0','cheer1','sad0','sad1','slip','sit','clap','point'],work=['flip0','flip1','flip2','steady0','steady1','present','phew','wait'])
def cloths(sheet):          # where the guide has the scarf and where the mouth, for every pose: how far each spot is from them
    g=np.asarray(Image.open(LOOK+'fox/guide-'+sheet+'.png').convert('RGB'))[2::5,2::5].astype(int); near=lambda c:nd.distance_transform_edt(~c) if c.any() else np.full(c.shape,99.); o=[]
    for i in range(8):
        c=g[i//4*94:i//4*94+94,i%4*84:i%4*84+84]; is_=lambda *C:np.any([np.abs(c-np.array(k)).sum(2)<9 for k in C],0); o.append((near(is_((214,52,48),(150,28,36))),near(is_((150,34,46),(240,120,120)))))
    return o
def kerchief(im,target,ax,ay,far):      # the red cloth becomes another colour, the mouth stays red. The guide knows which is which
    a=np.asarray(im).astype(float).copy(); m=a[...,3]>0; h=np.zeros(m.shape); q=h.copy(); v=h.copy(); h[m],q[m],v[m]=hsv(a[m,:3]); red=m&((h<.035)|(h>.955))&(q>.55)&(v>40); l,n=nd.label(red); y,x=np.indices(m.shape); y=(y-round(ay)+84).clip(0,93); x=(x-round(ax)+42).clip(0,83); S_,M_=far[0][y,x],far[1][y,x]
    red&=np.isin(l,[i for i in range(1,n+1) if np.median(S_[l==i])<=3 and np.median(S_[l==i])<np.median(M_[l==i])])
    k=(v/232.)[...,None]; o=np.array(target)[None,None]*k; a[red,:3]=o[red].clip(0,255); return Image.fromarray(a.round().astype(np.uint8))
def fur(tone):              # warm orange fur turned into another fox's coat
    def f(c):
        h,s,v=hsv(c); m=(h>.045)&(h<.125)&(s>.38)&(v>60); o=c.copy(); o[m]=(tone(c,s,v))[m]; return o
    return f
def cast():
    for sheet,names in FOX.items():
        R,done=frames('fox',sheet,4,2,84,94,42,84); far=cloths(sheet)
        for i,part,im,ax,ay in R:
            for k,c in enumerate(((0,0,0),(92,182,78),(66,132,226))): add(f'fox{k}/'+names[i],kerchief(im,c,ax,ay,far[i]) if k else im,ax,ay)     # same fur, only the scarf changes
    G=['lizard','armadillo','vulture','rabbit','snake','owl']; M=['wait','blink','cross','storm','happy','open','chew','hop']
    for s in range(3):
        for i,part,im,ax,ay in frames('guests','guests-%d'%(s+1),4,4,84,75,44,69)[0]: add(f'{G[2*s+i//8]}/{M[i%8]}',im,ax,ay)
    for i,part,im,ax,ay in frames('things','bird',4,2,84,75,42,66)[0]: add('bird/'+['stand','look','run0','run1','run2','run3','peck','gulp'][i],im,ax,ay)
    P=['stove','drum','drumDown','picks','net','plates','balloon','baby0','baby1','baby2','baby3','bird']
    for i,part,im,ax,ay in frames('things','props',4,3,84,75,42,66,keep=True)[0]:
        if P[i]!='bird': add(P[i],im,ax,ay)
def arrows():               # the golden arrow of the jump button also shows beginners where to go next, up and down
    im=pieces['ui/icon/jump'][0]; add('ui/arrowUp',im,im.width/2,0); add('ui/arrowDown',im.transpose(Image.FLIP_TOP_BOTTOM),im.width/2,im.height)
def food():
    import pickle, gzip; F,pal=pickle.load(gzip.open(HERE+'food.pkl.gz')); N=[f['name'] for f in F]
    for f in F:
        n=f['name']; im=S.image(f,pal)
        if n.startswith('splat'): k,p=n.rsplit('-',1); a=np.asarray(im)[...,3]>0; big=a.sum()>120; add(('splat/' if big else 'drop/')+k[6:]+('' if big else p),im,f['ax'] if big else im.width/2,f['ay'] if big else im.height/2)
        elif n.startswith('bits'): k,p=n[5:].rsplit('-',1); add(f'bit/{k}{p}',im,im.width//2,im.height//2)
        else:
            add('food/'+n,im,f['ax'],f['ay'])
            if n!='plate':
                for k in range(1,16): add(f'food/{n}~{k}',*turned(im,im.width/2,im.height/2,k*22.5))
# ---------- the place
def place():
    im,_=layer('place','shack'); a=np.asarray(im).copy(); orig=a.copy(); X0,Y0=92,6
    # behind the cloth roof: the boards simply go on
    path,done=pick('place','cloth'); cl,_=layer('place','cloth'); c=np.asarray(cl); m=c[...,3]>0; l,n=nd.label(m,np.ones((3,3))); sizes=np.bincount(l.ravel()); parts=[i for i in np.argsort(sizes)[::-1] if i and sizes[i]>12]
    O=nd.find_objects(l); boxes=[O[i-1] for i in parts]
    for x in range(244-X0,430-X0):
        for y in range(28-Y0,106-Y0):
            if x+X0<353: src=orig[(112-Y0)+(y%23),x] if x+X0<297 else orig[(95-Y0)+(y%8),min(x,349-X0)]; inside=y+Y0>38+(x+X0-244)*.115+5*np.sin((x+X0-244)/184*np.pi)+1; a[y,x]=src if inside else 0
            elif x+X0<420: a[y,x]=0
    for i,(x0,y0,x1,y1) in enumerate([(350,64,367,83),(380,72,397,90),(410,75,427,94),(439,75,456,94),(469,70,486,89)]):
        p=a[y0:y1,x0:x1].copy(); L=p[...,:3].astype(int); rope=(np.arange(y1-y0)[:,None]<3)&(L.sum(2)>330); beam=np.zeros(rope.shape,bool)
        yy,xx=np.mgrid[:y1-y0,:x1-x0]; far=np.hypot(xx-(x1-x0-1)/2,(yy-(y1-y0)/2-.5)*.92)>(9.2 if i else 8.5); cap=(np.abs(xx-(x1-x0-1)/2)<4.6); keep=(p[...,3]>0)&~rope&(~far|cap); q=p.copy(); q[~keep]=0
        body=keep&(L.sum(2)>190)&(np.abs(yy-(y1-y0)/2)<7); add(f'lantern{i}',Image.fromarray(q),(x1-x0)//2,0,code=np.where(body,64,0)); hole=a[y0:y1,x0:x1]
        if i: hole[keep]=0
        else:
            for y,x in zip(*np.where(keep)):
                k=next((k for k in range(1,26) if y0+y+k<a.shape[0] and x0+x-k>=0 and not (0<=x-k<x1-x0 and 0<=y+k<y1-y0 and keep[y+k,x-k])),1); src=a[y0+y+k,x0+x-k]; hole[y,x]=src if x+y0+y-64+350-350>8+(y*0) and src[3] and (x0+x)+(y0+y)<430 and (x0+x)+(y0+y)>419 else 0
    x0,y0,x1,y1=113,87,129,120; p=a[y0:y1,x0:x1].copy(); L=p[...,:3].astype(int); yy,xx=np.mgrid[:y1-y0,:x1-x0]; gold=((L[...,0]-L[...,2])>70)&(L.sum(2)>270); keep=nd.binary_fill_holes(nd.binary_closing(np.pad(gold,4),iterations=2))[4:-4,4:-4]|gold; keep|=(np.abs(xx-7.5)<6)&(yy>14)&(yy<28); keep=nd.binary_dilation(keep)&((yy>5)|(np.abs(xx-8)<3.5)); q=p.copy(); q[~keep]=0; glass=(xx>3)&(xx<12)&(yy>16)&(yy<27)&keep&~gold
    add('lamp',Image.fromarray(q),(x1-x0)//2,0,code=np.where(glass,128,0)); boards=a[122:122+y1-y0,x0:x1].copy(); a[y0:y1,x0:x1]=np.where(keep[...,None],boards,a[y0:y1,x0:x1])
    add('shack',Image.fromarray(a),-X0,-Y0)
    for i,b in zip(parts,boxes):
        w=b[1].stop-b[1].start; piece=c[b].copy(); piece[~(l[b]==i)]=0; im=Image.fromarray(piece); y,x=b[0].start+Y0,b[1].start+X0
        if w>150: add('cloth',im,-x,-y)
        elif w>40:
            for k in range(8): add(f'wheel{k}',*turned(im,im.width/2,im.height/2,k*5.625))
        elif 'hook' not in pieces and piece.shape[0]>12: add('hook',im,im.width//2,im.height)
def wider(im,n):       # n more columns, each a copy of its neighbour, spread over the inside
    a=np.asarray(im); w=a.shape[1]; at=[round(5+(w-10)*(k+.5)/n) for k in range(n)]; return Image.fromarray(np.insert(a,at,a[:,at],axis=1))
def tortoise():             # not a repaint: cut out of the picture the owner picked, see turtle.py
    import turtle_ as T
    for n,(im,ax,ay) in T.pieces().items(): add(n,im,ax,ay)
def land():
    from ranges import strips
    for n,(im,base) in strips(layer).items(): pieces['range/'+n]=(im,0,base,dict(flat=True))
    path,done=pick('place','things'); T=['cactus0','cactus1','cactus2','arch','balance','palm0','palm1','rock0','rock1','rock2','rock3','bush0','bush1','bush2','barrel0','barrel1','barrel2','ribs','skull','tree','signpost','flowers0','flowers1','pot','rock4']
    im,_=layer('place','things'); a=np.asarray(im); l,n=nd.label(nd.binary_dilation(a[...,3]>0,iterations=2)); O=[(s,i+1) for i,s in enumerate(nd.find_objects(l)) if (a[...,3][l==i+1]>0).sum()>40]; rows=[[],[],[]]
    for s,i in O: rows[0 if s[0].stop<150 else 1 if s[0].stop<250 else 2].append((s,i))
    got=[]
    for r in rows: r.sort(key=lambda t:t[0][1].start); got+=r
    # the five ribs may be one piece or five
    ribs=[t for t in rows[2] if t[0][1].stop<140]; rest=[t for t in rows[2] if t[0][1].stop>=140]; order=rows[0]+rows[1]+[ribs]+rest
    for name,t in zip(T,order):
        L=t if isinstance(t,list) else [t]; m=np.isin(l,[i for _,i in L]); p=a.copy(); p[~m]=0; ys,xs=np.where(p[...,3]>0); b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1); q=Image.fromarray(p).crop(b); add('land/'+name,q,q.width//2,q.height)
    im,_=layer('place','clouds',k=20,dark=0); a=np.asarray(im); l,n=nd.label(a[...,3]>0,np.ones((3,3))); C=[(s,i+1) for i,s in enumerate(nd.find_objects(l)) if (l[s]==i+1).sum()>120]; C.sort(key=lambda t:-(l[t[0]]==t[1]).sum())
    for k,(s,i) in enumerate(C[:13]): p=a[s].copy(); p[l[s]!=i]=0; c=p[...,:3].astype(int); odd=(c.min(2)<140)|((np.minimum(c[...,0],c[...,2])-c[...,1])>20); p[odd]=0; q=Image.fromarray(p); pieces[f'cloud/{k}']=(q,q.width//2,q.height,dict(flat=True))
    import sand; key=CACHE+'floor-%d.npy'%os.path.getmtime(LOOK+'place/painted-floor.png')
    if not os.path.exists(key): np.save(key,sand.floor())
    f=np.load(key); base,marks,med=sand.apart(f); H=192; rows=[int(40+k/(H-1)*300) for k in range(H)]; pieces['sand']=(Image.fromarray(base[rows].astype(np.uint8)),0,0,dict(flat=True)); W=f.shape[1]; M=[]
    for x,y,im,n in marks:
        if x<=1 or x+im.width>=W-2 or y+im.height>=f.shape[0]-1 or n<22: continue
        M.append((y+im.height*.6,im,n))
    M.sort(key=lambda m:m[0]); M=[m for i,m in enumerate(M) if m[2]>120 or i%3==0]
    for i,(y,im,n) in enumerate(M): pieces[f'mark/{i}']=(im,im.width//2,im.height//2,dict(flat=True,row=round((y-40)/300*(H-1))))
    print(len(M),'marks on the sand')
# ---------- small things drawn here: the moving rope and the speech bubble
def signs():
    R=np.zeros((4,48,4),np.uint8); C=[(20,16,18),(236,204,150),(206,160,104),(20,16,18)]
    for y in range(4):
        for x in range(48): R[y,x]=(*(C[y] if y in (0,3) else [(246,218,164),(222,178,118),(168,112,70),(206,160,104)][(x+(2-y))%4]),255)
    pieces['rope']=(Image.fromarray(R),0,1,dict(flat=True))
    W=54; ink=(38,24,26); paper=(255,247,226); dim=(236,216,184); low=(214,186,152)
    def rounded(h,r=7,tail=0):
        im=Image.new('RGBA',(W,h+tail)); d=ImageDraw.Draw(im); d.rounded_rectangle((0,0,W-1,h-1),r,fill=ink); d.rounded_rectangle((1,1,W-2,h-2),r-1,fill=dim); d.rounded_rectangle((1,1,W-3,h-3),r-1,fill=paper); return im,d
    im,d=rounded(40); top=im.crop((0,0,W,9)); side=im.crop((0,16,W,17)); im,d=rounded(40,tail=8); d.polygon([(22,37),(32,37),(28,47),(26,47)],fill=ink); d.polygon([(24,36),(30,36),(28,44),(27,44)],fill=dim); d.polygon([(24,36),(28,36),(27,43)],fill=paper); foot=im.crop((0,32,W,48))
    pieces['bubble/top']=(top,27,9,dict(flat=True)); pieces['bubble/side']=(side,27,0,dict(flat=True)); pieces['bubble/foot']=(foot,27,0,dict(flat=True))
    # The order bubble has a thin inset track. The renderer crops the fill to
    # the remaining wait, keeping both highlight and shadow one pixel deep.
    track=Image.new('RGBA',(44,5))
    ImageDraw.Draw(track).rounded_rectangle((0,0,43,4),1,fill=(78,43,32))
    pieces['bubble/track']=(track,22,0,dict(flat=True))
    for name,colour in [('green',(99,186,67)),('yellow',(255,187,39)),('red',(235,64,42))]:
        fill=Image.new('RGBA',(42,3),colour)
        draw=ImageDraw.Draw(fill)
        draw.line((0,0,41,0),fill=tuple(min(255,c+40) for c in colour))
        draw.line((0,2,41,2),fill=tuple(int(c*.75) for c in colour))
        pieces['bubble/'+name]=(fill,21,0,dict(flat=True))
def ui():
    for sheet,rects in (('signs','signs.json'),('bits','bits.json'),('serve','serve.json')):
        im,done=layer('ui',sheet,k=72); a=np.asarray(im).copy(); R=json.load(open(HERE+rects)); l,n=nd.label(a[...,3]>0,np.ones((3,3))); owner={}
        # Each loose bit belongs to the box its middle lies in.
        for i,b in enumerate(nd.find_objects(l)):
            cy,cx=(b[0].start+b[0].stop)/2,(b[1].start+b[1].stop)/2; best=min(R,key=lambda n:max(0,R[n][0]-cx,cx-R[n][0]-R[n][2])+max(0,R[n][1]-cy,cy-R[n][1]-R[n][3])); owner.setdefault(best,[]).append(i+1)
        for name,ids in owner.items():
            x,y,w,h=R[name]; m=np.isin(l,ids); p=a.copy(); p[~m]=0; q=Image.fromarray(p); glow=None
            if name in ('title','play','again','friends','share','day','copied') or name.startswith('digit'): c=p[...,:3].astype(int); glow=np.where(m&(c.min(2)>150)&(c.sum(2)>560),64,0)
            if name.startswith('burst'): glow=np.where(m,192,0)
            o=dict(flat=True); 
            if glow is not None: o['code']=glow
            if name=='weed':
                b=q.getbbox(); r=q.crop(b)
                for k in range(16): t,tx,ty=turned(r,r.width/2,r.height/2,k*22.5); add(f'weed{k}',t,tx,ty)
            elif name.startswith('shelf'): add('ui/'+name,q,x,y,**o)
            elif name.startswith(('gauge','needle','hand','medal','paw','poof','burst','dust','steam','coin','heart','cross','sweat','bang','note','love','spark','you','icon/','button/')): add('ui/'+name,q,x+w//2,y+h//2,**o)
            elif name.startswith('flame'): add('ui/'+name,q,x+w//2,y+h,code=np.where(m,192,0))
            else: add('ui/'+name,q,x,y,**o)
def small():
    G={'0':'.###.|##.##|##.##|##.##|##.##|##.##|.###.','1':'..##.|.###.|..##.|..##.|..##.|..##.|.####','2':'####.|...##|...##|.###.|##...|##...|#####','3':'####.|...##|...##|.###.|...##|...##|####.','4':'##.##|##.##|##.##|#####|...##|...##|...##','5':'#####|##...|##...|####.|...##|...##|####.','6':'.###.|##...|##...|####.|##.##|##.##|.###.','7':'#####|...##|...##|..##.|..##.|.##..|.##..','8':'.###.|##.##|##.##|.###.|##.##|##.##|.###.','9':'.###.|##.##|##.##|.####|...##|...##|.###.','+':'.....|..#..|..#..|#####|..#..|..#..|.....'}
    for ch,rows in G.items():
        rows=rows.split('|'); a=np.zeros((10,7),int)
        for y,r in enumerate(rows):
            for x,v in enumerate(r): a[y+1,x+1]=v=='#'
        ink=nd.binary_dilation(a>0,np.ones((3,3))); low=np.roll(a,1,0)>0; ink|=nd.binary_dilation(low,np.ones((3,3))); o=np.zeros((10,7,4),np.uint8); o[ink]=(24,15,18,255); o[low&(a==0)]=(196,132,76,255); o[a>0]=(255,238,200,255); add('num/'+ch,Image.fromarray(o),0,0,flat=True)
    src=open(HERE+'words.py').read(); W={}; exec(src,W)
    for n,t in dict(rule='STACK IT LIKE THE PICTURE.',share='SHARE THE LINK OR SCAN.',copied='LINK COPIED.',finding='FINDING YOUR FRIEND...',full='THIS KITCHEN IS FULL.',lost='FRIEND NOT FOUND.',feed='FEED ME!',best='BEST DAY',new='NEW').items(): im=Image.fromarray(W['text'](t),'RGBA'); add('line/'+n,im,im.width//2,0,flat=True)
    import signs as SG
    t=Image.fromarray(W['text']('STACK IT LIKE THE PICTURE.',(255,240,206),(255,214,150)),'RGBA'); p=SG.Pad(t.width+14,24); SG.ropes(p,(24,t.width-10),0,9); SG.plank(p,0,7,t.width+14,24,1); q=p.small(); q.alpha_composite(t,(8,11)); add('ui/rule',q,q.width//2,0,flat=True)
    for n in ('key-move','key-jump','key-bite','pad-move','pad-jump','pad-bite'): im=Image.open(REPO+'game/art/ui/'+n+'.png').convert('RGBA'); add('ui/'+n,im,im.width//2,im.height//2,flat=True)
def moon():
    N=8; r=14; y,x=np.mgrid[:2*r*N,:2*r*N]; u=(x+.5)/N-r; v=(y+.5)/N-r; d=np.hypot(u,v); m=np.zeros(d.shape,int); m[d<r]=1; m[(d<r)&(np.hypot(u+3.4,v+3.8)>r-1.2)]=2
    for a,b,q in ((-4,-5,4.2),(-1,-7,3),(3,-4,3.3),(-6,0,2.8),(5,2,2.2),(-2,2,2.1)): m[(d<r)&(np.hypot(u-a,(v-b)*1.12)<q)&(m==1)]=3
    for a,b,q in ((1,7.5,2.2),(-6,6,1.7),(7.5,-3,1.5),(4.5,7,1.2)): e=np.hypot(u-a,v-b); m[(e<q)&(d<r-.6)]=4; m[(e<q)&(np.hypot(u-a-.7,v-b-.7)<q-.35)&(d<r-.6)]=1
    b=m.reshape(2*r,N,2*r,N).transpose(0,2,1,3).reshape(2*r,2*r,N*N); C=[(0,0,0,0),(247,243,222,255),(206,206,214,255),(204,208,214,255),(186,190,204,255)]; o=np.zeros((2*r,2*r,4),np.uint8)
    for j in range(2*r):
        for i in range(2*r): c=np.bincount(b[j,i],minlength=5); o[j,i]=C[c[1:].argmax()+1] if c[0]<32 else C[0]
    pieces['moon']=(Image.fromarray(o),r,r,dict(flat=True))
def close():                # everything the close-up needs, two or three times as big. Until a sheet is painted, the small piece is enlarged
    from big import twice, thrice; import bigguides as G
    have=lambda n: os.path.exists(LOOK+f'big/painted-{n}.png')
    def grow(n,k,to): im,ax,ay,o=pieces[n]; add(to,(thrice if k==3 else twice)(im),ax*k+k//2,ay*k)
    for sheet,names,cols,ch,oy in (('foods-1',G.FOODS1,3,66,58),('foods-2',G.FOODS2,2,82,72)):
        if have(sheet):
            for i,part,im,ax,ay in frames('big',sheet,cols,-(-len(names)//cols),190,ch,95,oy,k=80)[0]:
                if i<len(names): add('big/'+names[i],im,ax,ay)
        else:
            for n in names: grow('food/'+n,3,'big/'+n)
        for n in names: grow('food/'+n,2,'mid/'+n)
    # Give the repaired onion its own palette so the other foods keep theirs.
    if have('onion'):
        for _,_,im,ax,ay in frames('big','onion',1,1,190,66,95,58,k=16)[0]:
            add('big/onion',im,ax,ay)
    for g in G.GUESTS:
        if have('guest-'+g):
            for i,part,im,ax,ay in frames('big','guest-'+g,3,3,160,152,80,144,k=64)[0]:
                if i<len(G.MOODS): add(f'mid/{g}/{G.MOODS[i]}',im,ax,ay)
        else:
            for m in G.MOODS: grow(f'{g}/{m}',2,f'mid/{g}/{m}')
    for sheet,names in G.FOXES.items():
        done={i:(im,ax,ay) for i,part,im,ax,ay in frames('big','fox-'+sheet,3,3,160,160,80,146,k=64)[0]} if have('fox-'+sheet) else {}
        for i,n in enumerate(names):
            for k,c in enumerate((None,(92,182,78),(66,132,226))):
                if i not in done: grow(f'fox{k}/{n}',2,f'mid/fox{k}/{n}'); continue
                im,ax,ay=done[i]
                if k:       # red cloth where the small fox has his scarf
                    A_,B_=[np.asarray(twice(pieces[f'fox{q}/{n}'][0])).astype(int) for q in (0,1)]; sx,sy=pieces[f'fox0/{n}'][1]*2+1,pieces[f'fox0/{n}'][2]*2; near=nd.distance_transform_edt(~(np.abs(A_-B_).sum(2)>0)); a=np.asarray(im).astype(float).copy(); m=a[...,3]>0; h=np.zeros(m.shape); q=h.copy(); v=h.copy(); h[m],q[m],v[m]=hsv(a[m,:3]); red=m&((h<.035)|(h>.95))&(q>.5)&(v>40)
                    y,x=np.indices(m.shape); yy=(y-round(ay)+round(sy)).clip(0,near.shape[0]-1); xx=(x-round(ax)+round(sx)).clip(0,near.shape[1]-1); red&=near[yy,xx]<=4; a[red,:3]=(np.array(c)[None]*(v[red]/232.)[:,None]).clip(0,255); im=Image.fromarray(a.round().astype(np.uint8))
                add(f'mid/fox{k}/{n}',im,ax,ay)
    for n,to in (('ui/gauge','gauge'),('ui/needle','needle'),('ui/icon/flip','icon/flip'),('ui/cross','cross'),('ui/bang','bang'),('food/pick','pick'),*[(f'ui/medal/{a}-{b}',f'medal/{a}-{b}') for a in ('time','fire','tower') for b in ('gold','silver','bronze')],*[(f'bird/{b}',f'bird/{b}') for b in ('stand','look','run0','run1','run2','run3','peck')]): grow(n,2,'mid/'+to)
    K=json.load(open(HERE+'big-kitchen.json')); im,done=layer('big','kitchen',k=72); a=np.asarray(im)
    for n,(x,y,w,h) in K.items():
        q=Image.fromarray(a[y:y+h,x:x+w])
        if n=='ticket':
            q=np.asarray(q); m=q[:,w//2,3]>0; t0=int(np.argmax(m)); q=q[t0:]; H_=q.shape[0]
            for part,r in (('top',q[:24]),('row',q[H_//2:H_//2+1]),('end',q[-10:])): pieces['big/ticket-'+part]=(Image.fromarray(r),0,0,dict(flat=True))
            continue
        add('big/'+n,q,*((w//2,h//2) if n.startswith('sign') else (w//2,h) if n=='stove' else (0,0)),**({} if n in ('stove','bowl') else dict(flat=True)))
def dot():                  # the dotted line under food that hangs at a finger
    im=np.zeros((4,4,4),np.uint8); im[:]=(38,20,28,255); im[1:3,1:3]=(255,240,200,255); im[0,0]=im[0,3]=im[3,0]=im[3,3]=0; add('ui/drop',Image.fromarray(im),2,2,flat=True)
    t=np.zeros((9,7,4),np.uint8)
    for y in range(9):
        w=min(y,8-y)+1; t[y,:min(7,w+2)]=(38,20,28,255); t[y,1:min(6,w+1)]=(226,66,52,255) if 0<y<8 else (38,20,28,255)
    add('ui/tick',Image.fromarray(t),0,4,flat=True)
def loading():              # a burger that grows while the pictures arrive, nine steps side by side
    order=[('plate',5),('heel',9),('patty',10),('cheese',3),('lettuce',5),('tomato',6),('onion',5),('pickle',4),('crown',0)]; W,H=72,70; o=Image.new('RGBA',(9*W,H))
    for k in range(9):
        y=H-2
        for n,h in order[:k+1]: im,ax,ay=pieces['food/'+n][:3]; o.alpha_composite(im,(int(k*W+W//2-ax),int(y-ay))); y-=h
    o.save(OUT+'loading.png',optimize=True)
def build():
    cast(); food(); place(); tortoise(); land(); signs(); moon(); ui(); small(); arrows(); dot(); loading(); close()
    # tall ones first, onto shelves
    W=2048; order=sorted(pieces,key=lambda n:(-pieces[n][0].height,-pieces[n][0].width)); shelves=[]; at={}
    for n in order:
        w,h=pieces[n][0].size; w+=2; h+=2
        for s in shelves:
            if s[2]+w<=W and h<=s[1]: at[n]=(s[2],s[0]); s[2]+=w; break
        else: y=shelves[-1][0]+shelves[-1][1] if shelves else 0; shelves.append([y,h,w]); at[n]=(0,y)
    H=shelves[-1][0]+shelves[-1][1]; H=-(-H//4)*4; A=Image.new('RGBA',(W,H)); R=Image.new('RGBA',(W,H)); J={}
    for n,(im,ax,ay,o) in pieces.items():
        x,y=at[n]; A.paste(im,(x,y)); R.paste(relief(im,code=o.get('code'),flat=o.get('flat',False)),(x,y)); J[n]=[x,y,im.width,im.height,int(round(ax)),int(round(ay))]+([o['row']] if 'row' in o else [])
    A.save(OUT+'atlas.png',optimize=True); R.save(OUT+'relief.png',optimize=True)
    open(OUT+'atlas.json','w').write('{\n'+',\n'.join(f'  {json.dumps(k)}: {json.dumps(J[k])}' for k in sorted(J))+'\n}\n'); print(len(J),'pieces',(W,H),os.path.getsize(OUT+'atlas.png')//1024,'KB +',os.path.getsize(OUT+'relief.png')//1024,'KB')
if __name__=='__main__': build()
