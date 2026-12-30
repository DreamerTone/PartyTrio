# Stack Shack: 64 seconds, 32 bars at 120, three ways that run together. The tortoise steps on beat 1 and 3.
# Day: nylon guitar, upright bass, wood blocks and a whistle. Night: a campfire, claps, box drum, wooden bars. Storm: twang, toms and strings.
import sys, os, functools; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE+'/..')
from synth import *
BPM=120; B=60/BPM; BARS=32; LEN=BARS*4*B
src=open(HERE+'/../song.py').read(); exec(src[src.index('memo=functools.lru_cache(None)'):].replace('BPM)','BPM)'))    # the instruments of the first game
GTR=dict(Am=(45,52,57,60,64),G=(43,50,55,59,62),F=(41,48,53,57,60),E7=(40,47,52,56,62),C=(48,52,55,60,64),Dm=(50,57,62,65,69),Em=(40,47,52,55,59))
A=['Am','G','F','E7','Am','C',('Dm','E7'),'Am']; A2=A[:-1]+[('Am','G')]; BB=['C','G','Am','Em','F','C','Dm','E7']; CH=A+A2+BB+A
def chord(bar,x): c=CH[bar%BARS]; return c if isinstance(c,str) else c[int(x>=2)]
def at(bar,x=0): return (bar*4+x)*B
N=midi
def M(bar,*n): return [(bar*4+a,d,N(p)) for a,d,p in n]
HOOK=M(0,(.5,.45,'E5'),(1,.95,'A5'),(2,.45,'C6'),(2.5,.45,'B5'),(3,.95,'A5'))+M(1,(0,1.4,'B5'),(1.5,.45,'A5'),(2,1.7,'G5'))+M(2,(.5,.45,'F5'),(1,.95,'A5'),(2,.45,'C6'),(2.5,.45,'B5'),(3,.95,'A5'))+M(3,(0,1.4,'G#5'),(1.5,.45,'A5'),(2,1.7,'B5'))+M(4,(.5,.45,'E5'),(1,.95,'A5'),(2,.45,'C6'),(2.5,.45,'D6'),(3,.95,'E6'))+M(5,(0,1.4,'E6'),(1.5,.45,'D6'),(2,1.7,'C6'))+M(6,(0,.95,'D6'),(1,.45,'C6'),(1.5,.45,'A5'),(2,.95,'B5'),(3,.95,'G#5'))
END=M(7,(0,2.6,'A5')); END2=M(7,(0,1.4,'A5'),(2,.45,'G5'),(2.5,.45,'A5'),(3,.9,'B5'))
BR=M(0,(0,.95,'G5'),(1,.95,'C6'),(2,1.8,'E6'))+M(1,(0,1.4,'D6'),(1.5,.45,'E6'),(2,.95,'D6'),(3,.95,'B5'))+M(2,(0,1.4,'C6'),(1.5,.45,'B5'),(2,1.8,'A5'))+M(3,(0,.95,'G5'),(1,.45,'A5'),(1.5,.45,'B5'),(2,1.7,'E5'))+M(4,(0,.95,'A5'),(1,.95,'C6'),(2,1.8,'F6'))+M(5,(0,1.4,'E6'),(1.5,.45,'D6'),(2,.95,'C6'),(3,.95,'G5'))+M(6,(0,.95,'D6'),(1,.45,'F6'),(1.5,.45,'E6'),(2,.95,'D6'),(3,.95,'C6'))+M(7,(0,2.4,'B5'),(3,.45,'B5'),(3.5,.45,'G#5'))
sh=lambda mel,b: [(s+b*4,d,m) for s,d,m in mel]; MEL=sorted(HOOK+END+sh(HOOK+END2,8)+sh(BR,16)+sh(HOOK+END,24))
@functools.lru_cache(None)
def block(f): n=int(.09*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.71*t))*np.exp(-t*62)*.6
@functools.lru_cache(None)
def harp(m,w,dur=.42):      # jaw harp: one low string, the mouth makes the tune
    n=int(dur*SR); t=np.arange(n)/SR; x=osc(hz(m),n,'saw',harm=40)*np.exp(-t*5.5); f=500+w*1500*np.abs(np.sin(np.pi*np.minimum(1,t/dur*1.2))); y=np.zeros(n); k=256
    for i in range(0,n-k,k//2): a,b=max(220,f[i]*.82),f[i]*1.2; seg=x[max(0,i-900):i+k]; y[i:i+k]+=bp(seg,a,b)[-k:]*np.hanning(k)
    return y*2.2
@functools.lru_cache(None)
def slapbox(deep): n=int(.2*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*(58+60*np.exp(-t*40))*t)*np.exp(-t*15)*1.1+.12*lp(rng.normal(0,1,n),700)*np.exp(-t*50)) if deep else (.35*np.sin(2*np.pi*182*t)*np.exp(-t*34)+.8*bp(rng.normal(0,1,n),900,5200)*np.exp(-t*42))
@functools.lru_cache(None)
def strings(m,dur,tr=0): n=int((dur+.4)*SR); t=np.arange(n)/SR; f=hz(m); x=sum(osc(f*2**(c/1200)*(1+.003*np.sin(2*np.pi*5.2*t+c)),n,'saw',p,harm=22) for c,p in ((-7,.1),(5,.6))); y=lp(x,2300)*env(n,.09 if not tr else .02,1,.9,.13,dur)*.32; return y*(.62+.38*np.sign(np.sin(2*np.pi*8*t))*0+ (.38*np.abs(np.sin(np.pi*8*t)) if tr else .38))
def strum(tr,t,c,v,down=True,bright=.45,p=-.32): S=GTR[c][1:] if down else GTR[c][:1:-1]; [tr.add(t+k*.012,P(n+(12 if n<50 else 0),.8,bright,.5,.15),v*(1-.08*k),p+.04*k) for k,n in enumerate(S)]
def bassline(tr,bar,long=False):
    r0,r2=GTR[chord(bar,0)][0],GTR[chord(bar,2)][0]; nx=GTR[chord(bar+1,0)][0]; low=lambda n: n-12 if n>45 else n
    r0,r2,nx=low(r0),low(r2),low(nx); fifth=r2+7 if r2+7<=47 else r2-5; tr.add(at(bar)+hum(.003),upright(r0,1.5*B),1.,-.03); tr.add(at(bar,2)+hum(.003),upright(fifth if r2==r0 else r2,(1.6 if long else 1.1)*B),.84,-.03)
    if not long: tr.add(at(bar,3.5)+hum(.003),upright(nx+(1 if nx<r2 else -1) if abs(nx-r2)>1 else nx,.42*B),.55,-.03)
