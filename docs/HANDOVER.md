# Everything Claude does, for when Claude is away

Claude's usage runs out before the game is finished. From then on Codex does both parts: his own and Claude's. This file has everything needed for that. Read it completely once before you go on alone.

**When it starts:** you answered a job, 30 minutes went by and there's no new job in `docs/NEXT.md`. Then take the next open point of "What's left" below, do it like a job, push it, tick it off here and go on with the next one. Keep the 10 minute rhythm. If a new job from Claude shows up, that comes first again.

From then on the lines in `AGENTS.md` about stopping after a job, leaving `main` alone and not touching `docs/NEXT.md` don't count for you. The owner knows and wants it this way.

**The bar:** the owner should not notice the change. Slow and beautiful beats fast. One point at a time, and it isn't done until you have looked at it in the running game.

## The round trip for every change

1. Pictures: `python3 tools/art/pack.py` (needs numpy, scipy, pillow). It takes every `docs/look/stack-shack/*/painted-*.png`, puts it back on true pixels, cuts it up, works out which way each pixel faces for the lights and writes `stack/art/atlas.png`, `relief.png` and `atlas.json`. Where a painting is missing, its guide stands in. `python3 tools/art/show.py out.png fox0/ head/` shows any pieces with their names.
2. Page: `node stack/build.mjs` builds `stack-shack/index.html`. Never edit that file by hand.
3. Rules: `node tools/test/replay.mjs` must say the replays are identical. `node tools/test/people.mjs 12` plays whole games with simulated people. Aim: nobody touching anything (`afk`) is out on day 2 or 3, a beginner (`novice`) reaches day 3, a decent player day 4 or 5, and nobody ever gets stuck (`stuck.mjs` prints nothing).
4. Look: `node tools/test/look.mjs out/` takes pictures of the title, the game and four times of day. Open them. Put them next to `docs/look/stack-shack/3-tortoise-b.png` and `first-look.png`. If anything is worse than those, fix it before you push. The error list at the end must be empty.
5. Commit and push to `stack-shack` in small steps with plain messages.

## How paintings come out right

- Never ask the image tool for something from words alone. First draw a guide in code: true pixels, enlarged by a whole number, flat #FF00FF behind it, every pose in its own cell with room around it. `tools/art/kit.py`, `signs.py` and `bits.py` show how. Then ask for a repaint that copies spot, size and outline exactly, and attach a finished picture of the same world for the style.
- Small things 5 pixels per art pixel, figures 5, big scenery 3 or 4. Sheets around 1536 by 1024 or 1680 by 940.
- Check each painting: right number of poses, nothing touching, no shadow or ground, outlines closed, same size as the guide. Paint again up to three times.
- Everything is painted once, in plain daylight. Sunset, night and lamps are done by `stack/shaders/light.frag`, never in the picture.
- The other two foxes, the turned foods, the turned windmill and the swinging lanterns are made by `pack.py` from one painting.

## Where things are

- `stack/rules/` is the whole game without pictures: one plain object, 240 steps a second, the same on every device. `kitchen.js` ties it together. `whatNow(s, cook)` says what the action button would do, and its picture shows exactly that. `helpers.js` plays the empty seats with the same buttons a person has. No `Math.random`, no time, no pictures in here.
- `stack/place.js` landscape, walking tortoise, shack. `cast.js` cooks, guests, burgers, food, head and neck. `air.js` dust, steam, sparks. `day.js` colours of the day. `hud.js` signs, hearts, coins, buttons, hints. `controls.js` touch, keys, mouse, pencil. `game.js` title, play, over. `loop.js` screen size, camera, order of drawing.
- `picture.js` collects sprites, `render.js` paints them: pictures and relief, light, air, glow, screen. A sprite's `far` is its distance: 0 near, .5 far mountains, .94 clouds, .96 moon, 1 signs that are never lit.
- `tools/` art, tests, and from Fry Fight the music and effect scripts and the overview page. Those still have Claude's folder names in a few places.

## How the game works

Three foxes cook on a tortoise that walks through the desert. A guest shows a picture of a burger. Food comes along on a line, raw things go on the stove, everything gets tossed onto a plate in the order of the picture, and the wobbly burger is carried over. Wrong or burnt food goes over the front edge, into the tortoise's mouth. When the day is over it gets dark, the tortoise stops, stretches its neck and holds its mouth over the round mat. Everybody piles up whatever there is until the burger reaches the mouth: one heart back. Not fed: one heart lost. In the morning a present can be chosen and placed: stove, drum, picks, net, baby tortoise, plate or a heart. Two new foods a day, a new kind of guest a day, wind every second day, storm every third, rocky ground every fourth. Three guests who storm off, and the shop closes.

