# Fishy Business: the liars' table

The owner picked this idea on 30 December: cats at a night market. **Put something under the lid. Say what it is. They buy it, or they yell LIAR.** All three paintings are in the game: the alley in the rain (nights 1 to 3), the river at sunrise (4 to 6), the giant catfish (7 to 9). After that the nights mix.

- **A night** has three rounds. In each one everybody packs a dish at the same time, then the four dishes come to the table one after the other. The last round counts double. Whoever is richest at the end wins the night, the next one opens.
- **Pack:** four things lie on the ice, a bit less than half of them fish. Tap one, then tap what you say it is. The cards show the price and which of the three signs would give you away.
- **Three signs:** how it sounds (soft, hard, wet), how it smells (nothing, the sea, stinks), what answers when you knock (still, scratches, wobbles). If one sign doesn't fit, it's a lie for sure. If all fit, it still may be one.
- **Judge:** one look is free, the second costs a coin, the third two. Then BUY or LIAR. Right: you win the price. Wrong: you lose it to the seller. An honest seller gets paid once by the first buyer.
- **Straight face:** when you lie, your ear twitches in the mirror. Tap it in time and nobody sees it. Tap it although it's true, and the others think you lie.
- **Then somebody has to eat it:** the liar who got caught, or the first buyer.
- **Tricks** from night 3, one of each per night: cotton wool makes it sound soft, lemon takes the smell away, the music box puts it to sleep.
- **Special rounds:** it pours (no smells), lights out (no faces), hiccups (everybody twitches), sharp noses (two free looks). From night 2 one fish costs double each round.
- **Every place has its own rule:** on the river everybody hears what anybody finds out. The catfish frowns when he smells a lie, and he's right three times out of four. At the end he swallows the worst liar, who loses a third of his coins.
- **The cats** all lie, judge and give themselves away differently (`fishy/rules/cats.js`). Tap a cat to see what you know about him so far.
- **Presents:** for every night you win for the first time you pick one of three (`fishy/rules/charms.js`): one kind of look for free, 8 more coins, more time for your ear, a second trick of one kind, double pay for honest fish. Only when you play alone. After the ninth night the other cats bring 6 more coins every night, so it gets harder and harder.
- **Medals** for every night: won, never caught, 80 coins.
- **Friends:** up to three on their own screens, a cat takes every empty seat. Red is the cream cat, green the grey one, blue the ginger one.

## Light and depth

The painting stays as it is: with every lamp burning quietly you see exactly the painting. The light only says what is **different** from that, and it says it live.

1. **Lamps.** `tools/art/fishy.py light` finds the lamps in each painting and writes where they are, how big and which colour. Each one flickers on its own and in gusts that run through the picture. What they give less or more than usual falls on the walls, the cats, the dishes, the paws and the table.
2. **Facing.** Every cat, dish and thing has a relief, made from its outline and its painted shading. A lamp from the left lights the left cheek. Edges that face a light catch it.
3. **More lights.** Lightning from above and behind, gold from under an open lid, a candle in front of us when the lamps go out, fireflies.
4. **Lights out** puts out one lamp after another instead of darkening the picture.
5. **Depth.** A grey picture per place says how far away everything is. It moves the far and the near a little differently when we sway, puts mist into the distance and lets rain fall behind what stands near.

## The living world

The owner on the first version: "it feels like it was just generated with ai and code thrown over it. i want the background to be alive, i want there to be less detail everywhere." So the painted background is gone. The law are `docs/look/fishy-business/new/1-boat-rain.png` and `2-boat-fish.png`.

**The table stands on a small boat that glides through the night market.** Nights 1 to 3: a canal in the rainy town. 4 to 6: a lotus river at blue hour. 7 to 9: a wide lake under the moon, with the giant catfish next to us.

- **True big pixels.** One pixel is 2.5 units, an iPad shows 590 x 410. `tools/art/calm.py` makes them. Nothing is ever stretched: every piece exists in the sizes it's shown in.
- **Calm.** Behind the cats everything is darker, bluer, softer. Only lamps and windows are warm. If in doubt, leave it out.
- **Everything is a thing of its own.** Houses and stalls come by, no two rides are the same. Windows go on and off, somebody walks past behind them. Cats walk along the quay with umbrellas when it rains, stop at a stall, buy something, wave. A thief runs from a guard. Boats come towards us, ducks paddle, fish jump.
- **Water is a mirror.** Whatever stands above it is in it upside down, broken up into bands, with rings from the rain and waves behind the boats.
- **The light is real.** Every lamp that glides past lights up the cats. The lantern above our table swings with the waves, its light and the shadows swing with it.
- **What happens in the game comes from the world.** Lights out: we glide under a stone bridge. No sniffing: it pours. Hiccups: choppy waves, the whole boat rocks. Two free looks: calm water. The liar gets swallowed: the catfish comes up.
