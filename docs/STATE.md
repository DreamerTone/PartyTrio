# Party Trio

The Boardwalk, Fry Fight, Stack Shack and Pass the Smudge are live at https://dreamertone.github.io/PartyTrio/. Public releases e97b25b, ef3efed, 223f936 and 0a920c8 were checked through Chromium on Pages. No REVIEW.md or FEEDBACK.md at the start of Fishy Business.

## In progress

Job 5, Fishy Business. Read docs/games/fishy-business.md. The kit now supports continuous held action for opening a lid and coin totals across rotating inspection duties. Two new regression tests cover holding, releasing, disconnect staleness, scoring and rematch. The door is development-only. Simulations (game/tests/fishy.test.ts) passed 48/50 against a navigation-assisted masher. Port rotation staggers inspections to show every player all three. The dock views are drawn. First tests caught overlapping crates at the boat and a passing player stealing the target during a hold. Both have fixes. Finish device and multiplayer runs with node tests/fishy-devices.mjs and node tests/fishy-matches.mjs. Regenerate browser views via node tests/fishy-frames.mjs and use an independent reviewer for the ten checks. Write the proof in docs/checks/fishy-business.md. After approval make the door public, publish, then verify the live game. Read any new owner notes and start job 6 immediately.

## How to continue

Work under game/. Node 24, npm ci and system Chromium. npm test for rules and bots, npm run e2e for the three-browser room and cannon. The other browser scripts under tests/ use separate Chromium processes and the real worker clock with fixed-step bursts for time skips. Use SwiftShader. Local room tests use a loopback relay. Network and browser commands in this workspace require sandbox escalation. Run browser suites separately when the software GPU is busy.

Publish with npm run publish:pages in game/. Commit game, updated docs, generated root index.html, party-assets and .nojekyll together. Keep older hashed chunks. Pull before pushing to main. Use node tests/live.mjs "Fishy Business" when the public script matches the local build. Eight hourly follow-ups were scheduled for this chat.

## Decisions and limits

- Fry Fight has seven rounds with a 95-second horn. Early review caught an obstructed camera and missing direction glyphs. Both were fixed.
- In Stack Shack, win five of nine waves of up to four tickets. Plate clearance was fixed and tested against jumping into the jumbo stack.
- Pass the Smudge has two scoreless series, optional custom subjects and six pictures per chain. Acknowledged paintings are omitted from repeat messages. Peers retain full game state for migration. Secrets are hidden in the interface, so play with trusted friends.
- See docs/checks for independent evidence and commands. Real iPad, Pencil and home networks remain unverified. Cloudflare stays off until the owner connects it.
