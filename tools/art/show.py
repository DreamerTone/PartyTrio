# a labelled sheet of some of the packed pieces, twice their size
import sys, json; from PIL import Image, ImageDraw
import os; ART=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../stack/art/'); A=Image.open(ART+'atlas.png'); J=json.load(open(ART+'atlas.json')); want=sys.argv[2:]; names=[k for k in J if any(k.startswith(w) for w in want)]; Z=2; W=1500; x=y=0; row=0; out=Image.new('RGB',(W,1600),(108,116,132)); d=ImageDraw.Draw(out)
for n in names:
    a=J[n]; im=A.crop((a[0],a[1],a[0]+a[2],a[1]+a[3])); im=im.resize((im.width*Z,im.height*Z),0)
    if x+max(im.width,60)>W: x=0; y+=row+16; row=0
    out.paste(im,(x,y+12),im); d.text((x,y),n,fill=(255,255,255)); x+=max(im.width,60)+8; row=max(row,im.height)
out.crop((0,0,W,min(1600,y+row+20))).save(sys.argv[1])
