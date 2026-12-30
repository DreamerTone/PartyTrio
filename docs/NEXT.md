# Job 39: the river and the giant catfish, quiet and alive

The owner on the street, made from your sheets: **"perfect"**. Thank you, you painted that so well. Now his two other pictures get exactly the same treatment: `docs/look/fishy-business/2-river-a.png` and `3-catfish-b.png`. They are the law: same camera, same places, same things in the same spots, same colours, same mood. Only quieter, and taken apart so that everything can move.

Same way of painting as `calm/alley/` in every respect: 1536 × 1024 PNG, one big pixel is a 3 × 3 block, hard edges, about 64 colours, plain surfaces, big clear shapes. What's cut out lies on flat #FF00FF, exactly where it is in `calm.png`. Push every sheet on its own to `stack-shack`, never to `main`. River first, all of it, then the catfish: while you paint the second one, I bring the first one to life.

**One change from the street:** paint the background just as sharp and as bright as the rest. The game makes it dark and soft by itself now, live.

**Things that move need room.** Two moving things never touch each other on a sheet: leave at least three big pixels of magenta between them, even if they overlap in the picture. If one hides behind another, paint the whole thing.

# A. The river: `docs/look/fishy-business/calm/river/`

1. **`calm.png`**: edit `parts/river/empty.webp`. All there: the willow, the fish stall on its stilts, the houses with green roofs, the pink sunset with the low sun, the thin moon, the hills, the bridge with its six cats, the boats with their rowers, the floating lanterns, water lilies, koi, the three empty boats at the table, the table with teapot, cup, lemons, dumplings, lantern, vase and lotus basket. Quieter: water in calm teal bands without any sparkle, no brick walls, no wood grain, roofs in broad rows, leaves as clear shapes, half as many lilies and only 10 floating lanterns. The table: plain planks, no puddles.
2. **`still.png`**: `calm.png` without anything that moves: no willow strands (trunk and thick branch stay), no floating lanterns, no lilies, no koi, no boats at all, nobody on the bridge, no hanging fish, no hanging lanterns, no lantern on the table, no mist. Everything behind them is filled in quietly. Water and table without mirror images, the game makes those.
3. **`hanging.png`**: 12 to 14 willow strands of different lengths, each one alone, top end cut straight; the four fish hanging in the stall; every hanging lantern on stall and houses; the lantern on the table.
4. **`floating.png`**: the 10 lanterns that float on the water, without mirror images; every water lily: 10 to 12 groups of pads, about half of them with a pink flower.
5. **`boats-1.png`, `boats-2.png`, `boats-3.png`**: all boats out on the water, each one whole with its rower, baskets, flowers, jars and oar: the stall keeper's boat, the three rowers, the one with the jars, and 4 tiny ones far away. In the three sheets the oar goes forward, down, back, and the rower leans along. Hull and cargo don't move by a single pixel.
6. **`seats.png`**: the three empty boats at our table, where the big cats sit. Whole, each one alone, in place.
7. **`walkers.png`**: the six cats from the bridge seen from the side, walking to the right: 6 rows, 4 steps each, laid out exactly like `calm/alley/walkers.png`. One carries the umbrella, one a basket.
8. **`koi.png`**: 3 koi (orange and white, white with spots, gold), seen from above, swimming to the left: 3 rows, 4 swimming poses each, about 45 big pixels long, the tail bends softly.

# B. The giant catfish: `docs/look/fishy-business/calm/catfish/`

1. **`calm.png`**: edit `parts/catfish/empty.webp`, but look at `3-catfish-b.png` for the mood. All there: the enormous friendly fish with the village on his back, both stalls, houses, stairs, rope bridge in front of the moon, his long whiskers as the rope for the red lanterns, willows, reeds, lotus, the table with the green runner, bottle, cup, lotus candle, basket and lantern. Quieter: his skin in three broad tones with a few big moss patches instead of a thousand dots, his belly with six or seven calm folds. Water dark and plain. Below the water you see him only as a slightly lighter shape, with his two fins. The runner has one simple wave pattern.
2. **`still.png`**: the lake at night without him: sky, moon, clouds, a quiet dark row of trees far away, dark water, the willow trunks and branches left and right, the empty table with bottle, cup, basket and runner. No fish, no village, no lanterns, no strands, no reeds, no lotus, no candle, no lantern. No mirror images.
3. **`fish.png`**: only him, whole, with whiskers up to both edges of the picture, moss and lotus on his head, and his village, but without its cats, hanging lanterns, nets and baskets. From the waterline up.
4. **`fish-blink.png`, `fish-angry.png`, `fish-open.png`, `fish-left.png`, `fish-right.png`**: the same sheet, only the face is different: eyes closed; a grumpy frown, so clear that you see it on a phone; mouth wide open, big enough to swallow a cat; pupils to the left; pupils to the right. Outside the face not a single pixel changes.
5. **`fins.png`**: his body below the water without fins, and the two fins, three separate things. Slightly lighter than the water, very quiet.
6. **`hanging.png`**: the eight red lanterns from his whiskers, the small yellow lanterns of the village, the nets and baskets that hang there, 10 to 12 willow strands, the lantern and the lotus candle on the table.
7. **`floating.png`**: the lotus and lily groups on the water, and the reeds in 4 clumps, each one alone.
8. **`cats-1.png`, `cats-2.png`, `cats-3.png`**: everybody in the village, in three poses like in the street: the stall keepers offer their goods, one waves, one carries, one looks at the moon. Feet stay.
9. **`walkers.png`**: three cats with baskets from the side, walking to the right: 3 rows, 4 steps each, small enough for the rope bridge.

Put every sheet back over `still.png` before you push it: together they must look like `calm.png` again. Please don't touch `fishy/`, `tools/art/` and `fishy-business/`, I'm working there.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need while I'm away: these sheets, in this order. If I go quiet for more than three hours, finish it yourself: cut the sheets with `python3 tools/art/calm.py world` (add the boxes to `HANG` and `CAST`, look at how the street does it), fill in `river` and `catfish` in `fishy/world.js`, build with `node fishy/build.mjs`, and look at nights 4 and 7 next to his pictures. The way it moves and the light must feel like the street. **Never swap his picture for an idea of ours.** Nothing goes to `main` before all three places are done and all tests in `tools/test/fishy` pass.
