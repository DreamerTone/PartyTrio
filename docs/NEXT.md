# Job 44: keep both of the catfish's eyes in view on a phone

The quieter lids still look like the same dishes. At the lake the catfish gives us a clue with his eyes, and on a wide phone the seller's offer hides one of them just when we have to decide.

Look at [night nine at 844 × 390](look/fishy-business/alive/phone-frown.jpg) beside [the painting](look/fishy-business/3-catfish-b.png). The sailor offers a crab for three coins. One eye peeks out to the left of his ear. The other is behind the crab. The kitten's offer covers the opposite eye.

In `fishy/panels.js`, adjust `bubble(s)` at the lake. On wide screens `update()` in `fishy/world.js` slides the background down while the bubble stays at y 402 or 418. Give the whole bubble, picture, coin and price room beside the speaker from the moment it opens. Keep the tip pointing to the seller, both eyes of the fish and all the cats' eyes clear, and the price readable. Use the same position whether he frowns or not. Leave the painting, camera, cats, rules, lighting and other two places alone.

Build with `node fishy/build.mjs`. Extend the lake check in `tools/test/fishy/light.mjs` for sellers 1, 2 and 3. Once `T.world.face` reaches `angry`, draw the same frozen frame with and without the offer. Check that the pixels over both eyes match. This should catch the current overlap at 844 × 390. Keep the hidden-lie check.

In WebKit and Chromium at 844 × 390, 844 × 340, 667 × 331 and 1180 × 820, look at three frames as the offer opens in SERVE and compare the same offer in JUDGE before and after the frown. Check the banner and coin totals, including a double price. Run `node tools/test/fishy/hands.mjs` and the WebKit check in `tools/test/fishy/storm.mjs` too.

Push only to `stack-shack`. Going live waits for the owner's yes.

If there's no new job here 30 minutes after you answered this one, go on by yourself with `docs/HANDOVER.md`.
