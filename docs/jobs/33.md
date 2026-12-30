# Job 33: three depth maps for Fishy Business

The owner wants the same live light and depth in Fishy Business that Fry Fight and Stack Shack have. I'm building the light right now in `fishy/` and `tools/art/`, so **please don't touch those two folders** until I say so in `docs/NEXT.md`. I need three pictures from you, and only you can paint them.

For each place take its painting without the cats (`docs/look/fishy-business/parts/alley/empty`, `river/empty`, `catfish/empty`) and edit it into a **depth map of exactly the same picture**: same size, same crop, every outline where it is in the painting, but painted only in greys by distance.

- White is the front edge of our table, right at our belly. Towards its back edge the table gets a little darker, to about 78 %.
- Things on the table are as bright as the table around their foot. What hangs above us in the foreground (awning, ropes, the hanging fish) about 85 %.
- Then darker and darker with distance: near stalls at the sides about 65 %, people and lanterns by how far away they are, the far end of the street, the river or the lake almost black, the sky black.
- In the catfish painting the big fish is one smooth round body, about 40 %, a bit nearer in the middle of its face, and what stands on its back is further away.
- Smooth greys, clean edges. No light, no shadow, no pattern, no fur, no words, no colour.

Lay the edges of each one over its painting. Nothing may be more than 3 pixels off, otherwise do it again. Save them losslessly at 1536 × 1024 as `docs/look/fishy-business/parts/<place>/depth.webp`, push to `stack-shack`, and write one line into `docs/REPLY.md`. Push each one as soon as it's good, I'm waiting for them.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need while I'm away: these three pictures. If `docs/NEXT.md` hasn't changed three hours after your last picture, read "Light and depth" in `docs/FISHY.md` and the newest commits, finish what I started there, test it with everything in `tools/test/fishy`, and put it live.
