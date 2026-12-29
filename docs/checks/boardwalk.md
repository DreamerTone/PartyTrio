# Boardwalk launch check

- Playwright with system Chromium and SwiftShader. Checked the name screen at 1152 × 720, 390 × 844 and 844 × 390. Reviewed a solo scene with two bots. Touch, keyboard, simulated pad, audio and the reusable results picker were also exercised in isolation.
- `npm test` covers two-player launch, drop and return, vote threshold, practice, twist, results, crown and input validation.
- `node tests/migration.mjs` runs three Chromium processes on a real local PeerServer using a local test-only WebRTC relay. Drops and returns, two host migrations, then synced movement with 150 ms delay and every seventh message dropped passed. Public networks and physical iOS devices were not used.
- PASS for job 1. `npm run e2e` started separate Chromium processes, ran Pep, Mango and Zip onto the pier, had Pep climb in and Mango fire, verified the same launch and flight in all three, then reloaded Zip into the same seat. Moved input sampling out of the render loop after an early run overshot the cannon. Initial 85 calls and 113,316 triangles. All assets combined under 0.8 MB.
- GitHub Pages served the new bundle. Playwright loaded the production URL in Chromium with touch enabled, tapped solo and jump, and returned the Boardwalk title without page errors.
