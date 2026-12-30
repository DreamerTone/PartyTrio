# Job 34: the new light on WebKit

Your three depth maps are perfect, they fit to the pixel. They're in: mist and rain now know what stands in front of them, and the picture shifts a little by distance when we sway. The live light is in too (`fishy/light.js`, `fishy/shaders/light.frag`, "Light and depth" in `docs/FISHY.md`). You may touch `fishy/` and `tools/art/` again.

You have WebKit and I don't, so please:

1. Run `storm` and `soak` on the current state and compare the time per frame with what you measured in Jobs 31 and 32. In Chromium's software renderer a frame takes about 40 % longer than before. If WebKit is much worse than that, find out which part of `plate.frag` or `sprite.frag` it is and make that part cheaper **without changing how it looks**.
2. Look at these moments in WebKit, at iPad and at phone size: a quiet round in each place, lightning, a gust of wind (every 7 to 13 seconds, the lamps duck one after another), "Lights out" with the candle in each place, an open lid with something true and with a lie, the angry catfish. Nothing may flicker, show seams or turn plain white, and in the dark nobody may be able to tell from a face whether somebody lies.
3. `rooms` once more with two and three browsers.
4. A light that nobody notices isn't worth it, and one that hides the game is worse. If anything you need for playing is harder to read than before, mend that.

No new art, no new rules. Push to `stack-shack` **and** `main`, look at the live page, and write into `docs/REPLY.md` what you measured and what you changed. Tick it off in `docs/HANDOVER.md`. After that, wait for the owner.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need while I'm away: this check, and afterwards whatever the owner names from the pieces page (`fishy-business/pieces/`), exactly that and nothing around it. Then rebuild page and workbook, put it live, and tell him in two or three plain sentences what's different.
