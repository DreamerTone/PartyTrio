# the winner's tune: eight beats, then the last chord rings out over the sunset
from mixes import *; from final import tell; from scipy.io import wavfile
u,b,p,m,w=[Track(7.5) for _ in range(5)]; at2=lambda x: x*B
for x,c,v,way in ((0,'F',1,'d'),(.75,'F',.7,'u'),(1.5,'F',.8,'d'),(2,'G7',1,'d'),(2.75,'G7',.7,'u'),(3.5,'G7',.85,'d'),(4,'C',1.1,'d')):
    for k,i in enumerate(range(4) if way=='d' else range(3,0,-1)): u.add(at2(x)+k*(.011 if x<4 else .03),P(UKE[c][i]+(12 if x==4 and i==0 else 0),2.6 if x==4 else .8,.5,1.8 if x==4 else .5,.14),v,-.35+.08*i)
for x,n,d in ((0,41,1.3),(1.5,41,.4),(2,43,1.3),(3.5,43,.4),(4,36,4)): b.add(at2(x),upright(n,d*B),1.,0)
for x in (0,1.5,2,3.5,4): p.add(at2(x),kick(58,.5,.3),.8,0)
for i,x in enumerate((1,3,4)): p.add(at2(x),clap(),.7,.1)
for i in range(16): p.add(at2(i/4),shaker(.08),.3 if i%4==2 else .16,.4)
p.add(at2(4),crash(2.6),.32,.3)
for i,n in enumerate(('C6','E6','G6','C7')): m.add(at2(4+i/6),bars(N(n),1.4),.55,.35)
for x,n in ((0,'A5'),(.75,'C6'),(1.5,'F6'),(2,'G5'),(2.75,'B5'),(3.5,'D6'),(4,'C6')): m.add(at2(x),bars(N(n)-0,1.2),.4,.3)
W=whistle([(0,.7,N('A5')),(.75,.7,N('C6')),(1.5,.45,N('F6')),(2,.7,N('E6')),(2.75,.7,N('D6')),(3.5,.45,N('B5')),(4,.9,N('C6')),(5,2.2,N('E6'))],BPM); w.add(.012,W,.62,.08)
dry=[(u.b,-17.5),(b.b,-18.5),(p.b,-19.5),(m.b,-20.5),(w.b,-16.5)]; y=sum(v*10**((g-level(v))/20) for v,g in dry); y=y+room(y,1.6,4200)*.10; y=y[:int(6.4*SR)]; n=int(1.2*SR); y[-n:]*=np.linspace(1,0,n)[:,None]**2; y=hp(y,32)
for _ in range(3): y=y*10**((-15.5-level(y))/20); y=limit(y,.88)
tell('win',y); wavfile.write('win.wav',SR,(y*32767).astype(np.int16))
