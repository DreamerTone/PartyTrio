# a tiny studio: plucked strings, bass, whistle, synths, drums and a room to put them in
import numpy as np
from scipy import signal as sg
SR=44100; rng=np.random.default_rng(11)
hz=lambda m:440*2**((m-69)/12); NAMES=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def midi(n): s=1 if '#' in n else 0; return NAMES[n[0]]+s+12*(int(n[-1])+1)
def env(n,a,d,s,r,hold): t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4)); e*=s+(1-s)*np.exp(-np.maximum(0,t-a)/d); e*=np.where(t>hold,np.exp(-(t-hold)/r),1); return e
def lp(x,f,q=.7): b=sg.butter(2,min(f/(SR/2),.98),output='sos'); return sg.sosfilt(b,x,axis=0)
def hp(x,f): return sg.sosfilt(sg.butter(2,f/(SR/2),'high',output='sos'),x,axis=0)
def bp(x,a,b): return sg.sosfilt(sg.butter(2,[a/(SR/2),b/(SR/2)],'band',output='sos'),x,axis=0)
def pluck(m,dur,bright=.5,decay=.996,pick=.18):         # nylon string: a filtered burst running round a delay line
    f=hz(m); N=int(SR/f-.5); frac=SR/f-.5-N; n=int(dur*SR); b=lp(rng.uniform(-1,1,N*3),1200+5200*bright)[-N:]; b=b-b.mean(); k=max(1,int(N*pick)); b=b-np.roll(b,k); x=np.zeros(n); x[:N]=b/np.abs(b).max()
    # y[n]=x[n]+decay*(.5*y[n-N]+.5*y[n-N-1]) with a little fractional delay
    c1,c2=.5*(1-frac)+.0,.5; a=np.zeros(N+3); a[0]=1; a[N]=-decay*.5*(1-frac); a[N+1]=-decay*.5; a[N+2]=-decay*.5*frac; y=sg.lfilter([1],a,x); e=np.minimum(1,np.arange(n)/60.)*np.minimum(1,(n-np.arange(n))/(SR*.03)); y=y*e; return y+.35*bp(y,260,620)
def osc(f,n,kind='saw',ph=0.,harm=None):                # band limited, so nothing whistles where it shouldn't
    f=np.broadcast_to(np.asarray(f,float),(n,)); p=np.cumsum(f)/SR+ph; y=np.zeros(n); top=int(min(harm or 40,15000/f.max()))
    for h in range(1,top+1):
        if kind=='saw': y+=np.sin(2*np.pi*h*p)/h
        elif kind=='square' and h%2: y+=np.sin(2*np.pi*h*p)/h
        elif kind=='tri' and h%2: y+=(1 if (h//2)%2==0 else -1)*np.sin(2*np.pi*h*p)/h**2
    return y*(.6 if kind!='tri' else .8)
def pan(x,p): a=(p+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)],1)*1.2
class Track:
    def __init__(s,sec): s.b=np.zeros((int(sec*SR)+SR*6,2))
    def add(s,t,x,g=1.,p=0.):
        if x.ndim==1: x=pan(x,p)
        i=int(max(0,t)*SR); n=min(len(x),len(s.b)-i); s.b[i:i+n]+=x[:n]*g
def room(x,sec=1.6,damp=4200,pre=.018,seed=5):          # soft stereo room
    r=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR; ir=np.stack([lp(r.normal(0,1,n),damp),lp(r.normal(0,1,n),damp)],1)*np.exp(-t*6.0/sec)[:,None]; ir=hp(ir,180); ir=np.vstack([np.zeros((int(pre*SR),2)),ir]); ir/=np.sqrt((ir**2).sum(0)).mean(); return np.stack([sg.fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in (0,1)],1)
def echo(x,time,fb=.38,wet=.32,tone=2600):              # ping pong
    d=int(time*SR); y=np.zeros_like(x); s=lp(x,tone).mean(1); g=wet
    for k in range(1,7): i=d*k; y[i:,k%2]+=s[:len(s)-i]*g; g*=fb*1.6 if k==0 else fb+.18
    return x+y
def chorus(x,depth=.0022,rate=.6):
    n=len(x); t=np.arange(n)/SR; o=np.zeros((n,2)); m=x if x.ndim==1 else x.mean(1)
    for c,ph in ((0,0),(1,np.pi/2)): d=(.012+depth*np.sin(2*np.pi*rate*t+ph))*SR; i=np.clip(np.arange(n)-d,0,n-1); o[:,c]=.7*m+.7*np.interp(i,np.arange(n),m)
    return o
def kick(deep=48,snap=1.,dur=.34): n=int(dur*SR); t=np.arange(n)/SR; f=deep+115*np.exp(-t*38); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9.5); y[:int(.004*SR)]+=snap*.28*rng.normal(0,1,int(.004*SR)); return np.tanh(y*1.5)*.85
def snare(tone=190,noise=.8,dur=.24): n=int(dur*SR); t=np.arange(n)/SR; return .5*np.sin(2*np.pi*tone*t)*np.exp(-t*26)+noise*bp(rng.normal(0,1,n),900,7600)*np.exp(-t*19)*.75
def hat(dur=.05,f=7200): n=int(dur*SR*3); t=np.arange(n)/SR; return hp(rng.normal(0,1,n),f)*np.exp(-t/dur*2.6)*.5
def shaker(dur=.09): n=int(dur*SR); t=np.arange(n)/n; return bp(rng.normal(0,1,n),3800,9800)*np.sin(np.pi*t)**1.6*.8
def tom(f,dur=.5): n=int(dur*SR); t=np.arange(n)/SR; g=f*(1+.55*np.exp(-t*22)); return np.tanh(np.sin(2*np.pi*np.cumsum(g)/SR)*np.exp(-t*7)*1.3+.12*lp(rng.normal(0,1,n),900)*np.exp(-t*40))*.8
def rim(): n=int(.05*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*1720*t)+.6*np.sin(2*np.pi*2480*t))*np.exp(-t*130)*.5
def whistle(notes,bpm):                                # one long breath: notes glide into each other. notes: (start beat, beats, midi)
    end=max(s+d for s,d,_ in notes); n=int((end+1)*60/bpm*SR); f=np.zeros(n); a=np.zeros(n); b=60/bpm
    for s,d,m in notes: i,j=int(s*b*SR),int((s+d)*b*SR); f[i:]=hz(m); k=np.arange(j-i)/SR; L=(j-i)/SR; a[i:j]=np.minimum(1,k/.045)*np.minimum(1,(L-k)/.07)*(.82+.18*np.sin(np.pi*k/L))
    f[f==0]=hz(notes[0][2]); f=sg.sosfiltfilt(sg.butter(1,14/(SR/2),output='sos'),f); a=np.maximum(0,sg.sosfiltfilt(sg.butter(1,30/(SR/2),output='sos'),a)); t=np.arange(n)/SR; vib=1+.0075*np.sin(2*np.pi*5.4*t)*np.clip(a*1.2-.3,0,1); ph=2*np.pi*np.cumsum(f*vib)/SR; y=np.sin(ph)+.10*np.sin(2*ph)+.03*np.sin(3*ph); br=bp(rng.normal(0,1,n),1100,3600)*.10; return (y+br)*a
def limit(x,peak=.89): k=np.maximum(np.abs(x).max(1),1e-9); w=int(.004*SR); m=sg.lfilter(np.ones(w)/w,1,np.maximum.reduce([np.roll(k,-i) for i in range(0,w,16)])); g=np.minimum(1,peak/np.maximum(m,1e-9)); return np.clip(x*g[:,None],-peak,peak)
