# Party Trio

Fry Fight is the first game. PLAY starts a match with three gulls. People can take over from bots on the same screen or join from a room. AGAIN starts a new match. Gold fries beneath the boxes count wins until reload.

The owner wants detailed pixel art, few controls and almost no words. The old collection had too many games at once and confusing controls. The owner called Fry Fight perfect. Every new game keeps its pixel craft and level of detail and gets new colours and a new theme. Use the stills in `docs/look/` for comparison. Keep the neon glow, clean water around the posts and a big storm finish.

## Fishy Business

Build with `node fishy/build.mjs`. The 12-night replay, sync, touch, pad, resume, rooms, random-tap and WebKit stress tests live in `tools/test/fishy/`. Screens and timings are in `fishy/panels.js` and `fishy/table.js`.
In `tools/test/fishy/`, `tour.mjs <night> <folder> <width> <height>` captures prompts and `mix.mjs` measures the song, voices and effects. Set `WEBKIT` to Playwright’s WebKit executable for `light.mjs [screenshots]` (lighting, hidden tells, catfish eyes during offers and all three faces at tick 151 of the frog reveal), `storm.mjs` and the ten-minute `soak.mjs`.
Run `node tools/overview/fishy.mjs && python3 tools/overview/fishy.py` to refresh the moving gallery and workbook at `fishy-business/pieces/`. Keep `fishy-ids.json` in order forever. The page is the workbook's source. Check both with `node tools/test/fishy/pieces.mjs` and the workbook generator's reopen check.

## Stack Shack

- The owner loved the close-up kitchen. It uses thirteen `big/painted-*.png` sheets in `docs/look/stack-shack/`. Follow `tools/art/bigguides.py` for cell sizes. The second food sheet uses 4× pixels, the others 3×. The repaired onion has its own 190×66 cell. The counter and awning repeat every 88 art pixels.
- `node stack/build.mjs` also builds `stack-shack/pieces/` from the atlas, game code and audio. Only append to `tools/overview/stack-ids.json` so old numbers stay the same. Run `node tools/test/pieces.mjs out` for phone and tablet checks.
- `stack/closeup.js` draws one shared order from each cook's side. `rules/stations.js` divides the food among the cooks who are present, rotating each morning. A solo player switches signs. The wide view returns at supper.
- Run `node tools/test/closeup.mjs out` to check the counter joins, bowls and ticket and capture both stations on days one and eight. `hands.mjs` exercises taps, dragging and keys.
- The owner picked `docs/look/stack-shack/3-tortoise-b.png`. Keep the tortoise from that picture. `tools/art/turtle_.py` cuts out its face, legs, shell and straps.
- The owner wants the three foxes from that same picture. Match `docs/look/stack-shack/fox/model.png` for their pointed faces, happy closed eyes and orange paws. The six painted sheets use a red scarf. The packer makes the green and blue scarves.
- Run `python3 tools/art/pack.py` for the art in `stack/art/`, then `node stack/build.mjs` for `stack-shack/index.html`. The painted signs, controls and effects are in `docs/look/stack-shack/ui/`.
- The tap kitchen uses eight poses from `fox/painted-work.png` and twenty pieces from `ui/painted-serve.png`. The tray has 20-pixel ends with a 56-pixel middle repeated once per food. `tools/art/serve.json` gives the boxes at 1×.
- `stack/rules/` runs the kitchen. `place.js` times dust to footfalls, `air.js` plays short effects behind the food and `cast.js` draws the stove, cooks and order bubbles. Each order bar shows time left and turns yellow below half and red below a quarter.
- `stack/tutor.js` follows `rules/hint.js`. Each tap or drag step is one packed number in `rules/hands.js`. A vacant seat does nothing. Friends get separate first guests.
- `stack/room.js` uses the v2 room prefix. Links, QR and typed codes work together. `stack-pass` remembers a seat across reloads.
- `stack/sync.js` keeps 192 ticks and rewinds up to 120 for late taps. Friends repeat unacknowledged actions. The host confirms the shared ending. Run `node tools/test/sync.mjs` for loss and duplicate delivery.
- `stack/gamepads.js` moves each paw between tap targets. A taps and the shoulders switch guests. Extra pads claim free seats. Run `node tools/test/pads.mjs`.
- `loop.js` pauses the kitchen and audio until touch after an interruption. While the host is away a friend runs the kitchen and returns its state over the reliable channel.
- `render.js` limits light calculations to nearby lamps. `picture.js` batches shadows that can safely move earlier. The frame budget eases through half-resolution glow, less dust and rain, then fewer plants and no ground marks.
- `tools/test/screens.mjs` captures the nine layouts. `frame.mjs` times a storm, `budget.mjs` checks all levels and `resume.mjs 60` tests a minute away. `node tools/art/launch.mjs` captures iOS launch images from the built loading screen.
- `node tools/test/rooms.mjs out` exercises three browser windows using local signaling and real WebRTC. Set `WEBKIT` to a Playwright WebKit executable and `ROOM_ICE` to a JSON RTC configuration if the machine needs a relay.

