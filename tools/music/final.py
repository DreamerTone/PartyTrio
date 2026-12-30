import pickle, sys, numpy as np
from song import *
from mixes import level, loop2
from scipy.io import wavfile
# how loud every player sits, by ear-weighted level
SEAT=dict(sunset=dict(whistle=-16.5,uke=-18.5,bass=-18.5,hands=-21.5,wood=-23,reed=-27,room=-26),
 night=dict(kick=-18.5,clap=-22,hats=-27,bass=-18.5,arp=-22.5,pad=-24,lead=-17.5,room=-27),
 storm=dict(kick=-18.5,snare=-20.5,ride=-29,toms=-24,bass=-19.5,guitar=-15.5,spring=-25,organ=-21.5,room=-27))
LOUD=dict(sunset=-17.,night=-16.,storm=-15.2)
def mix(which):
    parts=pickle.load(open(f'{which}.pkl','rb')); out=0
    for k,v in parts.items(): v=loop2(v.astype(float)); out=out+v*10**((SEAT[which][k]-level(v))/20)
    y=hp(np.vstack([out,out]),30)[len(out):]                  # filter over the seam, so the loop stays seamless
    e=np.abs(np.vstack([y,y])).max(1); e=lp(e,7)[len(y):]; th=np.quantile(e,.6); y=y*((np.maximum(e,th)/th)**-.34)[:,None]
    for _ in range(4): y=y*10**((LOUD[which]-level(y))/20); y=limit(y,.88)
    return y
def tell(name,y):
    f,p=sg.welch(y.mean(1),SR,nperseg=16384); band=lambda a,b: 10*np.log10(p[(f>=a)&(f<b)].sum()+1e-12); B0=[(30,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000)]; v=[band(a,b) for a,b in B0]; m=max(v)
    print(f'{name:7s} level {level(y):6.1f}  peak {20*np.log10(np.abs(y).max()):5.1f}  seconds {len(y)/SR:.4f}  bands', ' '.join(f'{a}:{q-m:.0f}' for (a,b),q in zip(B0,v)), ' width %.2f'%(np.std(y[:,0]-y[:,1])/np.std(y[:,0]+y[:,1])), ' seam %.4f'%np.abs(y[0]-y[-1]).max())
if __name__=='__main__':
    for w in sys.argv[1:]: y=mix(w); tell(w,y); wavfile.write(f'{w}.wav',SR,(y*32767).astype(np.int16))
