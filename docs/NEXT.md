# Job 4: the fight

Job 3 is checked and live, and the fry is gorgeous. Now give it three owners. Add the green gull and the sailor gull, let everybody bite and dive bomb each other, and make the other two play for real. No score, no start or end yet. The three of them just fight over the fry forever.

There are two parts again. Push part 1 as soon as it's painted and write "Job 4 part 1 done" in `docs/REPLY.md`, then go straight on.

## Part 1: one picture

Repaint `docs/look/gull/7-signs.png` as **`docs/look/gull/painted-signs.png`** with your image tool. It's the title sign and five small signs, made from rough old pier planks with rusty bolts, scratches, a bit of salt and a frayed rope holding up the big one. The letters are real glass neon tubes, like the fries sign and the fish sign in `docs/look/night.png`: bright, a little uneven, held on by small brackets, and drawn as if they're switched on but without any glow around them, because the game adds the glow. FRY is golden yellow, FIGHT is hot pink, PLAY and AGAIN are golden, FRIENDS and SHARE are cyan, and the X is pink. Spell every word exactly like the guide. Same spots, same sizes, same pixel size, same rules as your other sheets, flat #FF00FF behind.

Everything below is part 2.

## One small fix first

While he carries the fry he can't go past x 90 or 550, and that feels like an invisible wall. It also keeps him off the higher boxes and the left end of the roof. Let him go everywhere he can go without it, 34 to 606. It's fine if the tip of the fry pokes out past the edge of the picture.

## One button, two jobs

- When he isn't holding the fry, the button where `throw` was shows `bite-red.png` (with `bite-red-down.png` while it's pressed). When he is holding it, it's `throw` again. Same spot, same thumb, J or X on a keyboard. It never does anything else.
- **On the ground he lunges.** Straight ahead about 60 in 0.16, frame `lunge`, beak first. Then `skid` for 0.14 before he's back in control. He can jump out of the skid.
- **In the air he dive bombs.** Down and forward at 45 degrees, 430 a second, frame `dive`. If he hits a gull he bounces up off him about 40 high and gets one flap back. If he misses and hits boards, his beak gets stuck. Loop `stuck` for 0.45, legs kicking, then he pops out. That's the price of a miss, and it should be funny.
- If he bites or dives into the loose fry, he simply has it.

## Getting hit

- A hit sends him flying away from whoever hit him, about 230 sideways and 190 up. Frame `hit`, turned a quarter turn every 0.07 so he tumbles. Quarter turns keep every pixel perfect.
- If he had the fry it pops out of his beak, straight up about 90 high. He can't grab it again for 0.6. Everybody else can after 0.12, so there's a scramble.
- When he lands he's on his back, dizzy. Loop `dizzy` for 0.5 with three tiny stars circling his head, then he's up. After that nobody can hit him for 1 second, and he flickers so you can see it.
- The moment of the hit freezes the two of them for 0.06, flashes the one who got hit white for a single frame, and throws a burst of feathers. The screen kicks 2 pixels the way the hit went. It should feel like a pillow fight with a hammer in the pillow.
- A thrown fry that hits somebody in flight counts as a hit too, and the fry bounces up off his head.
- Gulls run past each other freely. Only bites, dives and the flying fry hurt.

## The other two

They use the same moves, the same speeds and the same rules as the player. They never cheat. They only "press buttons" through the same kind of input the thumbs give.

- **Green beanie is a jumpy thief.** First to every loose fry. Once he has it he panics, goes for high places and flaps like mad. He'd rather run than fight.
- **Sailor hat is a grump.** He wants whoever has the fry. He likes to get above them and dive bomb, and he misses often enough to get stuck.
- When the fry is loose they run to where it will land, not to where it is. When one of them holds it, he keeps away from the others, uses the boxes, the awning and the roof, and doesn't trap himself in a corner. If somebody is right on him he might throw it over their heads and chase it, or throw it at them.
- They're beatable and they feel alive. They need 0.25 to 0.4 to react, they don't aim perfectly, and they take a breather between attacks. They never both go for the player at the same moment. A decent player should have the fry around a third of the time. Someone who has never played should still get it often.
- They look where they're going and at the fry, and stand around for a beat now and then. They never jitter, shake or bump against a wall.

## So the player never loses himself

`game/art/ui/you.png` is a small arrow. It bobs over the player's hat for the first 4 seconds and for 1.5 seconds each time he gets up after a hit. Nobody else has one. The player is drawn in front of the other two.

## Sound

A sharp snap for the lunge, a falling whistle for the dive, a solid comic bonk with feathers for a hit, and a wobbling "doinng" when a beak gets stuck. Dizzy gulls make a sad little squawk. The other gulls' footsteps and wings are quieter than the player's. Each gull squawks in his own voice.

## Tech

- Friends will play this online later, so keep the whole fight in one plain state: three gulls, the fry, the bots' thoughts and the random seed. Step it at a fixed rate from three inputs and nothing else. Drawing, sound and particles only read it. The same start and the same inputs must always give the same fight.
- Keep 60 frames a second on an iPad with everything going on in the storm.

Let the bots fight for ten minutes before you push and watch what they do. Then play against them yourself in all three skies. Fix anything dumb, stuck or unfair. Then update `docs/NOTES.md` and `docs/REPLY.md`, run the build, push to `fry-fight`, and stop.