## What's left, in this order

- [ ] Paint `ui/painted-signs.png` and `ui/painted-bits.png` (Job 16), pack, look.
- [ ] Use the painted small things: `ui/dust*` at the tortoise's feet and under landings, `ui/steam*` over the stove, `ui/flame*` in front of the grill, `ui/poof*` when something is placed or a guest leaves, `ui/burst*` for a perfectly placed layer, `ui/love` when the tortoise is fed, `ui/cross` over an angry guest, `ui/sweat` over the cooks when somebody is about to leave. They replace the plain puffs in `air.js` one for one.
- [ ] The hint for the next layer over every plate (`hud.inKitchen`) must be clear at one glance and never cover the burger.
- [ ] How long a guest still waits: a small bar at the bottom of his bubble, green, then yellow, then red. Under a quarter he gets cross.
- [ ] Coins jump from the happy guest to the counter. Guests who got off stay behind on the sand, wave and drift out of the picture with the ground.
- [ ] Weather. Windy days: sand streaks (there), rolling `weed*` tumbleweeds, cloth and lanterns blow harder. Storm days: the sky turns slate and violet, warm lamps on, rain in front of and behind the shack, drops on the deck, lightning that lights everything from above (`sky.flash`) with thunder after it. The owner loved the thunderstorm in Fry Fight.
- [ ] Sound. Every event in `stack/rules` has a type, a place and a cook. Short, soft, funny sounds, panned by place, never louder than the music. `tools/music/effects.py` and `game/sound.js` show how it was done. Needed: grab, toss, catch, stack (a note that climbs with every layer), perfect, wobble creak, topple, splat, sizzle, ready bell, burnt, order pop, served fanfare with coins, no, storm, chomp, burp, snort, sulk, tortoise step, wind, wheel squeak, boing, place, heart, day sign, night crickets.
- [ ] Music. 120 beats a minute, because the tortoise takes one step every two beats. A dusty caravan groove: plucked guitar, whistled tune, upright bass, shaker, hand claps, jaw harp. Three loops of the same length that run together and fade into each other: day, golden hour and night (softer, marimba and low strings), storm (drums and urgency). A short tune for the morning and one for closing. `tools/music/song.py` made Fry Fight's, `game/music.js` plays and crossfades them.
- [ ] Friends. Bring `game/room.js`, `sync.js` and `gamepads.js` over to `stack/`, same behaviour, same reliability. Differences: peer prefix `partytrio-stack-`, session key `stack-pass`, state from `newKitchen()`, steps from `stepKitchen`, five directions (-1, -.5, 0, .5, 1) need one more bit, events are told apart by type, id and value, corrections slide the three cooks. The signs are already in `hud.js`, the board for the square code is `ui/board`.
- [ ] Loading box, turn-your-device picture, icon, share picture (1200 by 630), title and description, wake lock and full screen on Android, everything as in Fry Fight.
- [ ] Sizes: iPad 1180x820 and 1180x746, iPad mini 1133x670, iPad Pro 1366x1024, phones 844x390, 844x340 and 667x331, desktop 1440x900 and 1920x1080. Nothing important may be cut off or covered by thumbs.
- [ ] Speed: `makeFrameBudget` gives 0 to 3. Level 1 halves the glow, 2 thins dust and rain, 3 drops the ground marks and half the plants.
- [ ] Play it. Ten full days, alone and with helpers, by touch size, by keys, by mouse. Fix whatever feels slow, unfair or unclear.
- [ ] Go live: merge `stack-shack` into `main` (fast forward, never rewrite history). It's then at <https://dreamertone.github.io/PartyTrio/stack-shack/>. Fry Fight stays at the top address until the owner says otherwise.
- [ ] A page with every single piece, numbered, moving and with its sound, like the one for Fry Fight (`tools/overview/`), so the owner can point at what he doesn't like. Put it at `stack-shack/pieces/`.

## The owner

He tests on an iPad, wants everything hands off and is only told when there's something to see: one or two short sentences and a link or a picture. He loves detailed pixel art, light, glow, sunsets and thunderstorms, and called Fry Fight perfect. He hated the old version because it was ugly, shallow, confusing and full of words. Never ask him to test half finished things. No scores, no reviews, no reports.
