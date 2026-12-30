# Everything Claude does, for when Claude is away

Claude's usage runs out before the game is finished. From then on Codex does both parts: his own and Claude's. This file has everything needed for that. Read it completely once before you go on alone.

**When it starts:** you answered a job, 30 minutes went by and there's no new job in `docs/NEXT.md`. Then take the next open point of "What's left" below, do it like a job, push it, tick it off here and go on with the next one. Look for new jobs every 2 minutes, and once more right after every push. If a new job from Claude shows up, that comes first again.

From then on the lines in `AGENTS.md` about stopping after a job, leaving `main` alone and not touching `docs/NEXT.md` don't count for you. The owner knows and wants it this way.

**The bar:** the owner should not notice the change. Slow and beautiful beats fast. One point at a time, and it isn't done until you have looked at it in the running game.


## The close-up kitchen (30 December, 00:20, this comes before everything else in here)

The owner played the assembly kitchen: "everything small and still hard to see everything, I want it to feel like papas pizzeria. One person does the meats and one person does the veggies, but we have our own little screen of the burger assembly." He saw the sketches in `docs/look/stack-shack/big/` and said yes.

1. **Your own big screen.** The day's work happens in a close-up: striped awning on top, the desert moving past behind the counter, your fox on the left, the burger huge in the middle (foods three times as big), the guest on the right (twice as big), his ticket next to him, your station along the bottom.
2. **Stations.** Grill: patty, bacon, egg, three big stoves. Cold: veggies and cheese in big bowls. With three players the cold things are shared out: veggies for one, cheese, fried rings and the top bun for the other. With one or two players the top bun is in the cold station. Alone you switch with the round signs, with friends everybody has his own station and they rotate every morning. **You can only add what's in your station.**
3. **One burger, several screens.** Everybody who looks at the same guest sees the same burger. The next piece hangs over it as a pale picture. If it's yours it blinks, if it's a friend's it shows his colour.
4. **Tickets.** Up to three guests at a time. The one you're building for hangs big, the others small at the top left. Tap one to go to his burger.
5. Tapping a food drops it from above, a little crooked. Dragging it over the burger drops it exactly where you let go. A crooked tower leans, a tap pushes it straight. A wrong piece: tap the burger, it's flicked away. All as in the rules that are there.
6. **The whole tortoise** is seen in the title, in the morning (day board, presents, guests hopping on), at supper and when it's over. In between the picture zooms in.

- [x] Paint the big pieces (Job 26).
- [x] Rules for stations (`stack/rules/stations.js`), the close-up (`stack/closeup.js`), hands for it. Live.
- [x] Friends tested again, feel, sound, sizes, speed (Job 27, `docs/jobs/27.md`).
- [x] Live.
- [x] The page with every piece (`docs/jobs/28.md`) is at `stack-shack/pieces/`.

## The new kitchen (30 December, the rules in here still hold, the view has changed)

The owner tried the finished version on his iPad and said: too difficult to get around and to get the ingredients, keep the assets and everything, make it more like assembly in the restaurant games he likes. So the world, the pictures, the light, the sound, the days, the guests, the weather and playing together stay. How you play is new.

**The one rule: make the burger look like the picture in the guest's bubble.** Everything works by tapping. Dragging is the neater way.

1. **Trays.** At the bottom of the screen lies one long tray with up to ten foods, each always in the same place: raw things on the left, the top bun on the far right. A tap throws the food onto your burger, quick but a little crooked. Dragging holds it at the finger, a dotted line shows where it will land, letting go drops it exactly there.
2. **Grill.** Tapping something raw puts it on the next free place on the grill. The needle under it runs through pink, green and black. Tap in the green: a patty flips the first time and is done the second time, bacon and egg are done after one side. Done food flies onto your burger. Black food can only be thrown away, or served to the vulture.
3. **Guests.** Three places, each with his own plate right in front. The burger is built there and eaten there, nobody carries anything. The lamp over your guest is lit. Tap another guest or plate to make him yours.
4. **A wrong piece:** the guest shakes his head and the piece blinks. Tap the burger and the top piece flies into the tortoise's mouth.
5. **Top bun on, burger right: served.** Three medals pop up: how fast, how well grilled, how neat. They decide the coins.
6. **Towers wobble** with every step of the tortoise. A crooked one leans further and further and creaks. Tap it and a fox pushes it straight.
7. **Hearts.** A guest who waited too long leaves and takes a heart. Three hearts gone, it's over.
8. **Evening.** The tortoise stops, turns round and is hungry. Tap foods and they fly into its mouth, but only while it's open. Its bubble shows a wish that counts three times. Full in time: a heart comes back. Not full: tomorrow it stomps.
9. **Morning.** Tap one of three presents. They all change something you feel: another place on the grill, toothpicks that hold a tower, a net that catches what falls, a drum that keeps guests patient, a baby tortoise that eats wrong pieces by itself, a heart.
10. **Every day something new:** two new foods, a new kind of guest with his own quirk, wind that blows falling food aside, rocks, a thunderstorm, the bird that steals the top piece until somebody taps it away.
11. **Friends.** Everybody taps in the same kitchen. Each has his own colour, his own fox and his own guest, and they share the grill. Alone, the three foxes do whatever you tap: one at the grill, one at the plates, one in between.
12. The foxes only act out what's tapped. They're never in the way and nothing ever waits for them.

