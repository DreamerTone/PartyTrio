# Party Trio

The Boardwalk, Fry Fight, Stack Shack, Pass the Smudge, Fishy Business, Rigged, Backseat Drivers, Act Natural, Pillow Fort, Nest Egg, Meltdown, Side Hustle, Deep Trouble, Inside Job, Petty Gods and Spin Cycle are live at https://dreamertone.github.io/PartyTrio/. Public releases e97b25b, ef3efed, 223f936, 0a920c8, 3487524, a3ad079, 27e80da, a48c3de, 2b88dd8, ebeefdc, 3487ead, 499ef07, bd07aeb, e17cf56, 2731e76 and 05250a7 were checked through Chromium on Pages. The optional Worker client b46e891 stays off until the owner sets rooms.json.

## Player feedback update

Release 79f68c1 is live. All 74 files matched the local build byte for byte on Pages (1,975,525 bytes). The public Boardwalk led to Spin Cycle, which waited for a new input and paused and resumed correctly. Both iPad browser profiles showed setup on the public URL. Both standalone profiles entered the app. The iPhone and Mac controls loaded normally in a browser. These device profiles ran in Chromium. The optional server remains off.

Player feedback supersedes the original look reference and solo disconnect behavior. Keep the illustrated menu, 2D Boardwalk, character sprites and parallel camera views throughout the 15 games. Keep iPad play restricted to Home Screen launches. Browser invitations on iPad show the room code with setup instructions.

In Play solo the human always owns their seat. Two bots fill the other seats. Practice and rounds wait for fresh input. Solo pauses during control loss, in the menu and in the background. Keep the disconnect handoff for multiplayer. See [checks and limits](checks/illustrated-update.md) and the [play guide](MORNING.md).

## Original queue complete

All 17 jobs in docs/QUEUE.md are complete. No game is parked or still being built. Release 05250a7 opened the last door. Chromium loaded the public Boardwalk, walked into Spin Cycle and displayed its practice prompt. All 65 deployed files matched the local build byte for byte, totalling 1,861,574 bytes. Published rooms.json still selects PeerJS. The separate Cloudflare server is built and tested locally. It remains disabled as requested.

The original game suite passed 295 tests in 52 files. The three-browser Boardwalk cannon and rejoin test passed too. For each game's checks, see docs/checks. Device checks use Chromium, simulated controls and software graphics. Network tests use local peers with simulated delay and loss. Real iOS hardware, Apple Pencil, home connections, fun and difficulty still need players. No feedback or review file was present at the final check.

## How to continue

Read docs/BRIEF.md and any new docs/FEEDBACK.md or docs/REVIEW.md. If the queue is unchanged, there is no unfinished game to resume. The owner can follow docs/MORNING.md to play and server/README.md for the optional server.

Work under game/. Node 24, npm ci and system Chromium. npm test for rules and bots, npm run e2e for the three-browser room and cannon. The other browser scripts under tests/ use separate Chromium processes and the real worker clock with fixed-step bursts for time skips. Use SwiftShader. Local room tests use a loopback relay. Network and browser commands in this workspace require sandbox escalation. Run browser suites separately when the software GPU is busy.

Publish with npm run publish:pages in game/. Commit game, updated docs, generated root index.html, party-assets and .nojekyll together. Keep older hashed chunks. Pull before pushing to main. From game/ use node tests/live.mjs "Spin Cycle" when the public script matches the local build, then node tests/live-bundle.mjs to compare the deployed files. Eight hourly follow-ups were scheduled for this chat.

## Decisions and limits

