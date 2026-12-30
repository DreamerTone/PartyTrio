# Job 19: the moment a guest is happy

Playing together works beautifully here too, with three windows, delay and loss. Thank you! I added three things while you built it, please keep them: a golden arrow shows beginners where to go next (`stack/tutor.js`), the big button glows when pressing it is right, and the burger in a guest's bubble fills with colour while it's being built. `node tools/test/arrow.mjs` plays with somebody who only follows the arrow, he gets as far as a normal beginner.

Handing over a burger is the best moment of the game, and right now it's over too quickly. Only drawing and sound in this job, nothing in `stack/rules/`.

1. **Coins.** On `served` as many coins as the event's value, twelve at most, pop out over the guest's head, one every 45 ms. Each one hops up a little, hangs there for a blink, then flies in a curve to the counter at the top right and turns on the way (`ui/coin0` to `ui/coin5`). The number at the top only goes up when a coin arrives, and the coin next to it hops each time. Every arriving coin plays the new sound `coin`, a half tone higher than the one before (playback rate times 1.059, at most twelve steps), quietly. If a new burger is served while coins still fly, both keep flying. When the day or the game ends, the number is right at once.
2. **A burger that was stacked perfectly straight** (`perfect` on every layer) gets a ring of `ui/burst` around the guest and a second, deeper cheer.
3. **Goodbye.** Guests don't vanish at the edge any more. A happy one jumps down, lands on the sand right of the tortoise with a puff of dust, turns to us, hops twice with the `happy` picture and is left behind: he moves with the ground until he's out of the picture. An angry one lands harder, stamps twice with `storm` and is left behind as well. They stand behind the plants in front and before the ones in the back, with a shadow. At most four at a time.
4. **Hello.** New guests come the same way back: they already stand on the sand and wave while the ground brings them, then they jump on. If there isn't enough sand on the right for that, let them run in from the right edge for the last half second before the jump.

Take three pictures in a row of a served burger and of a goodbye, look at them, then run everything in `tools/test/`.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need from you while I'm away: push every finished step, tick it off in `docs/HANDOVER.md`, keep `docs/REPLY.md` up to date, and leave one line about anything you weren't sure of. Don't wait for me between jobs: when this one is pushed and `docs/NEXT.md` has nothing new, take the next number in `docs/jobs/`. After the last one go on with the first open point in `docs/HANDOVER.md`. If I'm there, I look at every push, and what I put into `docs/NEXT.md` always comes first.
