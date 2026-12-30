# Every sound of Stack Shack in one file, and the song as mp3. Writes stack/sounds and stack/music.
import sys, os, json, subprocess; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE+'/..'); sys.path.insert(0,HERE)
from effects import *; import effects; from shack import P, bars, reed, harp, block, upright, clap, GTR, twang
from scipy.io import wavfile
S={}; sec=lambda d:int(d*SR); T=lambda d:np.arange(sec(d))/SR
def bell(m,d=.9,a=5.): t=T(d); f=hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-t*a)+.5*np.sin(2*np.pi*2.76*f*t)*np.exp(-t*a*1.8)+.25*np.sin(2*np.pi*5.4*f*t)*np.exp(-t*a*3.4))*np.minimum(1,t/.001)
def glide(P0,d,shape_=None,h=(1,.25,.1)): n=sec(d); f=curve(P0,n); p=2*np.pi*np.cumsum(f)/SR; return sum(a*np.sin((k+1)*p) for k,a in enumerate(h))*(shape(shape_,n) if shape_ else 1)
def talk(P0,d,F,amp): n=sec(d); x=osc(curve(P0,n),n,'saw',harm=30); y=np.zeros(n); k=512; W=np.hanning(k); fa=curve(F,n)
def mouth(P0,d,F,amp,q=.22):                                        # a voice without words: a buzz through a moving mouth
    n=sec(d); x=osc(curve(P0,n),n,'saw',harm=34); y=np.zeros(n+1024); fa=curve(F,n); k=512; w=np.hanning(k)
    for i in range(0,n-k,k//2): a=fa[i]; g=x[max(0,i-1500):i+k]; y[i:i+k]+=(bp(g,a*(1-q),a*(1+q))[-k:]+.35*bp(g,a*2.6*(1-q),a*2.6*(1+q))[-k:])*w
    return y[:n]*shape(amp,n)
S['grab']=mixin((0,1.,slap(700,3600,90,.06)),(.004,.5,P(76,.16,.4,.2)))
S['toss']=mixin((0,1.,env2(sweep(sec(.2),500,1900,.8),.3,.6)),(0,.25,glide([(0,330),(.2,620)],.2,[(0,0),(.03,.8),(.2,0)])))
S['catch']=mixin((0,1.,slap(420,2600,70,.08)),(0,.7,thump(190,110,34,.12)))
S['stack']=mixin((0,.9,bars(72,.5)),(0,.8,thump(170,92,30,.14)),(0,.5,slap(300,1500,80,.06)))
S['perfect']=mixin((0,.7,thump(170,92,30,.14)),(0,.8,bell(84,.9,6)),(.075,1.,bell(91,1.1,5)),(.15,.45,bell(96,.9,7)))
S['creak']=mixin(*[(.028*k+.004*(k%3),.35+.05*k,ring(sec(.05),((420+36*k,1,60,0),(910+60*k,.6,80,.3)))) for k in range(11)])
S['topple']=mixin((0,.9,glide([(0,1180),(.62,300)],.62,[(0,0),(.04,.8),(.5,.55),(.62,0)])),*[(.36+.11*k,.8-.1*k,mixin((0,1.,thump(150-10*k,70,24,.16)),(0,.6,slap(300,1800,60,.09)))) for k in range(4)])
S['splat']=mixin((0,1.,slap(260,1900,34,.2)),(0,.8,thump(140,58,20,.18)),(.03,.5,env2(sweep(sec(.16),1500,320,.8),.1,.8)))
r=np.random.default_rng(8); x=noise(sec(1.3),3000,11000)*shape([(0,0),(.02,1),(.35,.55),(1.3,0)],sec(1.3)); S['sizzle']=mixin((0,1.,x),*[(float(r.uniform(0,1.1)),float(r.uniform(.4,1.2)),slap(2200,9000,300,.02)) for _ in range(46)])
S['ready']=mixin((0,1.,bell(88,1.3,4)),(.13,.8,bell(93,1.3,4)))
S['burnt']=mixin((0,.8,env2(sweep(sec(.5),2200,300,.9),.06,.9)),(.04,.9,mouth([(0,120),(.5,74)],.5,[(0,520),(.5,240)],[(0,0),(.05,1),(.5,0)])*3))
S['order']=mixin((0,.8,glide([(0,420),(.05,900)],.06,[(0,0),(.01,1),(.06,0)])),(.05,.8,bars(79,.5)),(.15,.9,bars(84,.6)))
S['no']=mixin((0,1.,reed(52,.16)),(.2,1.,reed(47,.24)))
S['served']=mixin(*[(.055*k,.75,bell((84,88,91,96,100,103)[k],.8,8)) for k in range(6)],*[(.02*k,.5,P(n+12,1.1,.5,.6,.15)) for k,n in enumerate(GTR['C'][1:])],(0,.35,clap()))
S['storm']=mixin((0,1.,mouth([(0,210),(.18,260),(.4,150),(.8,110)],.8,[(0,700),(.2,980),(.8,420)],[(0,0),(.04,1),(.3,.8),(.8,0)])*3),(.1,.4,noise(sec(.8),2500,9000)*shape([(0,0),(.1,1),(.8,0)],sec(.8))))
S['chomp']=mixin(*[(.17*k,1.-.12*k,mixin((0,1.,crunch(9,3,.03)),(0,.7,thump(120,60,24,.14)))) for k in range(5)])
S['burp']=mixin((0,1.,mouth([(0,96),(.2,82),(.7,58)],.72,[(0,330),(.25,620),(.72,300)],[(0,0),(.05,1),(.5,.85),(.72,0)])*3*(1+.35*np.sin(2*np.pi*27*T(.72)))))
S['snort']=mixin((0,1.,noise(sec(.85),180,1500)*shape([(0,0),(.12,1),(.5,.7),(.85,0)],sec(.85))*(1+.5*np.sin(2*np.pi*24*T(.85)))),(0,.35,mouth([(0,70),(.85,52)],.85,[(0,260),(.85,220)],[(0,0),(.1,1),(.85,0)])*3))
S['sulk']=mixin((0,1.,mouth([(0,98),(.4,112),(1.2,58)],1.25,[(0,360),(.4,560),(1.25,230)],[(0,0),(.12,1),(.8,.8),(1.25,0)])*3))
S['step']=mixin((0,1.,thump(74,38,9,.4)),(.01,.35,noise(sec(.3),300,2600)*shape([(0,0),(.03,1),(.3,0)],sec(.3))))
S['boing']=mixin((0,1.,harp(45,.9,.5)),(0,.6,glide([(0,150),(.08,340),(.5,250)],.5,[(0,0),(.01,1),(.5,0)])*(1+.6*np.sin(2*np.pi*17*T(.5)))))
S['set']=mixin((0,1.,ring(sec(.3),((210,1,16,0),(372,.7,22,.5),(655,.4,34,.2)))),(0,.8,thump(130,60,20,.2)),(.05,.4,slap(600,3000,80,.06)))
S['heart']=mixin(*[(.085*k,.9,bars((81,85,88,93)[k],.8)) for k in range(4)],(.3,.4,bell(100,.8,7)))
S['day']=mixin((0,.5,S['creak']),(.33,1.,S['set']),*[(.42+.018*k,.6,P(n+12,1.2,.5,.7,.15)) for k,n in enumerate(GTR['C'][1:])],(.42,.5,bell(91,1.,5)))
S['gulp']=glide([(0,300),(.04,240),(.11,640)],.12,[(0,0),(.015,1),(.12,0)])
S['jump']=mixin((0,1.,glide([(0,290),(.11,540)],.12,[(0,0),(.02,.7),(.12,0)])),(0,.4,slap(500,2200,120,.04)))
S['land']=mixin((0,1.,thump(130,72,30,.12)),(0,.4,slap(350,1700,120,.04)))
S['open']=mixin((0,1.,bell(88,1.,4)),(.24,.9,bell(84,1.3,4)))
S['over']=mixin(*[(.42*k,1.,reed((57,56,55,54)[k],(.36,.36,.36,1.0)[k])*(1+(.35*np.sin(2*np.pi*5.5*np.arange(len(reed((57,56,55,54)[k],(.36,.36,.36,1.0)[k])))/SR) if k==3 else 0))) for k in range(4)],*[(.42*k,.7,upright((33,32,31,30)[k],.4)) for k in range(4)])
S['fed']=mixin(*[(.11*k,.8,bars((69,72,76,81,84,88)[k],.9)) for k in range(6)],*[(.02*k,.6,P(n+12,1.4,.5,.8,.15)) for k,n in enumerate(GTR['Am'][1:])])
n=sec(3.2); t=T(3.2); S['thunder']=mixin((0,1.,lp(rng.normal(0,1,n),190)*np.exp(-t*1.1)*(1+.6*np.sin(2*np.pi*3.1*t+np.sin(7*t)))*4),(0,.5,noise(sec(.5),300,3500)*np.exp(-T(.5)*9)))
S['wheel']=mixin((0,1.,ring(sec(.16),((1310,1,26,0),(1960,.5,34,.4)))),(.05,.7,ring(sec(.14),((1190,1,30,0),(1790,.4,36,.2)))))
S['coin']=mixin((0,.55,bell(95,.09,30)),(.045,1.,bell(100,.42,11)),(.045,.25,ring(sec(.2),((4180,1,26,0),(6270,.5,34,.4)))))      # one coin lands on the others: play it a half tone higher for each one that follows
if __name__=='__main__':
    R=HERE+'/../../../stack/'; os.makedirs(R+'sounds',exist_ok=True); os.makedirs(R+'music',exist_ok=True); out=[]; table={}; at=0.
    for k,x in S.items(): x=hp(np.asarray(x,float),42); x=x/np.abs(x).max()*.92; e=sec(.008); x[-e:]*=np.linspace(1,0,e); table[k]=[round(at,4),round(len(x)/SR,4),round(float(loud(x)),1)]; out+=[x,np.zeros(sec(.05))]; at+=(len(x)+sec(.05))/SR
    y=sg.resample_poly(np.concatenate(out),1,2); wavfile.write(R+'sounds/effects.wav',SR//2,(np.clip(y,-1,1)*32767).astype(np.int16)); open(R+'sounds/effects.json','w').write('{\n'+',\n'.join(f'  "{k}": {json.dumps(v)}' for k,v in table.items())+'\n}\n'); print(len(S),'sounds',f'{at:.1f} s')
    for w in ('day','night','storm'):
        f=HERE+f'/out/{w}.wav'
        if not os.path.exists(f): continue
        _,q=wavfile.read(f); k=sec(.25); wavfile.write('/tmp/pad.wav',SR,np.vstack([q[-k:],q,q[:k]])); subprocess.run(['ffmpeg','-y','-v','error','-i','/tmp/pad.wav','-c:a','libmp3lame','-b:a','128k','-map_metadata','-1',R+f'music/{w}.mp3'],check=True)
    print({f:os.path.getsize(R+'music/'+f)//1024 for f in os.listdir(R+'music')},os.path.getsize(R+'sounds/effects.wav')//1024,'KB')