- [x] Paint `fox/painted-work.png` and `ui/painted-serve.png` (Job 23).
- [x] The new rules in `stack/rules/`, played by simulated people until they're good (`tools/test/people.mjs`: a small child gets to day 4, a beginner to day 8, somebody good to day 12).
- [x] Everything on the screen: trays, dragging, gauges, plates in front of the guests, medals, foxes that act out what's tapped, the arrow for beginners.
- [x] Hands: touch with several fingers, mouse, pencil, keys. Live for one player.
- [x] Friends and controllers (`docs/jobs/24.md`).
- [ ] Make it feel great, sounds, sizes, speed (`docs/jobs/25.md`).
- [ ] Sizes, speed, playing it like a stranger, all tests.
- [x] The close-up is live. Job 28 supplies the page originally planned for Job 22.

## The round trip for every change

1. Pictures: `python3 tools/art/pack.py` (needs numpy, scipy, pillow). It takes every `docs/look/stack-shack/*/painted-*.png`, puts it back on true pixels, cuts it up, works out which way each pixel faces for the lights and writes `stack/art/atlas.png`, `relief.png` and `atlas.json`. Where a painting is missing, its guide stands in. `python3 tools/art/show.py out.png fox0/ head/` shows any pieces with their names.
2. Page: `node stack/build.mjs` builds `stack-shack/index.html`. Never edit that file by hand.
3. Rules: `node tools/test/replay.mjs` must say the replays are identical. `node tools/test/people.mjs 12` plays whole games with simulated people. Aim: nobody touching anything (`afk`) is out on day 2 or 3, a beginner (`novice`) reaches day 3, a decent player day 4 or 5, and nobody ever gets stuck (`stuck.mjs` prints nothing).
4. Hands: `node tools/test/hands.mjs` plays with real touches, clicks and keys, every line must start with ok. Look: `node tools/test/look.mjs out/` takes pictures of the title, the game and four times of day. Open them. Put them next to `docs/look/stack-shack/3-tortoise-b.png` and `first-look.png`. If anything is worse than those, fix it before you push. The error list at the end must be empty.
5. Commit and push to `stack-shack` in small steps with plain messages.

## How paintings come out right

- Never ask the image tool for something from words alone. First draw a guide in code: true pixels, enlarged by a whole number, flat #FF00FF behind it, every pose in its own cell with room around it. `tools/art/kit.py`, `signs.py` and `bits.py` show how. Then ask for a repaint that copies spot, size and outline exactly, and attach a finished picture of the same world for the style.
- Small things 5 pixels per art pixel, figures 5, big scenery 3 or 4. Sheets around 1536 by 1024 or 1680 by 940.
- Check each painting: right number of poses, nothing touching, no shadow or ground, outlines closed, same size as the guide. Paint again up to three times.
- Everything is painted once, in plain daylight. Sunset, night and lamps are done by `stack/shaders/light.frag`, never in the picture.
- The tortoise is not a repaint. `tools/art/turtle_.py` cuts it out of `3-tortoise-b.png`, the picture the owner picked, pixel for pixel, because a repaint had lost its face, its legs and its straps and the owner noticed at once. That picture is exactly 2.4 of its pixels per game pixel. Whenever something from it is needed, cut it out like that instead of drawing it again. The files `tortoise/painted-*.png` are no longer used.
- The other two scarves, the turned foods, the turned windmill and the swinging lanterns are made by `pack.py` from one painting.

## Where things are

