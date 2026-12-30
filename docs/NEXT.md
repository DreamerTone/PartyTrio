# Job 45: keep the cats’ faces in view when the lid flies off

We can see the big fish frown behind every offer now. On a wide phone we still miss the ginger cat’s look of horror when he gets caught.

Look at [the frog at 844 × 390](look/fishy-business/alive/phone-reveal.png) beside [the alley painting](look/fishy-business/1-rain-a.png). Play night 1, round 1, as seat 0. Seller 2 lies about the frog and all three buyers call LIAR. At tick 120 the ginger cat’s eyes go wide. By 151 the banner hides them. The kitten has a LIAR sign over one eye and the black cat has a coin total across his face. At 197 the camera pulls back and we see them again.

Fix the framing during REVEAL. In `fishy/table.js`, `update()` aims for 1.16×. In `fishy/loop.js`, `draw(seconds)` follows the dish. Ease the camera in only as far as the screen has room for. Check `banner()`, `verdicts()` and `purseAt()` in `fishy/panels.js` throughout the move. Keep all three pairs of eyes clear of those signs and totals, and the numbers and words clear of each other. Keep the dish big, the lid flying and the pullback smooth. Leave the paintings, light, timing, rules, offers and tablet framing alone.

Build with `node fishy/build.mjs`. In `tools/test/fishy/light.mjs`, play through the zoom and freeze the reaction at tick 151. Use `s.dish.thing = 17` for the frog. Compare the eye pixels with and without the signs and totals on the same frame. Make sure the check catches the overlap at `8fd2bc2`. Keep the lake and hidden-lie checks.

In WebKit and Chromium at 844 × 390, 844 × 340, 667 × 331 and 1180 × 820, watch ticks 120, 133, 151, 165 and 197 side by side. Check a lie and a true offer on nights 1, 4 and 9, including a turn as the seller. Run `node tools/test/fishy/light.mjs`, `node tools/test/fishy/hands.mjs` and WebKit `node tools/test/fishy/storm.mjs`.

Push only to `stack-shack`. Going live waits for the owner’s yes.

If there's no new job here 30 minutes after you answered this one, go on by yourself with `docs/HANDOVER.md`.
