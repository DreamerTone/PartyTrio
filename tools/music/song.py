# Fry Fight: one minute, 32 bars at 128, three ways. Sunset: ukulele and a whistle. Night: neon synths. Storm: surf rock.
import numpy as np, sys, functools
from synth import *
BPM=128; B=60/BPM; BARS=32; LEN=BARS*4*B
# chords on a real ukulele (string order G C E A), and the bass note for the bright and the stormy version
UKE=dict(C=(67,60,64,72),E7=(68,62,64,71),F=(69,60,65,69),Fm=(68,60,65,72),A7=(67,61,64,69),Dm7=(69,62,65,72),G7=(67,62,65,71),Am=(69,60,64,69),Am7=(67,60,64,69),D7=(69,62,66,72))
ROOT=dict(C=36,E7=40,F=41,Fm=41,A7=45,Dm7=38,G7=43,Am=45,Am7=45,D7=38)
# (bar, beat, beats, chord, bass by day, bass in the storm)
A=[(0,0,4,'C',36,45),(1,0,4,'E7',40,44),(2,0,4,'F',41,41),(3,0,4,'Fm',41,38),(4,0,4,'C',36,45),(5,0,4,'A7',45,45),(6,0,2,'Dm7',38,38),(6,2,2,'G7',43,43),(7,0,4,'C',36,45)]
A_=A[:-1]+[(7,0,2,'C',36,45),(7,2,2,'G7',43,43)]
Bs=[(0,0,4,'Am',45,45),(1,0,4,'E7',44,44),(2,0,4,'C',43,43),(3,0,4,'D7',42,42),(4,0,4,'F',41,41),(5,0,4,'C',40,40),(6,0,4,'D7',38,38),(7,0,4,'G7',43,43)]
CH=[(b+o,x,d,c,l,s) for o,sec in ((0,A_),(8,A_),(16,Bs),(24,A_)) for b,x,d,c,l,s in sec]
def at(b,x=0): return (b*4+x)*B
def chord(b,x): return [c for c in CH if c[0]==b and c[1]<=x<c[1]+c[2]][0]
N=midi
def M(bar,*n):                                         # melody shorthand: beat, beats, note
    return [(bar*4+a,d,N(p)) for a,d,p in n]
t3=lambda bar,a,b,c,d,L=1.5: M(bar,(0,.7,a),(.75,.7,b),(1.5,.45,c),(2,L,d))     # the hook: long long short LONG
HOOK=t3(0,'G5','E5','G5','C6')+t3(1,'B5','G#5','B5','D6')+t3(2,'A5','F5','A5','C6',.95)+M(2,(3,.45,'D6'),(3.5,.45,'C6'))+t3(3,'G#5','F5','G#5','C6',.7)+M(3,(2.75,.7,'G#5'),(3.5,.45,'F5'))+t3(4,'G5','E5','G5','C6',.7)+M(4,(2.75,.2,'D6'),(3,.95,'E6'))+t3(5,'E6','C#6','A5','E6',.7)+M(5,(2.75,.7,'C#6'),(3.5,.45,'E6'))+t3(6,'F6','D6','A5','B5',.7)+M(6,(2.75,.7,'D6'),(3.5,.45,'B5'))
END1=M(7,(0,1.4,'C6'),(2,.45,'G5'),(2.5,.45,'A5'),(3,.45,'B5'),(3.5,.45,'D6'))
END2=M(7,(0,.7,'C6'),(.75,.2,'G5'),(1,.45,'A5'),(1.5,.45,'B5'),(2,1.6,'C6'))
BR=M(0,(0,1.4,'E6'),(1.5,.45,'D6'),(2,.95,'C6'),(3,.95,'A5'))+M(1,(0,1.4,'B5'),(1.5,.45,'C6'),(2,.95,'D6'),(3,.95,'B5'))+M(2,(0,1.4,'E6'),(1.5,.45,'D6'),(2,.95,'C6'),(3,.95,'G5'))+M(3,(0,2.8,'A5'))+M(4,(0,.7,'A5'),(.75,.7,'C6'),(1.5,.95,'F6'),(2.5,.45,'E6'),(3,.45,'D6'),(3.5,.45,'C6'))+M(5,(0,1.4,'E6'),(1.5,.45,'G5'),(2,1.6,'C6'))+M(6,(0,.7,'D6'),(.75,.7,'C6'),(1.5,.45,'A5'),(2,.7,'F#5'),(2.75,.7,'A5'),(3.5,.45,'C6'))+M(7,(0,1.4,'B5'),(1.5,.45,'D6'),(2,.45,'G5'),(2.5,.45,'A5'),(3,.45,'B5'),(3.5,.45,'D6'))
sh=lambda mel,bars: [(s+bars*4,d,m) for s,d,m in mel]
MEL=HOOK+END1+sh(HOOK+END2,8)+sh(BR,16)+sh(HOOK+END1,24)
MEL.sort()
# answers in the gaps of the tune, played on wooden bars
ANS=[(3,(0,'C6'),(.5,'E6'),(1,'G6')) ]
memo=functools.lru_cache(None)
@memo
def P(m,dur,bright,t60,pick=.18): return pluck(m,dur,bright,10**(-3/(hz(m)*t60)),pick)
@memo
def bars(m,dur=.9): f=hz(m); n=int(dur*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)*np.exp(-t*7)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*20)+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*45)+.05*rng.normal(0,1,n)*np.exp(-t*300))*np.minimum(1,t/.001)
@memo
def upright(m,dur): x=pluck(m,dur+.1,.10,10**(-3/(hz(m)*2.2)),.3); x=lp(x,1500); n=len(x); t=np.arange(n)/SR; return np.tanh(x*2.4+.55*np.sin(2*np.pi*hz(m)*t)*np.exp(-t*2.6))*np.minimum(1,(dur+.1-t)/.07)
@memo
def reed(m,dur): n=int((dur+.12)*SR); t=np.arange(n)/SR; f=hz(m); x=osc(f*1.003,n,'square',harm=14)+osc(f*.997,n,'square',.3,harm=14)+.4*osc(f*2,n,'saw',.1,harm=8); return lp(x,2300)*env(n,.06,.3,.8,.05,dur)*.4
@memo
def pulse(m,dur,cut,r=.05): n=int((dur+r*4)*SR); f=hz(m); x=.7*osc(f,n,'saw')+.6*osc(f/2 if m>40 else f,n,'square'); t=np.arange(n)/SR; w=np.exp(-t*9); return (lp(x,cut*2.4)*w+lp(x,cut*.55)*(1-w))*env(n,.004,.25,.65,r,dur)
@memo
def stab(m,dur,cut): n=int((dur+.25)*SR); f=hz(m); x=osc(f*1.004,n,'saw',.2)+osc(f*.996,n,'saw',.7)+.5*osc(f,n,'square'); t=np.arange(n)/SR; w=np.exp(-t*14); return (lp(x,cut*3)*w+lp(x,cut*.5)*(1-w))*env(n,.003,.16,.25,.06,dur)*.5
@memo
def padv(m,dur): n=int((dur+.5)*SR); f=hz(m); x=sum(osc(f*2**(c/1200),n,'saw',p,harm=20) for c,p in ((-9,.1),(0,.5),(8,.8))); return lp(x,1500)*env(n,.12,1,.9,.16,dur)*.3
@memo
def organ(m,dur): n=int((dur+.05)*SR); t=np.arange(n)/SR; f=hz(m); v=1+.004*np.sin(2*np.pi*6.6*t); p=2*np.pi*np.cumsum(f*v)/SR; return (np.sin(p)+.7*np.sin(2*p)+.45*np.sin(3*p)+.3*np.sin(4*p)+.22*np.sin(6*p)+.12*np.sin(8*p))*env(n,.008,.1,.9,.02,dur)*.4
@memo
def twang(m,dur,hard=1.):                                # fat single coil: strong string, a little bite, no fizz
    x=pluck(m,dur,.50,10**(-3/(hz(m)*1.9)),.24); n=len(x); k=np.arange(n)/SR; body=np.sin(2*np.pi*hz(m)*k)*np.exp(-k*3.2)*np.minimum(1,k/.002); x=x+.75*body+.22*bp(x,1600,3000); return lp(np.tanh(x*1.7*hard),3600)*.6
