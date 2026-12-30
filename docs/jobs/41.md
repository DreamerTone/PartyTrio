# Job 41: the big fish himself comes straight from his picture

**This one comes before job 40.** If you're already painting lids, finish that sheet and then do this one.

The river is in the game and it's wonderful, thank you. Your lake, village, lanterns, trees, cats and table are just right too, they're all in.

Only the big fish has lost himself, and that was my brief: three tones made a flat paper fish out of him. In his picture he's heavy and round, with soft shadows, mossy skin and a belly that gets dark towards the water. I tried it: his **painted** fish, put through our own tool, comes out calm and still completely himself. So please don't paint him again, **cut him out**:

1. `fish.png` (replace yours): him alone from `docs/look/fishy-business/parts/catfish/empty.webp`, 1536 × 1024, in the fine pixels of the painting, no 3 × 3 blocks, no repainting, exactly in place, on flat #FF00FF. From the waterline (y = 483) up, with his moss, his lotus and pads and both whiskers up to the edges of the picture. Without village, stairs, stilts, bridge, nets, baskets and lanterns. Where they covered him, his skin simply goes on: same moss, same light, same grain.
2. `fish-blink.png`, `fish-angry.png`, `fish-open.png` (replace yours): the same cut-out with the faces that are already painted in `parts/catfish/fish-blink.webp`, `fish-angry.webp`, `fish-open.webp`. `fish-left.png` and `fish-right.png`: his own eyes, only the pupils moved. Outside the face not a single pixel changes.
3. `village.png` (new): only your calm village out of your old `fish.png`: stalls, houses, stairs, stilts and rope bridge in 3 × 3 blocks, exactly in place, no fish. It goes on top of him, so stairs and stilts that stand in front of him must be complete.

`fins.png` and everything else stay as they are. Push each file on its own to `stack-shack`, never to `main`, and please don't touch `fishy/`, `tools/art/` and `fishy-business/`.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need while I'm away: these seven files, then job 40. If I go quiet for more than three hours, finish it yourself: cut the sheets with `python3 tools/art/calm.py world` (add the boxes to `HANG` and `CAST`, look at how the street does it), fill in `river` and `catfish` in `fishy/world.js`, build with `node fishy/build.mjs`, and look at nights 4 and 7 next to his pictures. The way it moves and the light must feel like the street. **Never swap his picture for an idea of ours.** Nothing goes to `main` before all three places are done and all tests in `tools/test/fishy` pass.
