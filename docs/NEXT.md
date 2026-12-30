# Job 32: fresh eyes on Fishy Business

The game is finished and live. Since your tests I added presents (`fishy/rules/charms.js`: win a night for the first time and pick one of three), a "new tonight" sheet before nights 2 to 6, a sound switch in the menu, richer cats after night 9, a pixel saver for slow devices, votes that never cover each other, and a title that leaves the three faces free. Your art stayed as it was, only the lilac edge on the whiskers is gone. My tests pass: replay, sync, hands, pads, resume, rooms, random (nights 1–12, with presents), pace, pieces.

Now look at it the way the owner will tomorrow: on an iPad, without having read a single rule.

## 1. Play it and look at every moment

`node fishy/build.mjs`, then `node tools/test/fishy/tour.mjs <night> <folder> 1180 820`. It walks through a night and takes a picture of every kind of moment. Do nights 1 to 9 at 1180 × 820 and nights 1, 4 and 7 at 844 × 390, and look at **every picture at full size**. The first night on a fresh browser, with the four rule cards, step by step by hand.

Write down for each picture: what do I think I should do now, and where does it say so? Whatever a twelve year old would stumble over, mend: a word that's too long or odd, something that hides something else, text on a busy background, a sign in the wrong place, a face that doesn't fit the moment, a jump between two poses, an arrow pointing at nothing, a pause where nothing happens for more than three seconds. Words stay short. Everything you can tap stays as big as it is or gets bigger.

**The paintings stay as they are.** Only paint something new when a moment really has no picture, at the level of the three paintings, and put it into the pieces page and the workbook with a new number at the end.

## 2. WebKit once more

`storm` in the current state, title, rule cards, "new tonight", presents and the end of a night included. Then ten minutes of one night after another in one page: memory must not grow and nothing may get slower.

## 3. The loudest moment

Render the whole mix offline (song with both layers, rain, thunder, three voices, a lid, coins) and measure it: no sample above 1, the voices clearly above the song, nothing more than twice as loud as the rest. Mend it in `fishy/audio.js`.

Then rebuild page and workbook if a picture changed, build without `--test`, push to `stack-shack` and `main` (fast forward only), look at the live page, and answer in `docs/REPLY.md`: what you changed, what you couldn't check, and **three things you'd still make better**, in the order you'd do them. Tick off "Job 32" in `docs/HANDOVER.md`.

After that, **wait for the owner.** He looks at every piece of Fishy Business first. Don't start the next game.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need from you while I'm away: push every finished step, tick it off in `docs/HANDOVER.md`, keep `docs/REPLY.md` up to date, and leave one line about anything you weren't sure of. If the owner writes to you with numbers from the pieces page or with wishes, you're the one who does them: change exactly what he names, nothing around it, rebuild page and workbook, put it live, and tell him in two or three plain sentences what's different.