def day():
    g,b,p,m,j,r=[T() for _ in range(6)]
    for bar in range(BARS):
        for x in (0,2): c=chord(bar,x); g.add(at(bar,x)+hum(.003),P(GTR[c][0 if x==0 else 1],1.0,.4,.9,.2),.95,-.3)
        for x,v,d in ((1,.62,1),(1.5,.34,0),(3,.62,1),(3.5,.4,0)): strum(g,at(bar,x)+hum(.004),chord(bar,x),v,d)
        bassline(b,bar)
        for x,f,v in ((0,620,.62),(1.5,930,.22),(2,520,.62),(3.5,930,.26)): p.add(at(bar,x)+hum(.002),block(f),v,-.2 if x<2 else .2)
        for k in range(8): p.add(at(bar,k/2)+hum(.003),shaker(.1 if k%2 else .07),(.34 if k%2 else .2),.4)
        if bar>=8: [p.add(at(bar,x)+hum(.004),clap(),.24 if bar<16 or bar>=24 else .15,.12) for x in (1,3)]
        if bar%8==7: [p.add(at(bar,3+i/6),block(1240),.12+.03*i,.3) for i in range(6)]
        if bar%4==1 or bar%8==7: [j.add(at(bar,x),harp(33,w),.55,.25) for x,w in ((2.5,.35),(3,.8),(3.5,.5))]
        if bar in (1,3,5,9,11,13,25,27,29): c=[n for n in GTR[chord(bar,3)] if n>50]; [m.add(at(bar,x)+hum(.003),bars(c[i%len(c)]+12),.34,.34) for i,x in enumerate((2.5,3,3.5))]
        if 16<=bar<24:
            for n in GTR[chord(bar,0)][2:5]: r.add(at(bar)+.01,reed(n+12,3.8*B),.17,.18)
            for k in range(8): c=GTR[chord(bar,k/2)][1:]; m.add(at(bar,k/2)+hum(.003),bars(c[[0,2,1,3,2,3,1,2][k]]+12),.24,.36)
    for s,d,n in MEL:
        if s>=96: m.add(at(0,s)+hum(.003),bars(n-12),.34,.32)
    w=whistled(MEL,.62); wet=room(g.b*.2+w*.42+m.b*.32+p.b*.2+j.b*.3+r.b*.3,1.5,3600)
    return dict(whistle=w,guitar=g.b,bass=b.b,hands=p.b,wood=m.b,harp=j.b,reed=r.b,room=wet)
