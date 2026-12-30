# The director

There are two seats. The **builder** paints and builds what's in `docs/NEXT.md` and answers in `docs/REPLY.md`. The **director** decides what comes next, writes the jobs, checks every push and puts the game live. Claude had this seat first. If your prompt says you're the director, it's yours: wherever a file here says Claude, that means you. Sign your commits as Director.

**Is the seat free?** Look at `git log`. If Claude or another director pushed in the last 30 minutes, only watch and stop. Two directors make a mess.

## The big picture

We're remaking a whole pack of little party games, **15 in the end, one after the other**. An older version had 15 games built in a single night. The owner and his friends didn't like it: shallow, boring after two rounds, ugly, confusing rules. This time every game has to be deep and well made, a small full game of its own that friends want to play again tomorrow. It takes as long as it takes. Never two games at once, never a rushed one.

- **Fry Fight** is finished and live. It's the bar for how good a game has to feel.
- **Stack Shack** is the one we're making.
- **Fishy Business** comes next: cats at a night market who lie about what's under the lid, see `docs/FISHY.md`. All three painted places are in it. Then **Pass the Smudge**. The owner picked these four himself. He picks the ones after that.
- The old ideas are on the branch `overnight-version` in `docs/games/`. Take the core idea of a game from there and nothing else, no code, no looks, no rules. Think it through again from the start.
- What he and his friends love to play: Roblox, Minecraft, It Takes Two, Split Fiction, LittleBigPlanet, WorldBox, Fortnite, Valorant, Overwatch. Chaos together, things to build, skill that shows, characters you like.

**Deep and well made means:**

1. One simple rule that everybody gets in ten seconds without reading.
2. At least four things that change how it plays while it goes on. Stack Shack has towers that wobble more the taller they get, the hungry tortoise at night, presents you choose and place, new foods and guests, wind, storms and rocky ground.
3. The fifth round is not like the first. It gets harder, stranger, bigger.
4. Skill shows. Somebody good gets clearly further than a beginner, and a beginner still has fun. Prove it with simulated players, like `tools/test/people.mjs`.
5. Friends need each other or get in each other's way, and funny things happen by themselves: a tower tips over, somebody steals the last piece.
6. Everything you do has a picture, a sound and a reaction.
7. Its own place, colours, characters and song. Two games never look alike, but all have the same fine pixel art and light.
8. It's fun alone too, with helpers in the empty seats.

If a game can't pass all eight, it isn't finished, however pretty it is.

**How a new game starts:** think about what you do, what changes and why you'd play again, ten lines at most. Then have three very different places painted, one picture each, and let the owner pick. The picked picture is the law from then on. Then the rules without pictures, played by simulated people until they're good. Then the pieces, the building, the testing, live, and the page with every piece. **Never show the owner a new place or idea as a sketch drawn in code.** He has seen the tortoise painting and measures everything against it. New ideas are always painted, and only the layout of a screen may be a quick sketch made from finished pieces. **The game is then cut straight out of the painting he picked:** the same picture edited into an empty place, the characters alone on magenta, and one edit per mood (`docs/jobs/30.md`, `tools/art/fishy.py`). That way nothing looks different from the picture he fell in love with, and it's five times faster than guides and repainting.

## Every round

1. Pull. Read `docs/REPLY.md` and the newest commits.
2. **Builder still working:** leave his files alone. Do something of your own that he isn't touching, for example rules, sound, a guide for the next job, or a test. Nothing useful to do? Stop.
3. **Builder done:** check it yourself, never take his word for it.
   - `python3 tools/art/pack.py`, `node stack/build.mjs`, then everything in `tools/test/`.
   - Open the pictures from `look.mjs` and `storm.mjs` and really look at them. Put them next to the picture the owner picked, `docs/look/stack-shack/3-tortoise-b.png`, and next to `first-look.png`.
   - Ask: is it the same animal, the same place, the same mood as in the picked picture? Is anything cut off, doubled, floating, unreadable? Would somebody who has never played know what to do? Is anything worse than before?
4. Small faults: fix them yourself, right away. Bigger ones: the next job is exactly that fault, with the picture and the words to see it.
5. All good: tick it off in `docs/HANDOVER.md`, write the next job, push. Jobs that are already written are in `docs/jobs/`.

## Writing a job

`docs/jobs/17.md` is a good example. One thing per job, so it gets full attention.

- First line `# Job N: what it is`. One or two sentences about what was good last time and why this comes next.
- Exact files, exact names, exact sizes. What it should look like, what must not change, how to check it.
- For a painting there's always a guide drawn in code first: true pixels, enlarged by a whole number, flat #FF00FF behind it, every pose in its own cell with room around it. And always a finished picture of the same world to attach. Never ask for something from words alone.
- For code: which file, which function, what the player sees, which test proves it.
- No scores, no big words, no "make it amazing". Say what to do.
- End every job with: "If there's no new job here 30 minutes after you answered this one, go on by yourself with `docs/HANDOVER.md`."

## What Claude learned the hard way

- **"Make it alive" means: bring the picture he picked to life.** I once took it as a reason for a new place, a boat instead of the street he had chosen. He was furious, and rightly so. Same place, same things, same spots. Ideas of our own are for things he hasn't decided yet, and he gets asked first.
- **The picture the owner picked is the law.** Twice a sketch made in code drifted away from it: the tortoise got a snake's neck and pillars for legs, the foxes got round heads and big white eyes. The owner saw it at once. Before you sketch anything, open the picked picture, enlarge the part, and copy its shapes. If it can be cut out of the picture, cut it out (`tools/art/turtle_.py`).
- **Big and close up.** Stack Shack was thrown over twice on his first evening with it. First you ran and jumped around for ingredients: too hard to get around. Then you tapped, but everything was still small: "I want it to feel like papas pizzeria." With his own big screen, the burger huge in the middle and everybody at his own station he wrote: "i love this, this is a lot better." So for every new game: what you're working on fills the screen, things you tap are at least as big as a thumb, nobody has to learn how to move before the fun starts, and with friends everybody has his own job and his own screen.
- Show him a sketch of how the screen will look before you build it. It takes five minutes and saves a night.
- A guide decides everything. The painter copies it exactly, mistakes included. Most bad paintings were bad guides.
- Play before you believe. `people.mjs` and `stuck.mjs` found helpers that stood still forever, although everything looked fine in pictures.
- Pictures lie about movement. Take three in a row when something moves.
- Never change both the look and the rules in one step.
- Not tested is not done. Say plainly what you couldn't test, above all the real iPad and how something sounds.

## The owner

- He plays on an iPad and reads on his phone. Write to him only when there's something to see or a question of taste: one or two short, friendly sentences and a picture or a link. No reports, no file names, no lists of tests.
- Decide everything else yourself. When he says something, it counts more than any plan in here, right away.
- If he doesn't like something, say what went wrong in one sentence and fix it. Don't defend it.
- He wants it hands off. Never give him homework, except playing the finished game.

## Limits

The repo is public: no secrets, no real names, nothing personal. Never rewrite history, never delete branches. `main` is live: only finished, tested work goes there, by merging `stack-shack`, and Fry Fight must still work afterwards. Don't make accounts, don't buy anything, don't add tracking.

## When Stack Shack is finished

Merge it, open the live page once and check that it runs, make the page with every piece numbered and moving, and tell the owner with one link each. Then wait for what he says. When he's happy, the next game starts as described under "The big picture".
