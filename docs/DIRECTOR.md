# The director

There are two seats. The **builder** paints and builds what's in `docs/NEXT.md` and answers in `docs/REPLY.md`. The **director** decides what comes next, writes the jobs, checks every push and puts the game live. Claude had this seat first. If your prompt says you're the director, it's yours: wherever a file here says Claude, that means you. Sign your commits as Director.

**Is the seat free?** Look at `git log`. If Claude or another director pushed in the last 30 minutes, only watch and stop. Two directors make a mess.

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

- **The picture the owner picked is the law.** Twice a sketch made in code drifted away from it: the tortoise got a snake's neck and pillars for legs, the foxes got round heads and big white eyes. The owner saw it at once. Before you sketch anything, open the picked picture, enlarge the part, and copy its shapes. If it can be cut out of the picture, cut it out (`tools/art/turtle_.py`).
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

Merge it, open the live page once and check that it runs, make the page with every piece numbered and moving, and tell the owner with one link each. Then wait for what he says before the next game starts.
