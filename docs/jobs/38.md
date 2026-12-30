# Job 38: stop the boat. The picture he picked, only quieter and alive

**The boat is off, and that's my mistake, not yours.** The owner: "now the background's completely different. In the first game you animated what we had and didn't change anything drastic." He never asked for a new place. He asked for the pictures he picked, with less detail, and with a background that lives. So the law is again `docs/look/fishy-business/1-rain-a.png`, later `2-river-a.png` and `3-catfish-b.png`. Jobs 36 and 37 are over, please don't finish them.

We start with the rainy street alone. He sees it before we go on. Everything below goes into `docs/look/fishy-business/calm/alley/`, 1536 × 1024, PNG, pushed to `stack-shack` one by one, never to `main`.

## 1. `calm.png`: the same picture, quieter

Edit `docs/look/fishy-business/parts/alley/empty.webp` (that's his picture without the three big cats, the lids and the paws, they come from the game). **Same camera, same composition, every thing in the same place, just as big, in the same colours, in the same mood.** Put both pictures next to each other: whoever loves the first one must say at once "that's the same picture, just quieter". If anything has moved, is missing or looks like another place, paint it again.

What gets quieter are the surfaces and the crumbs, not the things. Clean pixel art with hard edges as in your boat pictures (one big pixel is a 3 × 3 block), about 64 colours:

- Wood: plain planks in two tones, no grain. Walls: plain, with the same few beams. The windows are where they are, lit.
- The left stall with its ice box, the four fish and the five squid on their pole, the baskets and barrels: all there, plain.
- The balcony with its two cats and the green plant. The red and white awnings with flat stripes, no weave, no drops hanging from them.
- The cook with his pot and the fruit stall, the two who trade the fish, the two cats on the right roof, the net, crates and barrels: all there, plain and clear.
- The people with umbrellas: the same ones in the same places, simple shapes.
- All lanterns on their strings, the wooden fish on its ropes with a few big scales instead of a hundred.
- The street: dark blue, wet, in quiet bands with a hint of paving, with fewer and broader mirror images of the lanterns.
- The table: the same, two plain planks, wet, with a few broad mirror images. The jar with chopsticks, the little plate, both cups, the bowl with lemons and the lantern, plain and clear.
- No rain, no drops, no steam. The game makes those.
- Everything behind the table a little darker and softer than the table itself, so that the big cats stand out in front of it.

## 2. Then take the quiet picture apart

Every sheet is an edit of `calm.png`: same size, everything exactly where it is there. What's cut out lies on flat #FF00FF.

- `still.png`: `calm.png` without everything that moves: no people, no cook, no traders, no cats on balcony and roof, no lanterns and strings, no wooden fish, no squid, no net. What was behind them is filled in quietly. Street and table are wet and dark but **without** mirror images, the game makes those live.
- `hanging.png`: only the lanterns (every one, without strings), the wooden fish with its ropes, the five squid, the net. On magenta, exactly in place.
- `cats-1.png`: only the cook with ladle and pot, the two on the balcony, the two on the roof, the two traders with their fish. On magenta, exactly in place.
- `cats-2.png` and `cats-3.png`: the same sheet, everybody in their next pose. The ladle goes to the middle, then to the other side. The balcony cats look left, then right. The one on the roof waves, paw up, then down; the sleeping one breathes, a little rounder, a little flatter. The traders: the fish is held out, handed over, held by the other one, who's happy. Feet and pot don't move at all.
- `walkers.png`: the people with umbrellas from the picture on their own, on magenta: six of them, one per row, four walking steps each, three seen from behind and three from the front, about 60 big pixels tall, with room around them.

Please don't touch `fishy/`, `tools/art/` and `fishy-business/`, I'm putting it together there.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need while I'm away: these sheets, in this order. If I go quiet for more than three hours, put them together like this: `still.png` as the background, everything else moving on top in its place, the live light from `fishy/light.js`. Show him the street next to `1-rain-a.png` before you do the river and the catfish the same way. **Never swap his picture for an idea of ours again.**
