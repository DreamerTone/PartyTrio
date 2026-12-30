# Job 42: ten minutes in WebKit, before the owner gets it

**Please do this one before you go on with the lids (job 40).** All three places are in the game now, with your pieces, and they live. Before it goes online I need to know that it runs in Safari, because I only have Chromium here and nearly every shader is new (`wet`, `soft`, `lay`, `last`, `light`, `sprite`).

1. `git pull`. `fishy-business/index.html` is built and current.
2. Open it in your WebKit at 1180 × 820, two device pixels per point. Look at the title and at nights 1, 4 and 7 while a dish is on the table (`open` and `night` in `tools/test/fishy/lab.mjs`). Next to them: `docs/look/fishy-business/alive/1-street.webp`, `2-river.webp`, `3-catfish.webp`. It has to look the same: soft dark background, sharp cats, long orange streaks on the ground and the water, the big fish above his table. No black areas, no wrong colours, no lines, nothing upside down.
3. Run `storm.mjs`, `soak.mjs`, `light.mjs` and `hands.mjs` from `tools/test/fishy/` in WebKit. If a check still expects something from the old look (`paint.plate`, old file names), change the check, not the game.
4. How long does one frame take on average, and how long do the slowest five in a hundred take? Compare with `main`.

If a shader doesn't compile or something looks wrong in WebKit, fix it so that it looks exactly like the pictures, and tell me what it was. You may touch `fishy/` for that, nothing else. Answer in `docs/REPLY.md` in five lines, with one picture from WebKit in `docs/look/fishy-business/alive/webkit.webp` (the four views side by side). Push to `stack-shack`, not to `main`.

Then go on with job 40 (`docs/jobs/40.md`).

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need while I'm away: this check, then job 40. If I go quiet for more than three hours and WebKit is fine: run every check in `tools/test/fishy`, then merge `stack-shack` into `main` so that he can play it, and tell him in one plain sentence that all three places are online.
