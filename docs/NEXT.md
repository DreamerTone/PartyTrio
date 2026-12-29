# Job 6: make every hit sing

Job 5 is checked and live, and it's a real game now. Claude played a whole match and lost 8 to 7.9 to 7.9. 1200 matches without a screen look fair and run one to two minutes, so leave the balance exactly as it is.

This job is only about how it feels and shines. No new rules, no new buttons, no new words. Nothing here changes who wins.

`game/art/fx/hit.png` is new: a comic impact star in 5 pictures, 64 by 64 each, in one row. It gives off light.

## The rule you can see

While a gull holds the fry, golden crumbs keep lifting off it and fly in a soft curve up to his own box, and the box twitches as each one lands. Somebody who has never seen the game should understand it in five seconds without reading anything. When a fry is all the way up, a brighter spark makes the same trip. If he loses the fry, the crumbs already in the air still arrive.

## Hits

- The star flashes where the beak lands, 0.03 per picture, in front of everybody, and lights them up for that moment.
- A lunge kicks the screen 2 pixels, a dive 3, both in the direction of the hit, and it settles within 0.2. A thrown fry that hits somebody kicks 3 and bursts into extra crumbs.
- The one who gets hit loses a real puff of feathers, more from a dive. They drift, turn and settle on the boards for a second before they fade.
- When a gull with 6 or more fries loses the fry, everything drops to 40 percent speed for 0.35. It has to feel like the whole pier gasps.

## Movement

- A dive leaves three pale streaks behind him. A thrown fry leaves glowing golden copies of itself, 4 of them, fading out.
- The longer somebody holds the fry, the hotter it gets: after 3 seconds a few embers rise off it, after 6 it's clearly brighter and throws sparks. It cools down the moment he loses it.
- When a gull lands on the awning, the cloth dips 2 pixels under him and springs back. When somebody lands hard on the boards, a little dust or water jumps up from the gaps on both sides.

## The storm joins in

- Gusts carry gliding gulls and the flying fry along a little, up to 35 a second, the same way the rain leans. Feathers, crumbs and embers blow with it too.
- When the giant wave hits, its spray comes over the edge of the pier in front of everybody and drains through the boards.
- When lightning strikes, the gulls and the fry throw one hard shadow across the boards for that instant.

## Quiet beauty

- At sunset two or three far gulls cross the sky now and then, just a few pixels each. At night a couple of moths circle the bulbs. In the storm the hanging bulbs swing.
- Now and then a small boat with one light crosses the horizon, and its light wobbles in the water.
- The title sign's neon really lights up the gulls and the water under it.

## Tech

- All of it is whole art pixels, lit like everything else, and drawn in the layers you already have.
- Slow motion and shake only change how it's shown. The fight itself still steps exactly the same, so a replay still matches.
- Count the particles. Even in the storm with everything going on it stays at 60 frames a second on an iPad. If something has to give, it's the number of feathers.

Watch it at normal speed and frame by frame before you push. If a hit looks messy instead of powerful, take things away until it's clean. Then update `docs/NOTES.md` and `docs/REPLY.md`, run the build, push to `fry-fight`, and stop.
