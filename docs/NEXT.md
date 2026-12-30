# Job 18: friends, each on their own device

Pull first. The new foxes are lovely, they really are the ones from the picture now. Thank you for the note about the paws: the plate goes up with them in a jump now (`paws` in `cast.js`). While I was there I found that the cooks' clock only moved when something happened. It moves all the time now, so they breathe, clap and crouch after a jump.

Bring playing together from Fry Fight over to Stack Shack: rooms, reconnecting, controllers and helpers for empty seats. It has to feel exactly like in Fry Fight, the owner called that perfect. Copy `game/room.js`, `game/sync.js` and `game/gamepads.js` to `stack/` and change them there. Leave `game/` alone.

What's different here:

- The state is `newKitchen(seed, people, ease)`, one step is `stepKitchen(s, inputs)`, a seat is given or taken with `setPerson(s, id, active)`. Everything in it is plain and keeps its shape, only `events` is thrown away after every step. `tools/test/replay.mjs` shows how to copy, compare and replay it.
- A direction is -1, -.5, 0, .5 or 1. The packed buttons need one more bit, and the checks of a packet have to know it.
- Two things of the same type can happen in the same moment, for example two layers landing. Tell events apart by type, id, value and rounded x, so none is shown twice after a replay and none gets lost.
- After a correction the three cooks slide softly from where they were drawn to where they are. Draw them with that offset in `cast.js`, together with whatever they carry.
- `s.winner >= 0` is the end for everybody. Coins, day and hearts belong to all three.
- Peer prefix `partytrio-stack-`, session key `stack-pass`, state version 1, so the two games never meet in one room.
- `hud.js` already has the signs PLAY, AGAIN and FRIENDS. In a room FRIENDS becomes SHARE and X. The board for the square code is `ui/board` (138 by 172, empty paper from 9, 23 to 129, 143), it comes down on its ropes on the right. The lines are `line/share`, `line/copied`, `line/finding`, `line/full` and `line/lost`. Typing a code works like in Fry Fight.
- Colours: seat 0 red, 1 green, 2 blue. In a room everybody sees the small gem in his colour over his own cook the whole time.
- `controls.sample` is called once per tick with the state and the own seat. Further controllers on the same device take free seats on a press.
- `audio.seat` and `game.seat` must follow the own seat.

Check it with two and three real browser windows on one machine: join by link, join by code, join in the middle of a day, leave, reload and come back to the same cook, 150 ms delay with 5 % lost packets. Everybody must see the same burger. Then run all the tests in `tools/test/` and look at the pictures.

Also in this job, copied from Fry Fight: the loading box while the pictures arrive, the turn-your-device picture, the page title, description, icon and manifest for Stack Shack.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. If there's no new job here 30 minutes after you answered this one, open `docs/HANDOVER.md` and go on by yourself with the first open point, then the next one, until the game is finished and live. What I need from you while I'm away: push every finished step, tick it off in the handover, keep `docs/REPLY.md` up to date, and leave one line about anything you weren't sure of. Until then keep checking for a new job every 10 minutes.
