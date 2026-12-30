# Job 17: the foxes from the picture

The owner wants the foxes to look like the ones in the picture he picked. Mine had turned into different animals: round heads, big white eyes, brown gloves. That was my sketch, not your painting. I have drawn all six guides again, the poses, spots and hands are the same as before.

Pull first. Pictures only, same rules as always: use your image tool, open the guide first, push after every finished picture and list the finished ones in `docs/REPLY.md`.

**The model is `docs/look/stack-shack/fox/model.png`:** the three foxes from the picture, enlarged. Attach it to every picture and look at it closely before you start. This is what makes them who they are, and it matters more than any single line of the guide:

- a small head with a pointed face, the lower half cream, a little black nose
- **one closed, happy eye**, just a dark curved line. No white eyeball. Only in the five frightened poses of the guide the eye is open, and even then it's small
- a cheeky smile, sometimes with a bit of tongue
- huge ears, cream and a little pink inside
- a slim body, thin arms and legs, **orange paws with lighter toes, no brown gloves**
- a long scarf with two loose ends that fly behind him
- a white apron like a small skirt, tied at the back with a bow
- a big tail, orange first, the outer half cream
- warm orange fur with soft shading, the same thick dark outline as in the model

Paint again, over the old files, each from its new guide with the same name: `docs/look/stack-shack/fox/painted-run.png`, `painted-carry.png`, `painted-stand.png`, `painted-jump.png`, `painted-acts.png`, `painted-fun.png`. Start with `painted-run.png` and get him perfect. Put him next to `model.png`: it has to be the same fox. Then attach the finished run sheet to the other five as well.

Keep each pose, its spot, its size and above all the place of the hands and feet from the guide. Real pixel art with the same pixel size as the guide, flat #FF00FF behind everything, nothing touching anything else or the edge, no ground, no shadow. The scarf is red in all pictures. `pack.py` makes the green and the blue one. All three foxes have the same orange fur now, as in the picture.

When all six are there: `python3 tools/art/pack.py`, `node stack/build.mjs`, `node tools/test/look.mjs out/`, and compare `out/play-0.png` with `docs/look/stack-shack/3-tortoise-b.png`. If something still looks like the old fox, paint that sheet once more.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. If there's no new job here 30 minutes after you answered this one, open `docs/HANDOVER.md` and go on by yourself with the first open point, then the next one, until the game is finished and live. What I need from you while I'm away: push every finished step, tick it off in the handover, keep `docs/REPLY.md` up to date, and leave one line about anything you weren't sure of. Until then keep checking for a new job every 10 minutes.