## What the next game can share

- Run `node game/build.mjs` after editing `game/`. It inlines the scripts, shaders, layout, sound cues and loading box in the root `index.html`. Serve the repo under `/PartyTrio/`. Claude reviews `stack-shack` and merges to `main` for GitHub Pages.
- `page.html` and `manifest.webmanifest` set up Safari, Home Screen icons and landscape display. Update the title, description and `art/share.png` for link previews.
- `evening.js` loads the art in parallel. Each eighth decoded advances `ui/loading.png` one frame. Each failed picture gets two retries 700 ms apart. The first painted frame dismisses the box and starts music loading.
- `resize` fits the 640 × 427 world to whole physical pixels. Short screens follow the local gull. Wide screens mirror scenery at the sides. `controls.bounds` gives the safe area in art pixels for `board.js` and touch targets.
- `screen.js` requests Android landscape and a match wake lock. Turning upright pauses play and audio. Hiding the page stops the frame loop. On WebGL restoration, `evening.js` rebuilds the renderer from decoded art and keeps the room, clock and fight.
- `makeFrameBudget` measures display frames separately from game time. A two-second mean above 19 ms halves glow dimensions, then weather detail, then particle counts. Fifteen smooth seconds restore one step, at most once per match.
- `controls.js` samples direction, held, pressed and action. Clear pressed and action after each tick. Slide on the left to run, tap on the right to jump or flap, and hold to glide. The attack button changes from bite to throw when carrying.
- Enter or Space starts play. A/D or arrows move, Space/W/Up jumps and J/X attacks. Hold a mouse or Pencil point to steer and fly. Tap to attack toward it. Replace the gull steering logic and button pictures for a different character.
- `gamepads.js` polls once per frame. The first controller drives the local character. On the host, further controllers claim free seats on a press. Disconnects return those seats to bots. Rumble follows the player who got hit.
- `room.js` loads PeerJS, QR generation and the pixel font on demand. FRIENDS creates a room. The owner wanted a typed alternative to scanning, so ENTER CODE accepts the six characters above the QR or a pasted link. SHARE sends or copies the link. X leaves.
- Change the peer ID prefix for a different game. The hash carries the public code. A session token lets a reloading friend reclaim their seat. A full room rechecks for three seconds. A silent friend gets a bot after a second. Three seconds without the host during play returns friends to local play.
- Use reliable messages for seats and rounds. Unordered WebRTC channel 77 sends recent inputs and host corrections. Keep packet validation in `room.js` in step with the game's state and version.
- `sync.js` keeps 96 ticks for replay and accepts late inputs on the host for 60 ticks. Each player simulates the full match. The host sets time and confirms the winner. Adapt state copying, seat changes, event IDs and on-screen correction offsets to the next simulation.
- `sound.js` unlocks Web Audio on a gesture, pans by position and suspends on hide. `sounds/effects.json` indexes the clips in `effects.wav`. Keep the mixer and replace game-specific cues and generated ambience.
- `music.js` starts three synchronized 128 BPM loops, crossfades with the sky and plays a separate win track. Audio time drives visual beats, with display time as a silent fallback. Neither clock changes simulation results.

## Fry Fight

- `fight.js` owns the serializable state and seeded randomness. `newFight(seed, rematch, people, ease)` starts a round. `stepFight(state, inputs)` advances 1/240 second. A null input delegates to `bots.js`. Solo losses raise ease and wins lower it, saved locally.
- `gull.js` handles motion, one-way landings, attacks and frames. `fry.js` handles pickup, throws and spills. `art/gull/gull.json` locates the fry in each pose. Carrying slows running and limits flight to two flaps without gliding.
- Every 720 ticks of possession fills one slot. The leader brings night at three slots and the storm at six. Eight slots (24 seconds total) win. The celebration returns to sunset.
- `fight-view.js` interpolates poses, eases replay corrections and stages impacts, slow motion and celebrations. `board.js` draws signs, boxes and flying crumbs. A scoring crumb always reaches the original carrier's box.
- `weather.js` handles waves, spray, rain, runoff and lightning. Four masks share a texture. The fourth wave-height channel carries the awning dip. Weather and fight effects reuse particles.
- `render.js` packs the twelve pier paintings into one WebGL 2 texture array. `actor.frag` draws the fry, gulls and hits. `ui.frag` lights signs and boxes. The QR board goes on after lighting.
- `lighting.glsl` shares lights across the pier and actors. `scene.frag` draws the water, shadows and wet floor. Move or dim a light in `art/pier/layout.json` with x, y or power. Its reflection follows at night and in the storm. Sunset stays dry.
