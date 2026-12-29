# Party Trio: the brief

For Codex, working in `DreamerTone/PartyTrio`.

The owner plays this game with one or two friends. They'll be away while you work, for about eight hours. Nobody will answer questions, so make the call, write it down and keep going.

## 1. Start here

1. Read this whole file.
2. **Preflight, in your first five minutes, while the owner is still around.** Check that you can install an npm package, clone `https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0`, run Chromium and push to `main`. For the push, set up the files in section 8. Post a short list of what works and what doesn't, with the exact setting to change for anything blocked. Then carry on without waiting for a reply.
3. If you can schedule yourself, come back to this chat every hour for the next eight hours with this message: "Read docs/STATE.md and docs/QUEUE.md. Finish what's half done, then start the next job." If you can't, say so in one line and carry on.
4. Start job 1 in section 8.

## 2. What we're making

A 3D party game for two or three friends on a call, each on their own device. There's one place to hang out, one silly character that's yours everywhere, and 15 games that each hold up as a real game.

It's a fresh start. The repo only holds a page that forwards to the old version, so there's no old code to keep. The owner said the old one was "too shallow, gets old fast", with "confusing rules, and not much clarification". Playing it showed why:

- Five of its eight games were listed at about two minutes or less.
- Stack Shack lit up the correct ingredient in green and named it on a button. There was nothing to decide.
- Bumper Buds began already aimed at the bullseye.
- Fishy Business was a few taps on a card, then every result together on one screen.
- Fry Fight's upgrades were things like "Extra 0.15s of guard". Nobody can feel that.
- Pass the Smudge opened on a page of settings.

The owner and friends love Roblox, Minecraft, It Takes Two, Split Fiction, WorldBox, Fortnite, Valorant, Overwatch and LittleBigPlanet. In all of them you do things live in a world. None of them is a menu with rounds. Aim for that feeling, with original characters, names and art.

## 3. True for all 15 games

1. **You play by moving.** You run, jump, grab, throw, build and shove, with the camera behind you. If a choice could be a button on a card, make it something you walk up to and do.
2. **One sentence is enough.** Each game has one sentence in section 7. If a feature needs a second sentence before the first round, cut it or bring it in later.
3. **Teach by doing.** Before the first match there's a 20 to 30 second warm-up in the real arena. Everyone does each action once, with the button for their own device on screen. Players who've done it before can skip it.
4. **Always obvious.** At any moment you can tell what to do now, who's ahead and what just happened. When you lose, the game shows you why.
5. **Easy in a minute, still surprising in hour three.** Depth comes from skill, other people and things reacting to each other. It never comes from fine print or tiny stat boosts.
6. **Twists.** Between rounds, whoever is behind picks one of two twists for the next round. In co-op, the team picks. A twist is a picture and five words at most, and it changes something you can feel, such as low gravity, a giant fry or a power cut.
7. **Big moments get a show.** When a crate opens or a tower falls, everyone's camera goes there for a second or two.
8. **It never stops for one person.** If someone drops or locks their phone, a bot takes over their character within three seconds. They get it back when they return.
9. **Two is enough.** Every game is good with two people, better with three, and playable alone against bots.

A match is 8 to 12 minutes of short rounds, unless section 7 says otherwise.

## 4. How a night goes

Open the link, pick a name, an animal and a hat (ten seconds, with a random button), then make a room, join with a code, or play alone. Sharing a room gives a link and a QR code.

You land on **the Boardwalk**, a small seaside place at golden hour where you run around together. Every game is somewhere you walk into: the pier for Fry Fight, the food truck for Stack Shack, the foggy dock for Fishy Business. Standing at a door is your vote. Unfinished games are boarded up with their name on the boards. There are toys to mess with while you wait, such as a ball, a trampoline and a cannon you can fire each other out of. That's also where people learn the controls.

