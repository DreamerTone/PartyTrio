# Every pose a cook needs. Hands free, hands full, and the little moments.
from cook import *
UP=dict(nb=1,fb=-1,near=(-9,49),far=(17,48),look=(.9,1.6),ears=52,reach=15.4)
def run(up):
    # 8 frames: contact, down, pass, lift, then the other leg
    out=[]
    legs=[((-12,2.2,-34),(11,.6,16)),((-13,6,-62),(5,0,0)),((-6,8.5,-50),(-3,0,0)),((6,8,-10),(-10,1.4,-26))]
    for k in range(2):
        for i,(a,b) in enumerate(legs):
            dy=[0,-2,.4,2.6][i]; n,f=(a,b) if k==0 else (b,a); s=1 if k==0 else -1
            p=dict(dy=dy*(.6 if up else 1),lean=(5 if up else 15),nleg=n,fleg=f,tail=[2,0,-2,3][i]*(1 if k==0 else .6),bends=(1,1),head=(0,[0,-1,0,.6][i],0))
            if up: p.update(UP,near=(-9,49+dy*.6),far=(17,48+dy*.6),ears=52+[0,3,0,-3][i])
            else:
                sw=[13,7,-3,-11][i]*s; p.update(near=(-1+sw,15+abs(sw)*.25),far=(5-sw*.95,16+abs(sw)*.25),nb=-1 if sw>0 else 1,fb=1 if sw>0 else -1,look=(1.5,.1),ears=[24,30,24,18][i])
            out.append(p)
    return out
stand=[dict(),dict(dy=-.7,head=(0,-.5,0)),dict(dy=-1,head=(0,-.8,0),tail=-1,ears=9),dict(dy=-.4,tail=-1)]
holdstand=[dict(UP,**{}),dict(UP,dy=-.7,near=(-9,48.6),far=(17,47.6)),dict(UP,dy=-1,near=(-9,48.2),far=(17,47.2),tail=-1),dict(UP,dy=-.4,near=(-9,48.8),far=(17,47.8),tail=-1)]
jump=[dict(dy=-4.5,sq=(1.12,.86),lean=8,near=(-12,8),far=(9,9),nb=1,fb=-1,nleg=(-5,0,0),fleg=(6,0,0),look=(1,1.4),head=(1,-1.5,0),tail=-3,ears=20),
      dict(dy=9,sq=(.94,1.06),lean=4,near=(-9,33),far=(13,34),nb=1,fb=-1,nleg=(-7,3,-62),fleg=(1,4,-50),look=(1,1.8),tail=-6,ears=40),
      dict(dy=9,near=(-13,24),far=(16,25),nb=1,fb=-1,nleg=(-6,6.5,-30),fleg=(6,7.5,10),tail=0,ears=14),
      dict(dy=8,lean=-3,near=(-13,36),far=(16,36),nb=1,fb=-1,nleg=(-5,2.6,16),fleg=(8,3.4,22),look=(1,-1.8),tail=7,mouth=1,ears=-14)]
holdjump=[dict(UP,dy=-4.5,sq=(1.12,.86),near=(-9,45),far=(17,44),nleg=(-5,0,0),fleg=(6,0,0),head=(0,-1.5,0),tail=-3),
      dict(UP,dy=9,near=(-9,58),far=(17,57),nleg=(-7,3,-62),fleg=(1,4,-50),tail=-6),
      dict(UP,dy=9,near=(-9,58),far=(17,57),nleg=(-6,6.5,-30),fleg=(6,7.5,10),tail=0),
      dict(UP,dy=8,near=(-9,57),far=(17,56),nleg=(-5,2.6,16),fleg=(8,3.4,22),tail=7,mouth=1)]
acts=[dict(reach=14,near=(-9,46),far=(20,34),nb=1,fb=-1,lean=-6,look=(1.4,1.2),mood='focus',nleg=(-7,0,0),fleg=(7,0,0)),                 # wind up a toss
      dict(near=(21,25),far=(23,36),nb=-1,fb=-1,lean=12,look=(1.6,1),nleg=(-9,.6,-18),fleg=(7,0,0),mouth=1.4),                     # let go
      dict(reach=15.4,near=(0,51),far=(17,51),nb=1,fb=-1,ears=34,dy=1.4,look=(1.2,1.8),nleg=(-4,.4,-16),fleg=(4,.4,-16),mouth=.8),                   # reach up
      dict(near=(15,4.5),far=(19,6),nb=-1,fb=-1,dy=-3,lean=30,head=(1,-2,4),ears=30,look=(1.4,-1.4),nleg=(-7,0,0),fleg=(5,0,0)),           # reach down
      dict(near=(13,20),far=(18,22),nb=-1,fb=-1,lean=-9,look=(1.5,.4),mouth=2.4,nleg=(-6,0,0),fleg=(8,1,16),mood='panic'),         # catch
      dict(UP,mood='panic',mouth=2,lean=-5,nleg=(-9,0,0),fleg=(8,0,0),look=(.4,2)),                                                # it tips forward
      dict(UP,mood='panic',mouth=2,lean=8,near=(-11,48),far=(9,50),nleg=(-3,0,0),fleg=(12,0,0),look=(-.4,2),tail=5),               # it tips back
      dict(near=(3,26),far=(17,27),nb=-1,fb=-1,head=(0,1,6),mood='panic',mouth=2.6,look=(0,0),lean=-3)]                          # oh no