- Fry Fight has seven rounds with a 95-second horn. Early review caught an obstructed camera and missing direction glyphs. Both were fixed.
- In Stack Shack, win five of nine waves of up to four tickets. Plate clearance was fixed and tested against jumping into the jumbo stack.
- Pass the Smudge has two scoreless series, optional custom subjects and six pictures per chain. Acknowledged paintings are omitted from repeat messages. Peers retain full game state for migration. Secrets are hidden in the interface, so play with trusted friends.
- Fishy Business rotates the inspector over eight two-player or nine three-player shifts. The three ports reward patience, controlled speed and gentle turns. The kit now supports a continuous hold and cumulative point totals.
- Rigged uses 20 seconds of building and up to 23 of racing in 12 heats. The fixed browser strategy struggled with lava. Adaptive bots got 135 of 180 lava flags. Ask friends for feedback on this difficulty.
- Backseat Drivers uses two checkpoint swaps over each of nine deliveries. A roof crew now delivers 108 out of 108 in simulation versus 72 without tools. See docs/checks/backseat-drivers.md for the brake and version mismatch rechecks.
- Act Natural uses 25 party robots plus two or three disguised players. An errand pays one and catching a player pays two. Parties last up to 50 seconds with a five-second replay. Early knockouts can cut duels short. When nobody can score after the last pie lands the replay starts immediately. In twelve matches duels averaged 497 seconds and trios 539. Two duels finished under eight minutes.
- In Act Natural the three synchronized browsers tied at 30 and the scripted pair finished in about 7½ minutes by rushing the centre. Local server smoke also passed all seven games. See docs/checks/act-natural.md.
- Pillow Fort passed and the public bedroom warm-up loaded. All eight games also passed the optional local server check with a guest takeover after 2.04 seconds. Avoid running multiple Chromium suites concurrently. SwiftShader stalled the first duo test.
- Nest Egg now has twelve flights, at most 46 seconds each. Duels averaged 522 seconds and trios 574. One duel took 458 seconds. The final browser checks succeeded after changing how scripted players passed one another on a shared bridge. Network traces were sparse on SwiftShader. All nine games passed on the local Worker.
- Meltdown needs five cold tubs including the last delivery. The two-player room recovered after a loss on the first shortcut and finished with 12% cold. Bot-only cannon launches no longer interrupt solo players on the Boardwalk. All ten warm-ups and opening rounds passed on the local Worker with idle takeover after 2.08 seconds.
- Side Hustle passed after reconciling dollar labels across a guest reload. New guests joining mid-match now wait until the Boardwalk. All eleven games passed on the optional local server and takeover took 2.09 seconds.
- Deep Trouble uses a side view so players can see the shaft and lava. The cart banks gems only. Quotas are 10, 12 and 14 points per player. The iPad test found an arena initialization race. Rendering now waits for the first practice tick. Local Worker tested twelve games with 2.08 second bot takeover.
- Inside Job rotates the van through nine jobs. The duo drone helps lift a heavy prize. All three fixed routes won four jobs. Keeping the rear doors open earned six on a second solo route. All thirteen games passed the local Worker with takeover in 2.1 seconds.
- Petty Gods lives on a tiny sphere with up to seven workers outside per tribe. Simultaneous frog casts and simultaneous meal raids were fixed. Bot duels split 15 and 32 with three ties. Races, a three-player free play vote and the public rain lesson passed. The optional local Worker handled all fourteen games and takeover in 2.02 seconds.
- Spin Cycle has four chapters of six stretches. Each player's device saves the furthest stretch, plus best times. The gold pad in practice resumes the furthest checkpoint in the group. It survives a reload and a change of party size. The device tests in tests/spin-devices.mjs use browser inputs for a whole stretch. The longer tests/spin-matches.mjs uses a recorded input stream in the test worker for play between gates and votes. Full 50-seed rule checks use SPIN_FULL=1 npm test -- tests/spin.test.ts. Original control, timing and movement evidence is in docs/checks/spin-cycle.md.
- The optional Wrangler emulator tested all 15 games, a three-player room and takeover in 2.10 seconds. No Cloudflare account or external deployment was needed.
- Only the worker loads Vite rules now. Cloudflare bundles each shared game from its rules.ts, with no per-game registration change. See server/README.md and docs/checks/rooms.md. No Cloudflare credentials are needed locally. The owner controls rooms.json at the repo root.
- See docs/checks for independent evidence and commands. Real iPad, Pencil and home networks remain unverified. Cloudflare stays off until the owner connects it.
