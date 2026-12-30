# Job 35: Fishy Business gets a living world, and much less detail

The owner has played it. He loves the idea of the game, but not how it looks: "it feels like it was just generated with ai and code thrown over it. i want the background to be alive, i want there to be less detail everywhere. the ai level of detail is overwhelming." He's right. Fry Fight and Stack Shack are built from separate pieces that all move, with big calm areas in between. Fishy Business is one very detailed painting with things on top.

So the look starts again. Rules, cats, dishes, sounds and songs stay. **The cats stay the same cats**, I turn them into clean chunky pixels myself: see `docs/look/fishy-business/new/style.png`. That's the new bar for everything, together with `docs/look/stack-shack/first-look.png` and `docs/look/fry-night.png`. Look at all three before you paint.

**How much detail.** Paint as if the whole picture had only 512 × 341 pixels, each one a clean 3 × 3 block, and about 60 colours. Faces and the lid in the middle get the detail. Everything else is big quiet shapes in two or three tones: planks without grain, walls without bricks, water in flat bands, sky in flat bands, a house has three windows and not thirty. More than half of the picture is calm. Nothing lies around for decoration. Behind the cats everything is darker, bluer and softer than they are, and only lanterns and windows are warm. If you're not sure whether something is needed, leave it out.

## 1. Three pictures of how it could look

Each 1536 × 1024, seen exactly like now: we sit at the table, my golden lid in the middle with my two cream paws beside it, the three cats from `style.png` behind the table, big, from the belly up. Copy them exactly.

- `1-boat-rain.png`: **The table stands on a small wooden boat that glides through the night market.** The edge of the boat's awning at the top with one paper lantern swinging from it. A low rail behind the cats. Then calm dark canal water with long mirror images of the lights, one little boat passing. On the other bank a quay with three simple stalls, a few small cats walking with umbrellas, plain houses with a few lit windows, a bridge further on. Light rain.
- `2-boat-fish.png`: The same boat many nights later on a wide quiet lake under a big moon. The giant catfish swims next to it: a big calm dark shape with one friendly eye on each side, half out of the water, three tiny houses with lit windows on its back. Reeds, mist, a few fireflies.
- `3-street.png`: The table stands in the street of the night market instead. Same amount of calm: one row of simple stalls across a wet street, a few small cats walking past with umbrellas, one string of lanterns, plain houses, sky.

Save them in `docs/look/fishy-business/new/`. Look at each one next to `first-look.png` and ask: is mine calmer? If not, paint it again with less in it. Push each picture as soon as it's good. The owner picks one.

## 2. People for the street

Needed whichever he picks. On flat #FF00FF, side view, all the same height (about 60 of the big pixels), clean as in `style.png`, every pose in its own cell with room around it, four walking steps per cat in a row: contact, down, passing, up.

`folk-a.png`: a cat with a red umbrella, an old one with a stick, a child with a balloon fish, a fishmonger carrying a crate.
`folk-b.png`: a lady with a paper umbrella, two friends arm in arm, a thief on tiptoes with a fish under his arm, a guard running after him.

Into `docs/look/fishy-business/new/parts/`. Then answer in `docs/REPLY.md` and look at `docs/NEXT.md` again every ten minutes: as soon as he has picked, the other sheets come.

Please don't touch `fishy/`, `tools/art/` and `fishy-business/` for now, I'm rebuilding them.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need while I'm away: the three pictures and the two sheets. If I go quiet after the owner has picked, build the new world from `docs/FISHY.md`, section "The living world", piece by piece like Stack Shack was built, and show him every place before you put it live.
