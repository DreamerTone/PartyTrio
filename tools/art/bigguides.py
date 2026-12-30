"""Guides for the big pieces of the close-up kitchen, made from the finished small ones. python3 bigguides.py writes them all."""
import json, os, sys; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; REPO=HERE+'../../'; sys.path.insert(0,HERE)
from PIL import Image; from big import twice, thrice
from kit import *; import math
from bits import W,WL,WD,RO,ROD
OUT=REPO+'docs/look/stack-shack/big/'; os.makedirs(OUT,exist_ok=True); MAGENTA=(255,0,255)
A=Image.open(REPO+'stack/art/atlas.png').convert('RGBA'); J=json.load(open(REPO+'stack/art/atlas.json'))
def get(n): a=J[n]; return A.crop((a[0],a[1],a[0]+a[2],a[1]+a[3])),a[4],a[5]
def cells(name,names,cols,cw,ch,k,Z,ground):      # every piece stands on the same line in its own cell, middle on middle
    rows=-(-len(names)//cols); o=Image.new('RGB',(cols*cw,rows*ch),MAGENTA)
    for i,n in enumerate(names): im,ax,ay=get(n); b=(thrice if k==3 else twice)(im); o.paste(b,(i%cols*cw+cw//2-ax*k-(k//2),i//cols*ch+ground-ay*k),b)
    o.resize((o.width*Z,o.height*Z),0).save(OUT+f'guide-{name}.png'); return o.size
FOODS1=['heel','crown','raw','patty','burnt','cheese','lettuce','tomato','onion','pickle','mushroom','avocado','pineapple','chili','ring']
FOODS2=['rawbacon','bacon','burntbacon','rawegg','egg','burntegg','plate']
GUESTS=['lizard','armadillo','vulture','rabbit','snake','owl']; MOODS=['wait','blink','cross','storm','happy','open','chew','hop']
FOXES={'a':['stand0','stand1','stand2','stand3','reach','let','shock','clap'],'b':['cheer0','cheer1','sad0','sad1','steady0','steady1','phew','wait'],'c':['flip0','flip1','flip2','present','point','windup','catch','bend']}
def kitchen():              # awning, counter, stove, bowl, ticket and the round signs for the stations
    P=[]
    p=Pad(352,52)
    for i in range(8): c,s=((196,48,44),(150,30,36)) if i%2 else ((246,230,200),(214,186,150)); p.rect(i*44,0,i*44+44,34,c); p.rect(i*44,27,i*44+44,34,s); p.oval(i*44+22,34,22,15,INK); p.oval(i*44+22,33,21,14,c); p.rect(i*44,20,i*44+44,30,c); p.rect(i*44,26,i*44+44,30,s)
    P.append(('awning',p.small(False),6,6))
    p=Pad(352,34); p.rect(0,0,352,34,INK); p.rect(0,2,352,12,(214,146,84)); p.rect(0,2,352,4,(244,190,122)); p.rect(0,13,352,32,W); p.rect(0,13,352,15,WL); p.rect(0,29,352,32,WD)
    for x in (88,176,264,352): p.line([(x-1,14),(x-1,31)],INK,1); [p.oval(x-6,y,1,1,(196,200,206)) for y in (18,27)]; [p.oval(x+5-352*(x==352),y,1,1,(196,200,206)) for y in (18,27)]
    P.append(('counter',p.small(False),6,68))
    s,_,_=get('stove'); P.append(('stove',twice(s),6,112))
    s,_,_=get('ui/shelfM'); b=twice(s).crop((0,6,112,106)); P.append(('bowl',b,130,112))
    p=Pad(84,70); p.rect(0,8,84,70,INK,2); p.rect(1,9,83,69,(250,242,220),1); p.rect(1,62,83,69,(226,210,180)); p.rect(26,2,58,16,INK,3); p.rect(27,3,57,15,(196,132,66),2); p.rect(27,3,57,6,(236,178,104),2); P.append(('ticket',p.small(False),256,112))
    for i,n in enumerate(('flame','leaf','bun')):
        for on in (0,1):
            p=Pad(62,62); p.oval(31,31,30.5,30.5,INK); p.oval(31,31,29.5,29.5,ROD); [p.line([(31+26*math.cos(a),31+26*math.sin(a)),(31+29*math.cos(a+.13),31+29*math.sin(a+.13))],RO,2) for a in [k*2*math.pi/42 for k in range(42)]]; p.oval(31,31,24.5,24.5,INK); p.oval(31,31,23.5,23.5,(236,176,92) if on else W); [p.line([(31-20,y),(31+20,y)],(204,136,62) if on else WD,.9) for y in (20,31,42)]
            if n=='flame': [p.poly([(31-11*s,48),(31-12*s,48-11*s),(31-6*s,48-17*s),(31-3*s,48-32*s),(31+5*s,48-21*s),(31+8*s,48-26*s),(31+12*s,48-11*s),(31+10*s,48)],c) for c,s in ((INK,1.12),((226,70,30),1),((250,146,40),.72),((255,220,96),.42))]
            if n=='leaf': p.oval(31,33,16,14,INK); p.oval(31,33,15,13,(96,168,62)); p.oval(25,30,8,8,(136,204,84)); p.oval(37,31,8,8,(120,190,74)); p.oval(31,37,9,7,(156,220,104)); p.line([(31,24),(31,44)],(210,240,160),1.6)
            if n=='bun': p.oval(31,31,17,13,INK); p.oval(31,31,16,12,(228,138,56)); p.rect(14,33,48,46,INK,3); p.rect(15,34,47,45,(246,206,138),2); p.rect(13,36,49,40,(250,196,60),1); [p.oval(x,y,1.4,1,(255,240,200)) for x,y in ((24,25),(31,22),(38,25),(28,29),(36,29))]
            P.append((f'sign-{n}'+('-on' if on else ''),p.small(),6+i*150+on*74,232))
    c=sheet(512,341,3,[(im,x,y) for _,im,x,y in P],OUT+'guide-kitchen.png'); json.dump({n:[x,y,im.width,im.height] for n,im,x,y in P},open(HERE+'big-kitchen.json','w'))
if __name__=='__main__':
    print(cells('foods-1',['food/'+n for n in FOODS1],3,190,66,3,3,58),cells('foods-2',['food/'+n for n in FOODS2],2,190,82,3,4,72))
    for g in GUESTS: cells('guest-'+g,[f'{g}/{m}' for m in MOODS],3,160,152,2,3,144)
    for k,v in FOXES.items(): cells('fox-'+k,['fox0/'+n for n in v],3,160,160,2,3,146)
    kitchen(); print(sorted(os.listdir(OUT)))