def crash(dur=2.2): n=int(dur*SR); t=np.arange(n)/SR; x=hp(rng.normal(0,1,n),3800)*np.exp(-t*2.4)+.4*bp(rng.normal(0,1,n),2500,6000)*np.exp(-t*6); return x*.5
def clap(): n=int(.22*SR); t=np.arange(n)/SR; e=sum(np.where(t>=o,np.exp(-(t-o)*(170 if i<3 else 21)),0) for i,o in enumerate((0,.010,.021,.030))); return bp(rng.normal(0,1,n),1000,4800)*e*.7
def snap(): n=int(.12*SR); t=np.arange(n)/SR; return bp(rng.normal(0,1,n),1500,3600)*np.exp(-t*60)*1.0+.25*np.sin(2*np.pi*2100*t)*np.exp(-t*90)
def spring(x):                                          # the boing of a surf amp
    n=int(1.5*SR); t=np.arange(n)/SR; ir=np.zeros((n,2)); r=np.random.default_rng(3)
    for c in (0,1):
        for k in range(1,15): d=.034*k+.0022*c*k; i=int(d*SR); L=int(.03*SR); u=np.arange(L)/SR; ch=np.sin(2*np.pi*(3400*u-42000*u*u))*np.exp(-u*70); ir[i:i+L,c]+=ch[:max(0,min(L,n-i))]*(.80**k)*(1 if k%2 else -1)
        ir[:,c]+=.35*bp(r.normal(0,1,n),500,3200)*np.exp(-t*4.4)
    ir/=np.sqrt((ir**2).sum(0)).mean(); return np.stack([sg.fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in (0,1)],1)
hum=lambda a=.006: float(rng.normal(0,a))
def duck(L,depth=.55,rel=.17,beats=None):               # everything breathes with the kick
    t=np.arange(int((LEN+6)*SR))/SR; b=(t/B)%1*B; return 1-depth*np.exp(-b/rel)
def loop(tr): y=tr.b.copy(); n=round(LEN*SR); y[:len(y)-n]+=y[n:]; return y[:n]      # tails wrap round to the start
def T(): return Track(LEN)
def whistled(mel,g=1.):                                 # in breaths, one for every two bars
    tr=T(); mel=sorted(mel); k=0
    while k<len(mel):
        s0=int(mel[k][0]//8*8); ph=[x for x in mel[k:] if x[0]<s0+8]; k+=len(ph); o=ph[0][0]; tr.add(at(0,o)+.012,whistle([(s-o,d,m) for s,d,m in ph],BPM),g,.08)
    return tr.b
def low(x,f): return lp(x,f)