After a match you see who won and one funny fact about each player, then pick "Again" or "Boardwalk". A board on the Boardwalk keeps score for the night, and the leader wears a crown. Playing earns hats and parts, saved on the device.

## 5. Controls

The same everywhere, with three action buttons at most.

| | Keyboard and mouse | Controller | Phone or iPad |
| --- | --- | --- | --- |
| Move | WASD | Left stick | Left thumb, anywhere on the left half |
| Look | Mouse | Right stick | Drag on the right half |
| Jump | Space | A / Cross | Button |
| Action (grab, hit, use) | Left click or E | X / Square | Button |
| Special (throw, power) | Right click or Q | B / Circle | Button |
| Emotes | 1 to 4 | D-pad | Small button |

- Prompts show the button for whatever you touched last, and touch buttons say what they'll do right now, such as "Throw".
- The camera settles behind you by itself, so a phone player can ignore looking.
- On phones, handle safe areas, stop the page scrolling or zooming, start sound on the first tap, and ask people to turn the phone sideways. iPhone Safari has no fullscreen button for games, so don't depend on one.
- For drawing, use Pointer Events. Apple Pencil gets pressure and smooth lines, and palms are ignored while the pencil is down.

## 6. Look, sound and tech

**Look.** Take the chunky cartoon style of the old art into 3D: bright flat colors, thick navy outlines, big silly eyes. If `docs/look.png` is there, it's a test render of the idea. Match it, then beat it. This recipe made it:

- `MeshToonMaterial` with a three-step ramp (125, 200, 255, nearest filter).
- Outlines from a back-side copy of each mesh in `#1b1440`, pushed out along its normals by 0.045, or 0.03 for small parts.
- A hemisphere light (`#dff2ff` over `#f2b27a`, 1.15), a warm sun with soft shadows (`#ffedc8`, 1.9), and neutral tone mapping.
- Fog the same color as the sky.

Build the critters in code from simple shapes, and animate them in code with squash, stretch, lean and wobble. Give every game its own place, colors and time of day, so you'd know it from a thumbnail. Keep flat menus to the name screen, pause and results.

**Props.** These packs are free to use (CC0), come as glTF, and sit on GitHub under `KayKit-Game-Assets`. Re-skin them with the toon material so it's all one style.

- `KayKit-Restaurant-Bits-1.0`: buns, patties, cheese, lettuce, stoves, counters
- `KayKit-Furniture-Bits-1.0`: beds, couches, pillows, lamps
- `KayKit-City-Builder-Bits-1.0`: cars, roads, buildings
- `KayKit-Prototype-Bits-1.0`: blocks for early arenas

Check the license file of anything else you add.

**Sound.** Every action makes a sound, every game has its own music, and there's a volume control. Making it in code is fine.

**Stack.** Vite, TypeScript, Three.js, Rapier where you need physics, PeerJS, Vitest and Playwright.

- Source goes in `game/`. Shared parts go in `game/src/kit`, and each game in `game/src/games/<name>`. Games never import from each other. Load a game only when someone picks it.
- Keep each game's rules in plain TypeScript with no graphics or networking, running on a fixed step. Bots can then play hundreds of matches in seconds, and the same rules run alone, in a room and on a server later.

**Hosting.** GitHub Pages serves the top folder of `main` at `https://dreamertone.github.io/PartyTrio/`, so don't count on changing that setting. Build in `game/` with base path `/PartyTrio/`, and add a script that copies the finished build to the top folder with a `.nojekyll` file. Never edit those copied files by hand. Keep the forwarding page until job 1 passes, then replace it.

**Online, tonight.** Rooms connect browsers directly with PeerJS, so they work with no accounts. The host's browser runs the rules, in a worker so a hidden tab doesn't stall the room. Your own character always moves instantly on your own screen. Send at most 20 updates a second per player. If the host drops, someone else takes over the room within a few seconds, and restarting the round is fine.

**Online, later.** Job 6 adds a Cloudflare room server in `server/`, running the same rules. The owner has agreed to make a free account.

