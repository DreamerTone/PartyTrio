# Party Trio

Boardwalk passed the three-browser gate. Publishing from main with all doors boarded. Verify the deployed index references the same script as root index.html before marking live. Next check for feedback and start Fry Fight.

Use game/ with npm ci, npm test, npm run e2e and npm run publish:pages (see AGENTS). Node 24, system Chromium and SwiftShader. In this workspace use escalated execution for network or Chromium. Test relay stays on loopback. Public WebRTC reachability varies with NAT. No physical devices tested.

Rules advance 30 Hz in a worker, snapshots 15 Hz. See kit/types.ts, rules.ts and world.ts for interfaces. Add lazy games under game/src/games/<lowercase-hyphenated-name>/{rules,view}.ts exporting rules and make (view re-exports rules). Keep open empty in production until each check passes. Inspect docs/checks/boardwalk.md and game/tests/browsers.mjs for the test harness. Load testers can use window.trio.advance in dev on the host. Eight hourly follow-ups scheduled in chat.
