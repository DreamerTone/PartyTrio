# gathers every finished picture out of the game for the overview page
import json, shutil, os; from PIL import Image
G='/home/claude/partytrio/game/art/'; O='/home/claude/overview/site/art/'; os.makedirs(O,exist_ok=True)
for f in ('gull/red','gull/green','gull/sailor','fry/fry','fx/hit','pier/wave-small','pier/wave-medium','pier/wave-big'): shutil.copy(G+f+'.png',O+f.split('/')[-1]+'.png')
for f in sorted(os.listdir(G+'ui')): shutil.copy(G+'ui/'+f,O+f)
E='/home/claude/art/gull/out/ui/'
for f in ('code-board','line-share','line-copied','line-finding','line-lost','line-full'):
    if not os.path.exists(O+f+'.png'): shutil.copy(E+f+'.png',O+f+'.png')
g=json.load(open(G+'gull/gull.json')); S={f[:-4]:Image.open(O+f).size for f in os.listdir(O) if f.endswith('.png')}
json.dump(dict(cell=g['cell'],anchor=g['anchor'],columns=g['columns'],frames=g['frames'],carry=g['carry'],fry=g['fry'],size=S),open('/home/claude/overview/site/art/art.json','w'),separators=(',',':')); print(len(S),'pictures',sum(os.path.getsize(O+f) for f in os.listdir(O))//1024,'KB')
