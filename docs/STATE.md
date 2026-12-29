# Party Trio

The Boardwalk, Fry Fight, Stack Shack, Pass the Smudge and Fishy Business are live at https://dreamertone.github.io/PartyTrio/. Public releases e97b25b, ef3efed, 223f936, 0a920c8 and 3487524 were checked through Chromium on Pages. No REVIEW.md or FEEDBACK.md at the start of Rigged.

## In progress

Job 7, Rigged, behind a development-only door. The block prototype had a few zero-score matches and too many draw calls. Shorter race clocks, better jump timing and instanced traps are in place. 79 tests passed. Using game/tests/rigged-frames.mjs, rigged-devices.mjs and rigged-matches.mjs in separate Chromium processes. Complete the independent review, record all ten lines in docs/checks/rigged.md, then make the door public, publish and verify it. Next is Backseat Drivers. Read any new owner feedback at each job boundary. Local server client b46e891 is live, the public setting is blank and the optional Worker is off.

## How to continue

Work under game/. Node 24, npm ci and system Chromium. npm test for rules and bots, npm run e2e for the three-browser room and cannon. The other browser scripts under tests/ use separate Chromium processes and the real worker clock with fixed-step bursts for time skips. Use SwiftShader. Local room tests use a loopback relay. Network and browser commands in this workspace require sandbox escalation. Run browser suites separately when the software GPU is busy.

Publish with npm run publish:pages in game/. Commit game, updated docs, generated root index.html, party-assets and .nojekyll together. Keep older hashed chunks. Pull before pushing to main. Use node tests/live.mjs "Rigged" when the public script matches the local build. Eight hourly follow-ups were scheduled for this chat.

## Decisions and limits

- Fry Fight has seven rounds with a 95-second horn. Early review caught an obstructed camera and missing direction glyphs. Both were fixed.
- In Stack Shack, win five of nine waves of up to four tickets. Plate clearance was fixed and tested against jumping into the jumbo stack.
- Pass the Smudge has two scoreless series, optional custom subjects and six pictures per chain. Acknowledged paintings are omitted from repeat messages. Peers retain full game state for migration. Secrets are hidden in the interface, so play with trusted friends.
- Fishy Business rotates the inspector over eight two-player or nine three-player shifts. The three ports reward patience, controlled speed and gentle turns. The kit now supports a continuous hold and cumulative point totals.
- Only the worker loads Vite rules now. Cloudflare bundles each shared game from its rules.ts, with no per-game registration change. See server/README.md and docs/checks/rooms.md. No Cloudflare credentials are needed locally. The owner controls rooms.json at the repo root.
- See docs/checks for independent evidence and commands. Real iPad, Pencil and home networks remain unverified. Cloudflare stays off until the owner connects it.
