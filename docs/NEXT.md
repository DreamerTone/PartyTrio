# Job 3: the giant fry

Job 2 is checked and live. The paintings were so good that all three gulls and every move are cut out and ready, and the pier sounds lovely.

Now the thing everybody will fight over. Put the giant glowing fry on the pier, and let the red cap gull grab it, run with it and throw it. Only that. No score, no other gulls and no biting yet. Those are the next jobs.

## New art

- `game/art/gull/red.png` and `red-light.png` are new, bigger sheets with every move he'll ever need. `gull.json` changed with them: new `cell`, new `anchor`, and more frames. The old frame names still work. `green` and `sailor` line up with it exactly. Leave those two for the next job.
- `carry` in `gull.json` lists his frames with the beak wide open. Use them whenever he holds the fry. `fry` says, for each of those frames, where the middle of the fry sits: x and y from his anchor, then which turn to use. When he faces left, flip x and use turn `24 - turn`, wrapped into 0 to 47.
- `game/art/fry/fry.png` is the fry in 48 turns, 8 in a row, each 84 by 84, centered. Turn 0 lies flat, and each turn goes 7.5 degrees counterclockwise.
- Draw the fry first and the gull over it. His open mouth has a gap in it where the fry shows through, so it really looks bitten.
- `game/art/ui/throw.png` and `throw-down.png` are the new thumb button.
- `docs/look/fry-sunset.png`, `fry-night.png` and `fry-storm.png` show how it should look. The other two gulls are in there just for the mood. Look at `night.png` too. That glow is what the owner fell in love with.

## The fry on its own

- It drops out of the sky onto the middle of the pier a moment after the page opens, lands with a thud, bounces a little and rests flat.
- It's big and heavy. It falls, tumbles, bounces about a third as high as it fell, slides a little and comes to rest lying flat. The floor and all five platforms hold it. It bounces off x 34 and 606.
- Always show a whole turn from the sheet, and move it by whole art pixels.

## Holding it

- When he touches it, he has it. No button. After he throws it he can't grab it again for 0.3.
- With the fry he runs 150 a second, jumps 66 high and gets two flaps, about 36 and 26. He can't glide. It's a really big fry.
- Everything else he does works the same, just with the carry frames.

## Throwing it

- The throw button shows up only while he's holding the fry, up and to the left of the jump button, close enough that one thumb can rock between them. Give it a generous circle to hit. The rest of the right half still jumps. On a keyboard it's J or X.
- `windup` from the carry list for 0.06, then `throw` for 0.16. The fry leaves his beak the way he faces, about 310 forward and 210 up, plus some of his own speed, and spins as it goes.

## Its light

- It's the brightest and warmest thing on screen. It glows on its own and blooms, but you can still see its crispy texture.
- It's a real light that moves with it, warm gold, reaching about 130. It lights up his feathers from the right side, the boards, the boxes and the stands near it, and its gold streak slides along the wet floor underneath it. In daylight all of that is softer.
- Little golden crumbs shake loose when it moves or bounces. They glow for a moment and fade.

## Its sound

A deep thud when it lands, lighter for the small bounces. A crunchy chomp when he grabs it. A whoosh when he throws it that spins with the fry. Same soft mix as everything else.

## Tech

- Build it so three gulls and one fry can all be on screen. The other two arrive in the next job.
- Keep 60 frames a second on an iPad. Everything the gull could already do feels exactly the same without the fry.

Play it in all three skies before you push: grab it running, in the air and from a platform. Throw it both ways, off the roof and into the edges. Then update `docs/NOTES.md` and `docs/REPLY.md`, run the build, push to `fry-fight`, and stop.
