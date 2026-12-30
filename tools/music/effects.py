# the gulls' voices and everything they bump into, made from scratch
from synth import *; import json, subprocess, sys; from scipy.io import wavfile
rng=np.random.default_rng(23)
def curve(pts,n):                                        # pitch over time in log steps, softly rounded: pts are (seconds, hz)
    t=np.arange(n)/SR; y=np.interp(t,[p[0] for p in pts],np.log([p[1] for p in pts])); return np.exp(sg.sosfiltfilt(sg.butter(1,55/(SR/2),output='sos'),y))
def shape(pts,n): return np.interp(np.arange(n)/SR,[p[0] for p in pts],[p[1] for p in pts])
def voice(f,a,rough=.3,breath=.05,mouth=1.,seed=1):      # a gull is a loud harmonic source behind a hard, open beak
    n=len(f); r=np.random.default_rng(seed); jit=sg.sosfiltfilt(sg.butter(2,45/(SR/2),output='sos'),r.normal(0,1,n)); jit/=np.abs(jit).max()+1e-9; f=f*(1+.022*jit); ph=2*np.pi*np.cumsum(f)/SR; y=np.zeros(n)
    form=lambda q: 1/(1+((q-1250*mouth)/330)**2)+.85/(1+((q-2750*mouth)/520)**2)+.42/(1+((q-4300*mouth)/900)**2)+.10
    for k in range(1,16):
        q=f*k; y+=np.sin(k*ph+.7*k)*form(q)*np.where(q<13000,1,0)*(k**-.35)
    am=1-rough*(.5+.5*np.sin(ph*.5+1.3*np.sin(2*np.pi*31*np.arange(n)/SR)))           # the rasp: a second, slower beat in the throat
    nz=bp(r.normal(0,1,n),900,5200)*breath*3; y=(y*am+nz)*a; return y/np.abs(y).max()
def noise(n,a,b): return bp(rng.normal(0,1,n),a,b)
def sweep(n,f0,f1,w=.9,bell=.4):                         # air rushing past: noise through a moving band
    t=np.arange(n)/n; f=f0*(f1/f0)**t; x=rng.normal(0,1,n); out=np.zeros(n); s1=s2=0.
    y=np.zeros(n); lo=ba=0.
    for i in range(n): k=2*np.sin(np.pi*min(f[i],9000)/SR); lo+=k*ba; hi=x[i]-lo-w*ba; ba+=k*hi; y[i]=ba
    return y/np.abs(y).max()
def ring(n,modes): t=np.arange(n)/SR; return sum(a*np.sin(2*np.pi*f*t+p)*np.exp(-t*d) for f,a,d,p in modes)
def pad(x,n): return np.concatenate([x,np.zeros(max(0,n-len(x)))])[:max(n,len(x))]
def mixin(*parts):                                       # (start seconds, level, sound)
    n=max(int(s*SR)+len(x) for s,_,x in parts); y=np.zeros(n)
    for s,g,x in parts: i=int(s*SR); y[i:i+len(x)]+=g*x
    return y
def cry(k=1.,seed=1): n=int(.44*SR); f=curve([(0,560*k),(.05,980*k),(.10,1210*k),(.21,1130*k),(.32,790*k),(.44,560*k)],n); return voice(f,shape([(0,0),(.018,.75),(.09,1),(.22,.9),(.34,.4),(.44,0)],n),.28,.05,1.,seed)
def awk(k=1.,seed=2,d=.26): n=int(d*SR); f=curve([(0,900*k),(.022,1650*k),(.06,1480*k),(.13,1010*k),(d,600*k)],n); return voice(f,shape([(0,0),(.007,1),(.09,.95),(.16,.5),(d,0)],n),.62,.12,1.08,seed)
def woozy(k=1.): n=int(1.05*SR); t=np.arange(n)/SR; f=curve([(0,760*k),(.2,820*k),(1.05,390*k)],n)*(1+.17*np.sin(2*np.pi*(6.6-1.6*t)*t)); return voice(f,shape([(0,0),(.05,.8),(.5,.75),(.85,.4),(1.05,0)],n)*(1-.4*(.5+.5*np.sin(2*np.pi*(6.6-1.6*t)*t+2))),.35,.05,.85,5)
def laugh(k=1.): return mixin(*[(i*.135,1-.06*i,(lambda n:voice(curve([(0,820*k),(.03,(1230-45*i)*k),(.075,(1120-45*i)*k),(.125,720*k)],n),shape([(0,0),(.012,1),(.07,.85),(.125,0)],n),.4,.07,1.,30+i))(int(.125*SR))) for i in range(7)])
def wood(f,d=22,n=.18): m=int(n*SR); return ring(m,((f,1,d,0),(f*1.61,.55,d*1.5,.4),(f*2.67,.32,d*2.2,1.),(f*4.1,.15,d*3.5,.2)))+.35*noise(m,700,5200)*np.exp(-np.arange(m)/SR*330)
def thump(f0,f1,d,n=.3): m=int(n*SR); t=np.arange(m)/SR; f=f1+(f0-f1)*np.exp(-t*42); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*d)
def slap(a=1200,b=6000,d=190,n=.07): m=int(n*SR); return noise(m,a,b)*np.exp(-np.arange(m)/SR*d)*3
def crunch(k=7,seed=3,spread=.021):                      # a crust breaking: small dry snaps, close together and never even
    r=np.random.default_rng(seed); parts=[]; t=0
    for i in range(k): m=int(r.uniform(.010,.030)*SR); f=r.uniform(1300,5200); q=np.arange(m)/SR; parts.append((t,r.uniform(.45,1)*(1-.45*i/k),(np.sin(2*np.pi*f*q+r.uniform(0,6))*.55+bp(r.normal(0,1,m),f*.55,min(15000,f*2.2)))*np.exp(-q*r.uniform(130,260)))); t+=r.uniform(.4,1.7)*spread
    return mixin(*parts)
