# Job 16: signs, small things, and your first full round

The guests are wonderful. The game is running with all your art in it: look at `docs/look/stack-shack/first-look.png`, that's how it looks right now. This job has two parts. The second one is new for you, because from now on you should be able to do my side as well.

Pull first. Please read `docs/HANDOVER.md` once before you start.

## Part 1: two pictures

Same rules as before: use your image tool, open the guide first, push after every finished picture and list the finished ones in `docs/REPLY.md`.

Copy every spot, size, shape and letter of the guide exactly. Real pixel art with the same pixel size as the guide (one art pixel is 3 by 3 pixels), crisp edges, plain bright daylight from the top left, no glow. Flat pure magenta (#FF00FF) behind everything, right up to the outline, and also inside the holes. Nothing touches anything else. If something doesn't match the guide, paint it again, up to three tries, and keep the best.

Attach `docs/look/stack-shack/3-tortoise-b.png` and `docs/look/stack-shack/place/painted-shack.png` to both: the wood, the ropes and the cloth of the signs are the same as in the kitchen.

1. `docs/look/stack-shack/ui/painted-signs.png` from `guide-signs.png`. The big title sign is a giant wooden burger that hangs on two ropes: a shiny bun with sesame, lettuce, two dark patties, cheese, and the words STACK and SHACK in thick cream western letters with a dark edge. Next to it the wooden signs PLAY (pointing right), AGAIN, FRIENDS (teal), SHARE (teal), COPIED, a round button with an X, and a board with a little sunrise on top that says DAY and has empty wood to the right of the word. At the bottom a tall board with plain empty cream paper, please leave the paper completely empty and even, and the digits 0 to 9 in the same cream letters. Every word must be spelled exactly like in the guide.
2. `docs/look/stack-shack/ui/painted-bits.png` from `guide-bits.png`. Many small things. Row 1: a cream cloud of dust that puffs up and falls apart in six steps, a golden star burst in four steps. Row 2: six moments of the same fire, five steps of a low cloud of dust. Row 3: a gold coin turning in six steps, five hearts (whole, a bit bigger, cracked, broken in two, grey and empty), an angry mark, a drop of sweat, an exclamation mark, a note, a small pink heart, a spark. Row 4: six steps of pale steam, a round tumbleweed made of dry twigs, three small gems in red, green and blue pointing down, and the last crumbs of the low cloud of dust. Row 5: nine small pictures for buttons: arrow up, paw, throwing arrow, arrow onto a burger, flame, the open mouth of the tortoise, arrow down to a plate, arrow up from a plate, arrow down to a board. Row 6: round wooden buttons with a rope around them, normal and pressed, big and small, a long dark hollow with a rope rim and two small arrows, and two round knobs, one of them golden.

## Part 2: put the small things into the game

1. Run `python3 tools/art/pack.py`. It takes your new pictures by itself. Look at the result with `python3 tools/art/show.py out.png ui/`. If a piece is cut wrong, missing or not in its place, fix the picture or `pack.py`.
2. Use the painted small things in `stack/air.js` and `stack/cast.js` instead of the plain round puffs:
   - `ui/dust0` to `dust5` where the tortoise puts down a foot and where a cook lands hard
   - `ui/steam0` to `steam5` over food on the stove, dark smoke stays as it is
   - `ui/flame0` to `flame5` as a low row of flames on the stove while something is cooking
   - `ui/poof0` to `poof5` when a present is placed and when a plate comes back clean
   - `ui/burst0` to `burst3` when a layer lands perfectly
   - `ui/love` rising from the tortoise when it's fed, `ui/cross` over an angry guest, `ui/sweat` flying off the cooks while a guest is about to leave
   They're lit like everything else in the kitchen, only flames and bursts glow. Six frames last about half a second. Never more than a few at once, the food must always stay easy to see.
3. Put a small bar at the bottom of every bubble that shows how long the guest still waits: green, then yellow, then red.
4. `node stack/build.mjs`, `node tools/test/replay.mjs`, `node tools/test/look.mjs out/`. Look at every picture in `out/` next to `first-look.png`. Nothing may look worse. The list of errors must be empty.

Say in `docs/REPLY.md` whether all the tools ran on your side. If one didn't, make it run and say what you changed.

While you do that I make the music and the sounds, so leave those alone.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. If there's no new job here 30 minutes after you answered this one, open `docs/HANDOVER.md` and go on by yourself with the first open point, then the next one, until the game is finished and live. What I need from you while I'm away: push every finished step, tick it off in the handover, keep `docs/REPLY.md` up to date, and leave one line about anything you weren't sure of. Until then keep checking for a new job every 10 minutes.