- The free plan needs SQLite-backed Durable Objects (`new_sqlite_classes`). It allows 100,000 requests a day, and 20 incoming WebSocket messages count as one.
- `wrangler dev --local` runs it with no login. A test room held 20 ticks a second with three players.
- PartyKit's hosted service shut down in October 2026, so don't build on it.

**Testing here.**

- Your container probably has no graphics card. Start Chromium with `--use-angle=swiftshader --enable-unsafe-swiftshader`. The test scene drew correctly that way at about 7 frames a second, so don't judge smoothness there. Step the game clock by hand in tests.
- Stay under these limits instead: 150 draw calls and 150,000 triangles in view at phone quality, 5 MB for the first load, and 8 MB per game.
- To test rooms, run the `peer` package's server locally and join from three separate Chromium processes.

## 7. The 15 games

The names are working titles. The sentence is the promise. Improve anything else.

**1. Fry Fight** (versus). *"Hold the giant fry longer than anyone else."* Seagulls on a pier. Run, flap to glide, and dive to knock the fry loose. It's heavy, so the carrier is slow and can't dive. The skill is knowing when to throw it: over a gap, off a wall, to yourself. The first to 40 seconds takes the round. Arenas: the pier, a turning Ferris wheel, a fishing boat in a storm.

**2. Stack Shack** (co-op). *"Build the order before the customer storms out."* One tiny kitchen, with the grill, pantry and counter too far apart for one person. Ingredients are real objects you carry, throw to each other and stack by hand. Tall orders sway as you walk and can topple. Orders grow from 3 layers to 12, and customers have quirks. Kitchens: a food truck taking corners, a tilting pirate ship, a space station. Show the order as a picture and never point at the next ingredient.

**3. Pass the Smudge** (drawing). *"Copy what you saw before it smudges."* Everyone draws a secret prompt on an easel. Each drawing then gets melted, torn or sneezed on, and the next person sees it for five seconds before redrawing it from memory. After five passes, the last person guesses the prompt out loud. Then you all walk through a 3D gallery where each chain plays back like a cartoon, and you throw tomatoes or roses. With two people, two chains bounce back and forth. There's no score and no settings page. Later rounds bring stranger smudges and prompts you write yourselves. It should feel great with Apple Pencil.

**4. Fishy Business** (sneaky). *"Get your crates past the inspector, and lie about what's inside."* A foggy dock. Smugglers secretly pack each crate with fish (safe, worth little) or contraband (worth triple), then carry it past the inspector, who can question, shake and sniff it but only open one per round. Catch contraband and the inspector takes the points. Open an honest crate and the inspector pays. Contraband drips, rattles or squeaks, and smugglers learn to hide it: walk slowly, stand by the band, pack ice. Everyone takes turns inspecting. Every smuggler brings several crates, so it works with two. The lid opening is the big moment. Arenas: three ports that each ban something different.

**5. Rigged** (versus). *"Add a trap, then survive everyone's traps."* A short obstacle course with a flag at the end. Each round, everyone places one piece: a platform, a fan, honey, a boxing glove, a cannon. Then you all run it at once. If everyone makes it, nobody scores, so it has to stop your friends and not you. By the last round the course is a monster. Arenas: bathtub, treehouse, volcano.

**6. Backseat Drivers** (co-op). *"One car. One steers, one does the pedals, one does everything else."* Deliver something ridiculous across town: a wedding cake, a goat, a crate of soda that blows if you shake it. Everything else means the horn, wipers, boost and a grabby arm on the roof. With two people, share those out. Swap seats at every checkpoint. There are fast risky routes and slow safe ones. Arenas: city, mountain road, beach as the tide comes in.