fun=[dict(near=(-12,46),far=(16,46),nb=1,fb=-1,dy=7,nleg=(-6,4,-40),fleg=(6,5,-30),mood='happy',mouth=3,tail=5),                   # cheer, in the air
     dict(near=(-12,42),far=(16,42),nb=1,fb=-1,dy=-1,mood='happy',mouth=2.6,nleg=(-5,0,0),fleg=(6,0,0)),                           # cheer, down
     dict(near=(-5,9),far=(11,8),nb=1,fb=-1,dy=-2.6,lean=10,head=(2,-3,16),look=(.6,-1.6),nleg=(-4,0,0),fleg=(4,0,0),tail=-6,ears=78),       # sad
     dict(near=(-6,10),far=(10,9),nb=1,fb=-1,dy=-3,lean=11,head=(2,-3.6,18),look=(.4,-1.8),nleg=(-4,0,0),fleg=(4,0,0),tail=-7,ears=84),
     dict(dy=3,lean=-48,near=(-20,28),far=(2,40),nb=1,fb=-1,nleg=(12,9,40),fleg=(17,14,60),mood='panic',mouth=3,look=(0,1),head=(-1,0,8),ears=-20), # slip
     dict(dy=-6,lean=-62,near=(-22,3),far=(-10,16),nb=1,fb=-1,nleg=(14,1,20),fleg=(18,3,40),mood='dizzy',head=(0,0,20),ears=60),             # sits
     dict(near=(12,22),far=(15,24),nb=-1,fb=-1,mood='happy',mouth=1.6,look=(0,0)),                                                    # claps
     dict(near=(-9,10),far=(14,34),nb=1,fb=-1,look=(1.4,.8),mouth=1.6)]                                                              # points over there
work=[dict(near=(17,12),far=(9,15),nb=-1,fb=-1,lean=15,head=(1,-1.4,2),tool=-14,nleg=(-7,0,0),fleg=(6,0,0),mouth=.8,ears=10),          # the spatula slides under
      dict(near=(16,35),far=(11,17),nb=-1,fb=-1,lean=-6,dy=1.2,tool=66,mouth=2.6,nleg=(-5,.6,-18),fleg=(6,0,0),tail=5,ears=20,head=(0,0,-6)),      # up it goes
      dict(near=(19,22),far=(9,16),nb=-1,fb=-1,lean=2,tool=4,mouth=1.4,nleg=(-6,0,0),fleg=(6,0,0),head=(0,0,-8)),                       # waits for it below
      dict(near=(20,30),far=(21,21),nb=-1,fb=-1,lean=17,nleg=(-13,.8,-24),fleg=(3,0,0),mouth=0,ears=36,head=(0,-1,4)),                     # pushes a leaning tower back
      dict(near=(18,28),far=(19,19),nb=-1,fb=-1,lean=24,dy=-1.6,nleg=(-15,1.2,-30),fleg=(4,0,0),mouth=1.8,ears=44,head=(0,-1.6,8),tail=-3),
      dict(near=(21,19),far=(16,24),nb=1,fb=-1,lean=-8,nleg=(-6,0,0),fleg=(8,0,0),mouth=2,tail=4,ears=6,head=(0,1,0)),                       # there you go
      dict(near=(10,31),far=(8,10),nb=-1,fb=-1,lean=-4,nleg=(-5,0,0),fleg=(5,0,0),mouth=1.2,ears=30,head=(0,-1,6),tail=-2),                 # phew
      dict(near=(10,17),far=(4,15),nb=-1,fb=1,lean=-2,nleg=(-5,0,0),fleg=(6,.4,22),mouth=0,ears=4,tail=1)]                                  # waits with folded arms and taps his foot
if __name__=='__main__':
    import sys; kind=sys.argv[1] if len(sys.argv)>1 else 'mouse'
    A=[sheet(p,f'{kind}-{n}',kind) for n,p in (('run',run(False)),('carry',run(True)),('stand',stand+holdstand),('jump',jump+holdjump),('acts',acts),('fun',fun),('work',work))]
    s=Image.new('RGB',(A[0].width*2,A[0].height*4)); [s.paste(a,((i%2)*a.width,(i//2)*a.height)) for i,a in enumerate(A)]; s.resize((s.width//2,s.height//2),Image.NEAREST).save(f'{kind}-all.png'); print(s.size)
