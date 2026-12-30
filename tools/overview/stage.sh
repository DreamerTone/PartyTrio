# a copy of the game with the curtain strings showing: tests can hide the actors and hear about waves and lightning
rm -rf /home/claude/serve && mkdir -p /home/claude/serve && cp -r /home/claude/partytrio /home/claude/serve/PartyTrio && cd /home/claude/serve/PartyTrio && python3 - <<'PY'
import re
p='index.html'; t=open(p).read(); n=0
def sub(a,b,count=1):
    global t; assert t.count(a)>=1,a; t=t.replace(a,b,count)
sub('const fight = makeFight(','const fight = window.__fight = makeFight(')
m=re.search(r"\n(\s*)render\(elapsed, mood, weather, fight, board[^)]*\)",t); assert m
t=t[:m.start()]+"\n"+m.group(1)+"if (window.__empty) { for (const g of fight.gulls) { g.x = -400; g.count = 0; g.holding = g.marker = false }; fight.fry.visible = false; fight.fry.count = 0; fight.hits.length = fight.flights.length = 0 }"+t[m.start():]
m=re.search(r"function draw\(tile, shakeX, shakeY\) \{",t); assert m; t=t[:m.end()]+"\n    if (window.__empty) { board.count = 0; board.title = null; controls.showSign(); return }"+t[m.end():]
sub("play?.('wave', x, giant, scale)","play?.('wave', x, giant, scale); (window.__waves ??= []).push({ x, giant })")
if "play?.('thunder'" in t: sub("play?.('thunder'",";(window.__bolts ??= []).push(1), play?.('thunder'")
elif "play('thunder'" in t: sub("play('thunder'","(window.__bolts ??= []).push(1), play('thunder'")
else: print('no thunder call found')
open(p,'w').write(t)
PY