**7. Act Natural** (sneaky). *"Blend in with the robots, and catch the players who aren't."* A party of 25 identical robots, and you're dressed as one. Do three silly errands without being noticed, and watch for anyone who moves like a human. You get two pies. Hit a player and they're out. Hit a robot and everyone sees you for three seconds. Afterwards, replay everyone's path from above. Arenas: robot wedding, museum gala, school disco.

**8. Pillow Fort** (versus). *"Build a fort, and knock the others out before lights-out."* You're tiny in a giant bedroom. Throw up cushion walls and ramps in a second, and fire pillow cannons and sock bombs. The dark creeps in from the edges until everyone is around the night-light. Building is also how you climb, hide and chase. Arenas: bedroom, living room, laundry room.

**9. Nest Egg** (versus). *"Protect your egg. Smash theirs."* Floating islands with a nest each. Your island makes twigs and the middle makes gold. Spend them on blocks to bridge across, armor for your nest, and gear. While your egg is whole, you come back. After that you have one life. Rush early, build up, or make a truce you plan to break. Late on, the islands drift together.

**10. Meltdown** (co-op). *"Get the ice cream truck to the beach before it melts."* Heatwave creatures swarm the truck, and it only moves while someone is beside it. Everyone picks a different helper: the Scooper blasts, the Cone shields and shoves, the Sprinkler slows and freezes. The best plays combine two of them. Pick upgrades between stops, choose your route, and face a boss at the beach.

**11. Side Hustle** (versus). *"Your stand against theirs. Most money by sunset wins."* Rival snack stands on one street. Make the food, call people over, set prices, hire help and grow. Or release pigeons, swap their sugar for salt, or park a mime next door. You can tell what customers want by looking at them. Money spent on sabotage isn't spent on growing. Arenas: beach, festival, winter market.

**12. Deep Trouble** (co-op, with greed). *"Dig for gems, then climb out before the lava gets you."* Dig through blocks any way you like. Better gems are deeper, lava rises from below, and a full bag slows you down. You share one rope and one cart. The haul belongs to the team, but gold only counts for whoever carries it out. Anyone left behind loses their bag. The escape is the best part.

**13. Inside Job** (co-op). *"One of you sees the map. The others are inside. Talk."* One person sits in the van with the cameras, doors, lights and floor plan. The others sneak through the building and see only what's in front of them. Layouts change every time, guards have habits, and the best loot takes two people to carry. Swap who's in the van each job. Arenas: museum, mansion, a bakery with bank-level security.

**14. Petty Gods** (sandbox or versus). *"Look after your little people, and mess with everyone else's."* One tiny round planet with a tribe each. Fly around as a small cloud god, dropping rain, seeds, cows, bridges, lightning and one very big frog. The tribes farm, build, wander and hold grudges by themselves. Things react: rain and cold make ice, and lightning and forest make fire. Play with no goal, or race for the biggest tribe in ten minutes.

**15. Spin Cycle** (co-op adventure, about an hour, saves as you go). *"You're shrunk inside a giant laundromat. Get out together."* Four chapters. Each one gives every player a different power, and the next swaps them for new ones. Static clings to walls, bubbles lift friends, steam launches things. Nothing can be passed alone. Scenes include the inside of a spinning drum, a ride on a runaway sock and a lint monster. Keep changing the idea before it gets old.

## 8. The night

**Files to set up first, if they aren't there yet**

- `AGENTS.md`, under 30 lines: read `docs/BRIEF.md`, `docs/STATE.md` and `docs/QUEUE.md` before doing anything, plus the commands to install, test, build and publish.
- `docs/BRIEF.md`: this file, unchanged.
- `docs/QUEUE.md`: the jobs below, each marked waiting, building, checking, live or parked.
- `docs/STATE.md`: what's live, what you're in the middle of, the next step, decisions made and known problems. Keep it good enough that someone with no memory of tonight could continue from it.
- `docs/MORNING.md`: a note for the owner (see below).

**Jobs, in order**

