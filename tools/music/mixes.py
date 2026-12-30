from song import *
def sunset():
    u,b,w,m,p,r=T(),T(),None,T(),T(),T()
    strum=[(0,'d',1.),(1,'d',.72),(1.5,'u',.62),(2.5,'u',.80),(3,'d',.78),(3.5,'u',.6)]
    for bar in range(BARS):
        for x,way,v in strum:
            c=UKE[chord(bar,x)[3]]; order=range(4) if way=='d' else range(3,0,-1); t=at(bar,x)+hum(.004)
            for k,i in enumerate(order): u.add(t+k*(.011 if way=='d' else .008),P(c[i],.95,.42 if way=='d' else .55,.55,.14),v*(.9 if i else .8)*(1+hum(.05)),-.38+.05*i)
        for x in (.5,2): n=int(.035*SR); u.add(at(bar,x)+hum(.004),bp(rng.normal(0,1,n),900,4200)*np.exp(-np.arange(n)/SR*110),.30 if x==2 else .16,-.35)
        # two-feel bass that walks to the next chord
        c=chord(bar,0); c2=chord(bar,2); nxt=chord((bar+1)%BARS,0)
        for x,note,d,v in ((0,c[4],1.3,1.),(1.5,c[4]+(7 if c[4]<42 else -5),.45,.55),(2,c2[4] if c2[1]==2 else c[4]+(7 if c[4]<42 else -5),1.2,.86),(3.5,nxt[4]+(-1 if nxt[4]>c2[4] else 1)*(1 if abs(nxt[4]-c2[4])>1 else 0),.42,.6)): b.add(at(bar,x)+hum(.004),upright(note,d*B),v,-.04)
        # hands on a box, a shaker and finger snaps
        for x,v in ((0,1.),(1.5,.45),(2.5,.62)): p.add(at(bar,x)+hum(.003),kick(62,.35,.24),v*.62,0)
        for x in (1,3): p.add(at(bar,x)+hum(.004),snap(),.42 if bar>=8 else .3,.22)
        for k in range(16): p.add(at(bar,k/4)+(.012 if k%2 else 0)+hum(.003),shaker(.075 if k%4 else .1),(.30 if k%4==2 else .20 if k%2==0 else .10)*(1 if bar>=8 else .7),.42)
        if bar%8==7: 
            for k,x in enumerate((3,3.25,3.5,3.75)): p.add(at(bar,x),rim(),.18+.05*k,-.2)
    # wooden bars answer the tune, then play along with it in the last eight
    for o in (0,8,24):
        for bar,ns in ((1,((3.5,'E6'),)),(3,()),(7,())):
            for x,n in ns: m.add(at(o+bar,x),bars(N(n)),.4,.35)
    for bar in range(8,16):
        c=sorted(set(UKE[chord(bar,0)[3]])); 
        for k,x in enumerate((.5,1.25,2.5,3.25)): cc=sorted(set(UKE[chord(bar,x)[3]])); m.add(at(bar,x)+hum(.003),bars(cc[(k*2+1)%len(cc)]+12),.30,.36)
    for s,d,n in MEL:
        if s>=96: m.add(at(0,s)+hum(.003),bars(n),.42,.3); m.add(at(0,s)+hum(.003),bars(n-12),.28,.34)
    # a little pier organ underneath the middle
    for bar in range(16,24):
        c=chord(bar,0); 
        for n in sorted(set(UKE[c[3]]))[:3]: r.add(at(bar)+.01,reed(n,3.8*B),.20,-.12)
        for k in range(8): cc=sorted(set(UKE[c[3]]))+[UKE[c[3]][1]+12]; m.add(at(bar,k/2)+hum(.003),bars(cc[[0,2,1,3,2,1,3,2][k]%len(cc)]+12),.26,.38)
    w=whistled(MEL,.62); harm=[(s,d,n-(3 if (n%12) in (0,2,5,7,11) and False else 0)) for s,d,n in MEL if 32<=s<64]
    dry=u.b*.50+b.b*.62+w*.62+m.b*.62+p.b*.80+r.b*.7
    wet=room(u.b*.18+w*.40+m.b*.30+p.b*.14+r.b*.3,1.3,3800)
    return dict(uke=u.b*.5,bass=b.b*.62,whistle=w*.62,wood=m.b*.62,hands=p.b*.8,reed=r.b*.7,room=wet*.9)