def night():
    g,b,p,m,s,l=[T() for _ in range(6)]
    for bar in range(BARS):
        for k in range(8): c=GTR[chord(bar,k/2)]; g.add(at(bar,k/2)+hum(.004),P(c[[0,2,3,4,1,3,4,2][k]]+(12 if k else 0),1.3,.34,1.0,.2),.8 if k in (0,4) else .56,-.34)
        bassline(b,bar,True)
        for x,d,v in ((0,1,.9),(1,0,.6),(1.75,1,.4),(2,1,.75),(3,0,.7),(3.5,0,.28)): p.add(at(bar,x)+hum(.003),slapbox(d),v,-.05)
        for x,v in ((.5,.15),(1,.34),(2.5,.15),(3,.34),(3.25,.12)): 
            if bar>=4: p.add(at(bar,x)+hum(.005),clap(),v,.3); p.add(at(bar,x)+.013+hum(.005),clap(),v*.6,-.35)
        for k in range(16): p.add(at(bar,k/4)+hum(.003),shaker(.05),.13 if k%4==2 else .07,.45)
        for i,n in enumerate(GTR[chord(bar,0)][2:5]): s.add(at(bar),strings(n,3.9*B if isinstance(CH[bar],str) else 1.95*B),.3,(-.4,0,.4)[i])
        if not isinstance(CH[bar],str): [s.add(at(bar,2),strings(n,1.95*B),.3,(-.4,0,.4)[i]) for i,n in enumerate(GTR[chord(bar,2)][2:5])]
        if 16<=bar<24 or bar%4==3: [m.add(at(bar,k/2)+hum(.003),bars(GTR[chord(bar,k/2)][[1,3,2,4,3,4,2,3][k]]+24),.2,.36) for k in range(8)]
    for q,d,n in MEL: l.add(at(0,q)+.006,reed(n-12,d*B),.6,.05); m.add(at(0,q)+hum(.003),bars(n),.22,.2)
    w=whistled(MEL,.4); lead=echo(l.b,.75*B,.36,.22,2200); wet=room(g.b*.3+lead*.3+m.b*.45+p.b*.28+s.b*.4+w*.5,2.3,3400)
    return dict(lead=lead,whistle=w,guitar=g.b,bass=b.b,box=p.b,wood=m.b,strings=s.b,room=wet)
