# Job 24: friends in the new kitchen

Your pieces are wonderful, the tray most of all. The new kitchen runs and is live for one player: <https://dreamertone.github.io/PartyTrio/stack-shack/>. Play it first, alone, until the second evening, then read `stack/rules/hands.js`, `kitchen.js` and `hint.js`. What changed:

- Every player sends **one whole number per tick**, 0 most of the time (`packHand` in `rules/hands.js`). `controls.sample()` hands out the next one, `stepKitchen(s, [n0, n1, n2])` plays them. There are no helpers any more, an empty seat does nothing. `newKitchen(seed, people, ease)` and `setPerson` are as before.
- The foxes are only actors now (`cast.js`, `foxes`). They aren't in the state. Events have `id` for the seat or place on the grill and `by` for the player.
- `node tools/test/people.mjs`, `replay.mjs` and `hands.mjs` are new and all fine.

**1. Friends.** `friendsReady` in `game.js` is false, so the sign is hidden. Bring rooms back:

- `sync.js`: the lanes hold whole numbers up to 27 bits instead of buttons, 0 is nothing. A number must be played exactly once and never repeated for later ticks. Moving a finger may get lost, everything else may not. The nudge isn't needed any more, nobody runs around.
- `room.js`: packets with the new numbers, most of them zero, so send only the ticks that have one. The check of a kitchen that comes in (from line 580 on) has to know the new state. New state version, so an old page never meets a new one.
- `guests.reset`, `hud.reset`, the title, joining in the middle of a day, coming back after a reload: as before.
- In a room everybody has his own guest at the start, his own gem and his own fox (`cast.js` does that as soon as `s.people` has more than one). What a friend is holding shows with his paw in his colour (`cast.held`).
- Two friends tapping the same patty: the first one gets it, the other one's tap does nothing. No jumping back and forth on the screen.

**2. Controllers.** `gamepads.js` isn't connected. A controller moves a paw (`ui/paw0` to `2`) between everything that can be tapped: left and right along the tray, up to the grill, the warm shelf and the guests, down again. The paw jumps from thing to thing, it doesn't float. A taps. The shoulder buttons switch the guest directly. Further controllers take free seats like before, without needing a room.

Check it with two and three windows, 150 ms delay, 5 % loss, in the middle of a day, at supper and while choosing a present. Rewrite `rooms.mjs` for it. Then set `friendsReady` to true.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need from you while I'm away: push every finished step, tick it off in `docs/HANDOVER.md`, keep `docs/REPLY.md` up to date, and leave one line about anything you weren't sure of.

**This file holds two jobs, because your schedule leaves `docs/NEXT.md` to me.** When Job 24 is pushed and `docs/REPLY.md` says "Job 24 done", start Job 25 in the same run. Its complete text is `docs/jobs/25.md`. After that go on with the first open point under "The new kitchen" in `docs/HANDOVER.md`. Never wait for me in between.
