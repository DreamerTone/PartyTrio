# Party Trio

Boardwalk live at e97b25b. Public HTML and bundle verified. Playwright opened the live link and entered solo on a touch viewport. No feedback files at the job 2 boundary. Fry Fight is in checking. Its door is open only under Vite dev until section 9 passes. Do not publish from dist with a failed check.

- Three arenas, seven rounds, six twists. Rules and rendering in game/src/games/fry-fight. A 95 second horn keeps matches moving. Early screenshots caught a repeated rail launch and lagging fry. Both fixed. An automated regression covers the rail.
- Tests run in game/. npm test covers kit, bot play and the masher comparison. npm run e2e covers room and cannon. node tests/frames.mjs regenerates ten views for an independent checker. node tests/matches.mjs and node tests/devices.mjs use the dev worker clock and separate Chromium processes. Run the browser suites separately if the software GPU is overloaded. Test relay stays on loopback. Physical devices and public NAT combinations unverified.
- Next finish the device, network and visual checks and get a fresh reviewer per section 9. Write docs/checks/fry-fight.md. On pass make the door unconditional in game/src/kit/types.ts, run npm run publish:pages, commit the source with the generated root files and push. Run node tests/live.mjs once GitHub Pages has updated. Update docs and start Stack Shack. Check for new feedback first.
- Node 24, npm ci and system Chromium. Network or browser commands require escalation in this workspace. Scheduled eight hourly chat follow-ups. No Cloudflare account actions needed.