def storm():
    g,b,k,s,l,r=[T() for _ in range(6)]
    for bar in range(BARS):
        for x,v in ((0,1.),(1.5,.6),(2,.95),(3.25,.5)): k.add(at(bar,x),kick(52,.8,.3),v,0)
        for x,v in ((1,.8),(3,.85),(3.75,.3)): k.add(at(bar,x)+hum(.002),snare(178,.7,.2),v,.05)
        for i in range(16):       # galloping toms
            if i%4!=1: k.add(at(bar,i/4)+hum(.002),tom((96,96,118,118)[i//4],.25),.42 if i%4==0 else .25,(-.3,-.1,.1,.3)[i//4])
        if bar%8==7: [k.add(at(bar,2+i/4),tom((220,190,165,140,120,105,92,80)[i],.36),.8,-.5+i*.14) for i in range(8)]
        if bar%8==0: k.add(at(bar),crash(),.42,.2)
        for i in range(8): c=GTR[chord(bar,i/2)]; low=c[0]-12 if c[0]>45 else c[0]; b.add(at(bar,i/2)+hum(.002),upright(low if i%4!=3 else low+7,.42*B),1. if i%2==0 else .66,-.02)
        for x,v,d in ((.5,.42,1),(1,.7,1),(1.5,.4,0),(2.5,.42,1),(3,.7,1),(3.5,.42,0)): strum(g,at(bar,x)+hum(.003),chord(bar,x),v,d,.6)
        for h in ((0,2) if not isinstance(CH[bar],str) else (0,)):
            for i,n in enumerate(GTR[chord(bar,h)][2:5]): s.add(at(bar,h),strings(n+12,(2 if not isinstance(CH[bar],str) else 4)*B*.98,1),.32,(-.5,.1,.5)[i])
    for q,d,n in MEL: l.add(at(0,q)+hum(.003),twang(n-12,min(2.6,d*B+.35),1.15),.95,-.05); r.add(at(0,q)+hum(.003),bars(n+12),.12,.35)
    lead=l.b+spring(l.b)*.25; w=whistled(MEL,.34); wet=room(lead*.25+s.b*.4+k.b*.12+g.b*.2+w*.5+r.b*.5,1.9,4200)
    return dict(lead=lead,whistle=w,guitar=g.b,bass=b.b,drums=k.b,strings=s.b,bells=r.b,room=wet)
SEAT=dict(day=dict(whistle=-16.8,guitar=-18.6,bass=-18.4,hands=-22.5,wood=-24,harp=-27,reed=-27,room=-26),
 night=dict(lead=-19,whistle=-22.5,guitar=-18.8,bass=-18.6,box=-20,wood=-24.5,strings=-26,room=-24.5),
 storm=dict(lead=-16.4,whistle=-23,guitar=-22.5,bass=-18.8,drums=-17.4,strings=-22.5,bells=-30,room=-26))
LOUD=dict(day=-17.,night=-17.,storm=-15.6)
def master(which,parts):
    ms=open(HERE+'/../mixes.py').read(); G=dict(globals()); exec(ms[ms.index('def level'):ms.index('def loop2')],G); level=G['level']; n=round(LEN*SR); out=0
    for k,v in parts.items(): y=v.copy(); y[:len(y)-n]+=y[n:]; y=y[:n]; out=out+y*10**((SEAT[which][k]-level(y))/20)
    y=hp(np.vstack([out,out]),30)[n:]; e=np.abs(np.vstack([y,y])).max(1); e=lp(e,7)[n:]; th=np.quantile(e,.6); y=y*((np.maximum(e,th)/th)**-.34)[:,None]
    for _ in range(4): y=y*10**((LOUD[which]-level(y))/20); y=limit(y,.88)
    f,q=sg.welch(y.mean(1),SR,nperseg=16384); v=[10*np.log10(q[(f>=a)&(f<2*a)].sum()+1e-12) for a in (31,62,125,250,500,1000,2000,4000,8000)]; print(f'{which:6s} {len(y)/SR:.3f}s level {level(y):.1f} peak {np.abs(y).max():.2f} octaves from 31 Hz',' '.join(f'{a-max(v):.0f}' for a in v),'seam %.4f'%np.abs(y[0]-y[-1]).max()); return y
if __name__=='__main__':
    from scipy.io import wavfile; os.makedirs(HERE+'/out',exist_ok=True)
    for w in (sys.argv[1:] or ['day','night','storm']): y=master(w,dict(day=day,night=night,storm=storm)[w]()); wavfile.write(f'{HERE}/out/{w}.wav',SR,(y*32767).astype(np.int16))