def night():
    k,s,h,b,a,p,l=[T() for _ in range(7)]
    for bar in range(BARS):
        big=bar%8!=7
        for x in range(4): k.add(at(bar,x),kick(50,.7,.3),1.,0)
        if not big: k.add(at(bar,3.5),kick(50,.6,.25),.8,0)
        for x in (1,3): s.add(at(bar,x),clap(),.9,.05); s.add(at(bar,x),snare(205,.35,.2),.35,0)
        for x in range(16): h.add(at(bar,x/4),hat(.028),(.42 if x%4==2 else .26 if x%2==0 else .15),.25)
        for x in (.5,1.5,2.5,3.5): h.add(at(bar,x),hat(.11,6400),.34,-.18)
        if bar%8==7:
            for i,x in enumerate((3,3.25,3.5,3.75)): s.add(at(bar,x),tom((215,185,155,130)[i],.3),.55,(-.4,-.15,.15,.4)[i])
        for x in range(8):                              # rolling octave bass, louder off the beat
            c=chord(bar,x/2); n=c[4]; n=n+12 if x%2 else n; b.add(at(bar,x/2),pulse(n,.36*B,620 if x%2 else 480),.9,0)
        for j in range(16):                             # glittering sixteenths
            c=chord(bar,j/4); cc=sorted(set(UKE[c[3]])); cc=cc+[cc[0]+12,cc[1]+12]; pat=[0,2,4,2,1,3,4,3,0,2,3,4,2,3,1,2] if bar%2==0 else [4,3,2,1,3,2,1,0,4,3,2,3,1,2,3,4]
            a.add(at(bar,j/4),stab(cc[pat[j]%len(cc)]+(12 if 16<=bar<24 else 0),.13,1500+900*np.sin(bar/BARS*2*np.pi)),(.62 if j%4==0 else .44),(-.45 if j%2 else .45))
    for bar,x,d,c,lo,_ in CH:
        for i,n in enumerate(sorted(set(UKE[c]))): p.add(at(bar,x),padv(n,d*B*.97),.42,(-.5,.5,-.2,.3)[i%4])
    # neon lead: a saw that slides, with the whistle just behind it
    f=[(s_,d,n-12) for s_,d,n in MEL]; tr=T(); mel=sorted(f); i=0
    while i<len(mel):
        s0=int(mel[i][0]//8*8); ph=[q for q in mel[i:] if q[0]<s0+8]; i+=len(ph); o=ph[0][0]; end=max(q[0]+q[1] for q in ph)-o; n=int((end+1)*B*SR); fr=np.zeros(n); am=np.zeros(n)
        for q,d,m_ in ph: i0,i1=int((q-o)*B*SR),int((q-o+d)*B*SR); fr[i0:]=hz(m_); t=np.arange(i1-i0)/SR; Ls=(i1-i0)/SR; am[i0:i1]=np.minimum(1,t/.008)*np.minimum(1,(Ls-t)/.03)*(.72+.28*np.exp(-t*7))
        fr[fr==0]=hz(ph[0][2]); fr=sg.sosfiltfilt(sg.butter(1,26/(SR/2),output='sos'),fr); t=np.arange(n)/SR; fr*=1+.006*np.sin(2*np.pi*5.6*t); y=osc(fr*1.004,n,'saw',harm=24)+osc(fr*.996,n,'saw',.4,harm=24)+.7*osc(fr*2,n,'square',.2,harm=12); tr.add(at(0,o),lp(y,3400)*am*.42,1.,0)
    l=tr.b; w=whistled(MEL,.5); d=duck(LEN)[:,None]
    lead=echo(l*.52+w*.22,.75*B,.40,.30); pad=chorus(p.b*.30)*d; arp=echo(a.b*.36,.75*B,.42,.34)*(1-(1-d)*.6); bass=b.b*.50*(1-(1-d)*.8)
    wet=room(lead*.25+s.b*.22+pad*.3+arp*.22,2.0,5200)*.8
    return dict(kick=k.b*.70,clap=s.b*.55,hats=h.b*.55,bass=bass,arp=arp,pad=pad,lead=lead,room=wet)
def storm():
    k,s,c_,b,g,o,q=[T() for _ in range(7)]
    for bar in range(BARS):
        fill=bar%8==7; half=bar%8==3
        for x in ((0,.75,2,2.5) if bar%2==0 else (0,1.5,2,2.75)): k.add(at(bar,x),kick(55,1.,.26),1. if x in (0,2) else .72,0)
        if not fill:
            for x,v in ((.5,.34),(1,1.),(1.5,.55),(1.75,.42),(3,1.),(3.5,.38)): s.add(at(bar,x)+hum(.002),snare(188,.85,.22),v,.05)
        else:                                           # a roll round all the toms
            for i in range(16): x=i/4; s.add(at(bar,x),tom((230,230,195,195,165,165,138,138,115,115,138,138,165,195,115,100)[i],.36),(.95 if i%2==0 else .6),(-.55+i*.07)); 
            for i in range(8): s.add(at(bar,2+i/4),snare(188,.8,.2),.25+.09*i,.05)
        for i in range(8): c_.add(at(bar,i/2)+hum(.002),hat(.05 if i%2 else .035,6000),(.62 if i%2==0 else .42),-.3)
        for i in range(16): q.add(at(bar,i/4)+hum(.002),tom((108,92)[(i//2)%2],.2),(.30 if i%4==0 else .13),(-.3,.3)[i%2])
        if bar%8==0: c_.add(at(bar),crash(),.62,.35)
        if half: c_.add(at(bar,2),crash(1.4),.34,-.4)
        for x in range(8):                              # driving picked bass
            ch=chord(bar,x/2); n=ch[5]; n=n-12 if n>44 else n; walk=(x==7 and not fill); nx=chord((bar+1)%BARS,0)[5]; nx=nx-12 if nx>44 else nx
            if walk: n=nx+(1 if nx<n else -1 if nx>n else 0)
            y=pulse(n+(12 if x in (3,6) else 0),.40*B,900,.03); b.add(at(bar,x/2)+hum(.002),np.tanh(y*1.9)*.7,1. if x%2==0 else .82,0)
        for x in (.5,1.5,2.5,3.5):                      # chopped second guitar
            ch=UKE[chord(bar,x)[3]]
            for i,n in enumerate(sorted(set(ch))): o.add(at(bar,x)+i*.004,twang(n,.12,1.),.34,.5)
        ch=chord(bar,0)
        for bb,x,d,cn,lo,st in [z for z in CH if z[0]==bar]:
            for n in sorted(set(UKE[cn]))+[st+(12 if st<48 else 0)]: o.add(at(bb,x),organ(n,d*B*.96)*(1 if n>55 else .6),.13,-.45)
    # the tune on a wet surf guitar, every long note picked sixteen to the bar
    for st,d,n in MEL:
        steps=max(1,int(round(d*4))) if d>.5 else 1
        for i in range(steps):
            last=i==steps-1; L=(.26 if not last else .5)*B/1 if steps>1 else d*B; hop=B/4
            g.add(at(0,st)+i*hop+hum(.0015),twang(n-12,max(.16,L),1.),(1. if i==0 else .78 if i%2==0 else .62),-.08)
        if 64<=st<96: g.add(at(0,st),twang(n,d*B,.8),.32,.2)
    gt=g.b; trem=(.78+.22*np.sin(2*np.pi*np.arange(len(gt))/SR*(2/B)))[:,None]
    boing=spring(gt*.7+o.b*.25)
    wet=room(s.b*.28+gt*.18+q.b*.1,1.5,4200)*.7
    return dict(kick=k.b*.70,snare=s.b*.60,ride=c_.b*.55,toms=q.b*.62,bass=b.b*.56,guitar=gt*.44,spring=boing*.20,organ=o.b*trem*.70,room=wet)
def level(x):                                           # rough loudness the way ears hear it
    y=hp(x,60); y=y+1.0*hp(y,1500)*.58; w=int(.4*SR); c=np.concatenate([[0],np.cumsum((y**2).sum(1))]); i=np.arange(0,len(y)-w,w//4); p=(c[i+w]-c[i])/w; p=p[p>p.max()*1e-3]; g=p[p>p.mean()*.1]; return -.691+10*np.log10(g.mean())
def master(parts,target,trim={}):
    x=sum(v*trim.get(k,1) for k,v in parts.items()); tr=T(); tr.b[:len(x)]=x; y=hp(loop2(tr.b),32); 
    for _ in range(3): y=y*10**((target-level(y))/20); y=np.tanh(y*1.0/.98)*.98 if False else y
    k=lp(np.abs(y).max(1),9); th=np.quantile(k,.55); g=(np.maximum(k,th)/th)**-.38; y=y*g[:,None]; y=y*10**((target-level(y))/20); return limit(y,.90)
def loop2(b): n=round(LEN*SR); y=b.copy(); L=len(y)-n; y[:L]+=y[n:]; return y[:n]
if __name__=='__main__':
    import pickle,time
    which=sys.argv[1]; t=time.time(); parts=dict(sunset=sunset,night=night,storm=storm)[which](); pickle.dump({k:v.astype(np.float32) for k,v in parts.items()},open(f'{which}.pkl','wb')); print(which,'played in',round(time.time()-t,1),'s',{k:round(float(level(loop2(v))),1) for k,v in parts.items()})