1. The kit and the Boardwalk: critters, camera, all three kinds of controls, rooms, warm-up, rounds, twists, results, bots, sound. It passes when three people can meet on the Boardwalk, run around and fire each other out of the cannon, and it goes live right then.
2. Fry Fight
3. Stack Shack
4. Pass the Smudge
5. Fishy Business
6. The Cloudflare room server, tested locally and switched off until the owner connects it, with steps they can follow on a phone
7. Rigged, then the rest in the order of section 7

**For each game**

1. Write half a page in `docs/games/<name>.md`: the sentence, the buttons, what a player knows at minute 1, minute 10 and hour 3, the three arenas, six twists, and how it works with two.
2. Build it with plain blocks and play full matches with bots. If there's nothing to decide, change the design now, while it's cheap.
3. Make it look, sound and feel finished.
4. Run the check in section 9. Fix what fails and check again.
5. Open its door on the Boardwalk, publish, look at the live link, and update the docs.
6. Start the next job straight away.

**Rules for the night**

- One finished game beats three half-finished ones. Don't start a game until the one before it is live or parked.
- A summary isn't an ending. When a job is done, start the next one in the same turn. The night is over when the queue is empty or you're cut off.
- Assume you could be cut off at any moment. Commit and push to `main` at least every 30 minutes, and right away if you're close to a usage limit. The live link always works, and unfinished work stays behind boarded doors.
- If one problem has eaten 40 minutes, simplify it. If a game still fails after three checks, park it, write down why and move on.
- If `docs/REVIEW.md` or `docs/FEEDBACK.md` exists, read it before each job. Feedback from the owner and friends beats everything in this file. Fix those things first.
- You may commit and push to `main` here, install npm packages and download free assets. Don't touch other repos, make accounts, spend money or rewrite history. The repo is public, so keep secrets and personal details out of it. Pull before you push, because someone else may add notes.
- Helpers are welcome for separate pieces, such as arenas, sounds and tests. Never put two in the same files.

**The morning note.** Keep `docs/MORNING.md` current after every job, under 200 words, in plain language: the link, what's ready, which game to try first, what isn't done, anything that needs the owner, and three things to notice while playing with friends.

## 9. The check

A separate agent does this with fresh eyes. It doesn't read the builder's notes and it doesn't touch the code. If you can't start one, do it as a separate pass and begin from the running game.

There are no scores. AI reviewers hand out tens, and it proves nothing. Each line is a pass or a fail, with proof, in `docs/checks/<name>.md`. A game goes live when every line passes.

1. **Cold read.** After only the warm-up and the first 15 seconds, the checker writes down the goal and what each button does. It matches the game's sentence.
2. **Always obvious.** In ten screenshots from random moments, you can tell what to do, who's ahead and what just happened.
3. **It can't play itself.** Someone who does nothing never wins. Over 50 simulated matches, a bot that plays properly beats one that mashes buttons at least 8 times in 10. In co-op, a team of mashers fails at least 8 in 10. Skip this for Pass the Smudge and for Petty Gods without a goal.
4. **Real choices.** The checker names three moments where two good players would do different things, and why.
5. **Enough to it.** Three arenas that change how you play, and six twists you can feel without reading. Pass the Smudge needs eight kinds of smudge instead, and Spin Cycle needs its four chapters.
6. **Whole matches.** Alone with bots, with two people and with three: Boardwalk to results and back, with no errors.
7. **Every device.** A full round by touch alone at phone size (844 by 390) and iPad size (1180 by 820), one with keyboard and mouse, and one with a simulated controller.
8. **Bad internet.** With 150 ms of delay and some lost messages, movement still looks smooth. Someone reloads mid-match and gets their character back.
9. **Light enough.** Inside the limits in section 6.
10. **Looks right.** In ten screenshots next to `docs/look.png`, nothing floats, clips, goes unlit or looks like a placeholder, and you can tell which game it is.

What no agent can check is whether it's fun. The people playing it decide that, so make it easy for them to tell you.