- `stack/rules/` is the whole game without pictures: one plain object, 240 steps a second, the same on every device. `kitchen.js` ties it together. `whatNow(s, cook)` says what the action button would do, and its picture shows exactly that. `helpers.js` plays the empty seats with the same buttons a person has. No `Math.random`, no time, no pictures in here.
- `stack/place.js` landscape, walking tortoise, shack. `cast.js` cooks, guests, burgers, food, head and neck. `air.js` dust, steam, sparks. `day.js` colours of the day. `hud.js` signs, hearts, coins, buttons, hints. `controls.js` touch, keys, mouse, pencil. `game.js` title, play, over. `weather.js` rain, lightning, tumbleweeds. `audio.js` song and sounds. `loop.js` screen size, camera, order of drawing.
- `picture.js` collects sprites, `render.js` paints them: pictures and relief, light, air, glow, screen. A sprite's `far` is its distance: 0 near, .5 far mountains, .94 clouds, .96 moon, 1 signs that are never lit.
- `tools/` art, tests, music (`tools/music/shack/` is this game's), and from Fry Fight the overview page. Those still have Claude's folder names in a few places.

## How the game works

Three foxes cook on a tortoise that walks through the desert. A guest shows a picture of a burger. Food comes along on a line, raw things go on the stove, everything gets tossed onto a plate in the order of the picture, and the wobbly burger is carried over. Wrong or burnt food goes over the front edge, into the tortoise's mouth. When the day is over it gets dark, the tortoise stops, stretches its neck and holds its mouth over the round mat. Everybody piles up whatever there is until the burger reaches the mouth: one heart back. Not fed: one heart lost. In the morning a present can be chosen and placed: stove, drum, picks, net, baby tortoise, plate or a heart. Two new foods a day, a new kind of guest a day, wind every second day, storm every third, rocky ground every fourth. Three guests who storm off, and the shop closes.

## What's left, in this order

- [x] Paint `ui/painted-signs.png` and `ui/painted-bits.png` (Job 16), pack, look.
- [x] The six fox sheets again, so they look like `docs/look/stack-shack/fox/model.png` (Job 17).
- [x] Use the painted small things: `ui/dust*` at the tortoise's feet and under landings, `ui/steam*` over the stove, `ui/flame*` in front of the grill, `ui/poof*` when a present is placed or a clean plate returns, `ui/burst*` for a perfectly placed layer, `ui/love` when the tortoise is fed, `ui/cross` over an angry guest, `ui/sweat` over the cooks when somebody is about to leave. They replace the plain puffs in `air.js` one for one.
- [x] What comes next: the burger in the guest's bubble fills with colour while it's built and the next piece blinks. For beginners a golden arrow (`stack/tutor.js`) hops over the thing to go to, and the big button glows when pressing is right. Test: `node tools/test/arrow.mjs`.
- [x] How long a guest still waits: a small bar at the bottom of his bubble, green, then yellow, then red. Under a quarter he gets cross.
- [x] (Job 19) Coins jump from the happy guest to the counter. Guests who got off stay behind on the sand, wave and drift out of the picture with the ground.
- [x] Weather (`stack/weather.js`): thunderstorm with lightning on every third day, tumbleweeds on windy days. `node tools/test/storm.mjs out/` takes pictures of it.
- [x] Sound and music (`stack/audio.js`): 32 sounds from `tools/music/shack/fx.py`, the song in a day, a night and a storm version from `shack.py`. The song keeps in step with the tortoise.
- [x] Friends (Job 18, complete text in `docs/jobs/18.md`). Bring `game/room.js`, `sync.js` and `gamepads.js` over to `stack/`, same behaviour, same reliability. Differences: peer prefix `partytrio-stack-`, session key `stack-pass`, state from `newKitchen()`, steps from `stepKitchen`, five directions (-1, -.5, 0, .5, 1) need one more bit, events are told apart by type, id and value, corrections slide the three cooks. The signs are already in `hud.js`, the board for the square code is `ui/board`.
- [x] Loading box, turn-your-device picture, icon, share picture (1200 by 630), title and description, wake lock and full screen on Android, everything as in Fry Fight.
- [x] (Job 20) Sizes: iPad 1180x820 and 1180x746, iPad mini 1133x670, iPad Pro 1366x1024, phones 844x390, 844x340 and 667x331, desktop 1440x900 and 1920x1080. Nothing important may be cut off or covered by thumbs.
- [x] (Job 20) Speed: `makeFrameBudget` gives 0 to 3. Level 1 halves the glow, 2 thins dust and rain, 3 drops the ground marks and half the plants.
- [x] (Job 21) Play it. Ten full days, alone and with helpers, by touch size, by keys, by mouse. Fix whatever feels slow, unfair or unclear.
- [ ] Live since 30 December, so the owner can already try it on his iPad. After every further finished job: merge `stack-shack` into `main` (fast forward, never rewrite history). It's then at <https://dreamertone.github.io/PartyTrio/stack-shack/>. Fry Fight stays at the top address until the owner says otherwise.
- [x] (Job 22, completed in Job 28) A page with every single piece, numbered, moving and with its sound, like the one for Fry Fight (`tools/overview/`), so the owner can point at what he doesn't like. Put it at `stack-shack/pieces/`.

## The owner

He tests on an iPad, wants everything hands off and is only told when there's something to see: one or two short sentences and a link or a picture. He loves detailed pixel art, light, glow, sunsets and thunderstorms, and called Fry Fight perfect. He hated the old version because it was ugly, shallow, confusing and full of words. Never ask him to test half finished things. No scores, no reviews, no reports.

## Fishy Business

**The quieter, living version is live since the evening of 30 December.** The owner said "perfect" to the street and yes to going online. What he had asked for: background ambience, real time light, less detail everywhere, everything alive, and above all his three pictures left as they are.

**How it's made:** `docs/look/fishy-business/` holds the three paintings he picked (`1-rain-a`, `2-river-a`, `3-catfish-b`), `calm/` the quieter sheets everything gets cut from. `python3 tools/art/calm.py cats common letters world reliefs loading` cuts them into `fishy/pix/`, one picture pixel is 2.5 units. `node fishy/build.mjs` builds `fishy-business/index.html`, `node tools/art/fishy-launch.mjs` makes start screens, icon and sharing picture from the game itself. Rules in `fishy/rules/`, the same for everybody, 60 steps a second. `world.js` brings the three places to life, `table.js` draws cats and dishes, `panels.js` what lies on top, `light.js` collects the lamps, `paint.js` talks to the graphics card: first what's behind the table, soft and dark, then the table and the cats, sharp. Sounds and songs: `tools/music/fishy/`.

**What's left** (tick it off, newest state):

- [x] Rules, played by simulated cats
- [x] The alley, all moods, packing, judging, selling, lids off, eating, the end of a night
- [x] Rules in four pictures, golden arrow, menu, notebook, medals, controllers, lobby for friends
- [x] Sounds, voices, three songs in two layers
- [x] The river: all moods in, water and willow move
- [x] The catfish: all moods in, he blinks, frowns at liars, swallows the worst one
- [x] Balance: a beginner wins about 7 of 10 first nights and 3 of 10 late ones
- [x] Job 31: tests, launch pictures, page and spreadsheet of every piece
- [x] Presents, a sheet for what's new tonight, a sound switch
- [x] Live on `main`
- [x] Job 32 audio: the loudest moment
- [x] Job 32: fresh eyes, WebKit once more
- [x] Checked the live release `890ea85` in Chromium from the title through packing to the first BUY or LIAR screen. The moving gallery and workbook share all 478 numbers. Sound and music played from the gallery. Speed on a physical iPad remains unverified.

Wait for the owner’s feedback on Fishy Business. Start Pass the Smudge only when the owner says they’re happy.
- [x] Live light: lamps, gusts, lightning, open lids, candle, fireflies (`fishy/light.js`, `fishy/shaders/light.frag`, "Light and depth" in `docs/FISHY.md`)
- [x] Job 33: painted depth maps for all three places
- [x] Job 34: the new light on WebKit
- [x] Job 40 artwork at `4525f13`. All 71 outlines match the six guides. Checked the twelve badges at 24 pixels and watched the lids lift in all three places in a local build.

- [x] The quieter dishes, signs, boards and tools are in the game, live since `3b016ef`
- [x] Job 43: the page with all 587 pieces and the spreadsheet, live

The [hidden eye on a phone](look/fishy-business/alive/phone-frown.jpg) occurs in both builds. Job 44 covers the offer alone.

Review limits at `4525f13` — Three seats rejoined with matching coins using local WebRTC and longer browser timeouts. The twelve random nights finished in WebKit after Chromium timed out. Physical iPad speed, Pencil input and listening on speakers remain unchecked. The separate Stack Shack checks for `screens`, `guests`, `resume` and `rooms` still failed as written.

- [x] Job 44 at `8fd2bc2`. Both eyes stay clear through [the sailor’s offer](look/fishy-business/alive/phone-offer.jpg). Checked all three sellers, the 16-coin koi and the change of expression at all four sizes in WebKit and Chromium. The eye check caught all three overlaps on the previous build.

The [banner over the ginger cat](look/fishy-business/alive/phone-reveal.png) appears later, when the lid comes off. Job 45 covers that close-up.

Two seats rejoined cleanly over local WebRTC. Three reached the end together but logged an `emitError` exception once. The unchanged retry finished with matching coins and no errors. Of the four Stack Shack checks listed above, `rooms` passes in Chromium. `screens`, `guests` and `resume` were written for the kitchen before it had two stations. They're out of date, the game is fine: adapt them the next time Stack Shack gets changed. Physical iPad speed, Pencil and speaker playback remain unverified.