def env2(x,a,b): n=len(x); t=np.arange(n)/n; return x*np.clip(t/a,0,1)**1.3*np.clip((1-t)/b,0,1)**1.5
def drop(k=1): m=int(.05*SR); q=np.arange(m)/SR; return np.sin(2*np.pi*np.cumsum(620*k*np.exp(q*22))/SR)*np.exp(-q*60)*np.minimum(1,q/.002)
S={}
S['cry']=cry(); S['cry2']=cry(1.06,9)
S['awk']=awk(); S['awk2']=awk(.93,14,.30); S['awk3']=awk(1.1,21,.22)
S['woozy']=woozy(); S['laugh']=laugh()
S['bonk']=mixin((0,1.,thump(210,74,15,.26)),(0,.75,ring(int(.24*SR),((418,1,19,0),(655,.6,24,.5),(1130,.4,40,.2)))),(0,.55,wood(900,46,.1)),(0,.55,slap()))
S['lunge']=mixin((0,.55,env2(sweep(int(.13*SR),420,2600),.55,.35)),(.088,.85,wood(1720,120,.05)),(.103,.65,wood(2180,150,.045)))
S['dive']=mixin((0,.5,(lambda n:np.sin(2*np.pi*np.cumsum(curve([(0,1750),(.46,560)],n)*(1+.012*np.sin(2*np.pi*9*np.arange(n)/SR)))/SR)*shape([(0,0),(.05,.8),(.3,.8),(.46,0)],n))(int(.46*SR))),(0,.45,env2(sweep(int(.46*SR),2600,700),.5,.3)))
def boing(): n=int(.72*SR); t=np.arange(n)/SR; dep=.55*np.exp(-t*5.2); f=215*(1+dep*np.sin(2*np.pi*(17+5*t)*t)); p=2*np.pi*np.cumsum(f)/SR; return (np.sin(p)+.42*np.sin(2*p+.4)+.25*np.sin(3*p)+.12*np.sin(5*p))*np.exp(-t*5.4)*np.minimum(1,t/.004)
S['stuck']=mixin((0,1.,wood(235,30,.16)),(0,.8,thump(150,70,24,.16)),(0,.5,slap(700,4200)),(.02,.62,boing()))
S['pop']=mixin((0,1.,(lambda m:np.sin(2*np.pi*np.cumsum(330+900*(np.arange(m)/m)**1.6)/SR)*np.sin(np.pi*np.arange(m)/m)**.7)(int(.06*SR))),(.048,.5,slap(1500,7000,420,.03)))
S['chomp']=mixin((0,.55,thump(190,95,34,.12)),(.004,1.,crunch(9,3,.019)),(.0,.5,wood(1500,140,.05)))
S['toss']=mixin((0,1.,env2(sweep(int(.34*SR),260,1750,.8),.45,.45)),(.03,.35,env2(sweep(int(.26*SR),900,3600),.4,.5)))
S['thud']=mixin((0,1.,thump(170,58,11,.34)),(0,.5,wood(196,24,.2)),(.006,.42,crunch(8,8,.016)))
def slide(): n=int(.95*SR); t=np.arange(n)/SR; f=curve([(0,900),(.10,2050),(.22,2000),(.95,640)],n)*(1+.013*np.sin(2*np.pi*6.8*t)); p=2*np.pi*np.cumsum(f)/SR; return (np.sin(p)+.12*np.sin(2*p)+.05*noise(n,1200,4200)*3)*shape([(0,0),(.06,.8),(.2,1),(.7,.75),(.95,0)],n)
S['slide']=slide()
def ding(m=84): n=int(.9*SR); t=np.arange(n)/SR; f=hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-t*6)+.6*np.sin(2*np.pi*2*f*t)*np.exp(-t*8.5)+.28*np.sin(2*np.pi*3.01*f*t)*np.exp(-t*13)+.18*np.sin(2*np.pi*5.4*f*t)*np.exp(-t*24))*np.minimum(1,t/.0012)
S['ding']=mixin((0,1.,ding(72)),(.055,.5,ding(84)),(0,.25,crunch(4,12,.012)))
S['fanfare']=mixin((0,.8,ding(84)),(.09,.8,ding(88)),(.18,.8,ding(91)),(.27,1.,ding(96)),(0,.4,crunch(9,5,.02)))
def flap(d=.17,k=1.): n=int(d*SR); return mixin((0,1.,env2(sweep(n,720*k,150*k,.8),.22,.6)),(.012,.55,thump(150*k,70*k,26,.14)),(d*.45,.35,env2(sweep(int(d*.6*SR),1500*k,420*k),.3,.6)))
S['flap']=flap(); S['flap2']=flap(.185,.92); S['jump']=mixin((0,1.,env2(sweep(int(.18*SR),300,1500,.8),.5,.4)),(0,.4,flap(.13,1.2)))
def squeak(): n=int(.17*SR); f=curve([(0,1250),(.045,1650),(.075,1380),(.12,1840),(.17,1500)],n); p=2*np.pi*np.cumsum(f)/SR; return (np.sin(p)+.35*np.sin(2*p)+.2*np.sin(3*p))*shape([(0,0),(.012,.9),(.06,.35),(.09,.9),(.17,0)],n)+.5*env2(sweep(n,1900,700),.2,.6)
S['skid']=squeak()
S['step']=mixin((0,1.,wood(262,62,.07)),(0,.7,slap(500,2600,260,.03))); S['step2']=mixin((0,1.,wood(238,58,.07)),(0,.7,slap(450,2300,250,.03)))
S['land']=mixin((0,1.,thump(165,78,22,.2)),(0,.75,wood(208,32,.16)),(0,.7,slap(500,3000,120,.06)))
S['wet']=mixin((0,.8,thump(150,72,26,.16)),(0,1.,slap(900,5200,75,.13)),*[(float(rng.uniform(.015,.12)),float(rng.uniform(.2,.42)),drop(float(rng.uniform(.8,1.9)))) for _ in range(6)])
S['awning']=mixin((0,1.,thump(132,62,16,.26)),(0,.8,env2(sweep(int(.2*SR),900,210,.8),.08,.8)))
S['crate']=mixin((0,1.,ring(int(.24*SR),((248,1,17,0),(402,.8,22,.6),(671,.5,30,.2),(1040,.25,44,.9)))),(0,.6,slap(700,4200,170,.05)),(0,.5,thump(140,90,30,.12)))
def loud(x): h=int(.05*SR); y=pad(x,h+1); y=np.concatenate([[0],np.cumsum((hp(y,70))**2)]); return 10*np.log10(max((y[i+h]-y[i])/h for i in range(0,len(y)-h,SR//400))+1e-12)
if __name__=='__main__':
    out=[]; table={}; at=0.; gap=.05
    for n,x in S.items():
        x=hp(np.asarray(x,float),45); x=x/np.abs(x).max()*.92; e=int(.006*SR); x[-e:]*=np.linspace(1,0,e); table[n]=[round(at,4),round(len(x)/SR,4),round(float(loud(x)),1)]; out+=[x,np.zeros(int(round((gap)*SR)))]; at+=(len(x)+int(round(gap*SR)))/SR
    y=np.concatenate(out); wavfile.write('effects.wav',SR,(np.clip(y,-1,1)*32767).astype(np.int16)); json.dump(table,open('effects.json','w'),separators=(',',':')); print(f'{len(y)/SR:.2f} s',table)
    for ext,args in (('flac',['-c:a','flac','-compression_level','12']),): subprocess.run(['ffmpeg','-y','-v','error','-i','effects.wav',*args,'-map_metadata','-1',f'effects.{ext}'],check=True)
    import os; print({e:os.path.getsize('effects.'+e)//1024 for e in ('wav','flac')},'KB')
