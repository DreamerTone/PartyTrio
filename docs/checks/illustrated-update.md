# Illustrated update and solo controls

Player feedback changed three requirements after the last door opened. Use this record for the current art direction, iPad launch and solo controls. Individual game checks document their original releases.

## Solo ownership

A missing controller sample used to give the disconnected player's seat to a bot after 2.05 seconds. That fallback also ran during Play solo. It now applies to multiplayer rooms. A solo session suspends after 250 ms without samples, and the human's seat stays theirs. An idle input is valid. After starting a round, opponents, partners and hazards can still act while the player stands still. In Backseat Drivers each seat controls only its assigned part of the vehicle.

- Pass. The worker tests cover idle starts in all 15 games, deliberate movement, missed controls, entering a door, practice ending, voting and the first drawing after a custom prompt. A press that starts play also goes to the game.
- Pass. `node tests/solo.mjs` cuts off control messages for over two seconds, hides the page during movement, holds a thumb through a door and round change, pauses from the menu, restores a cached page and checks a simulated controller. The character stayed human. Old movement cleared on return.
- Pass. `npm run e2e` connected three browsers. Each saw the same cannon launch. The returning guest reclaimed the same seat after a reload. The local migration check also passed.
- Automated bot recordings use a test-only driver in Playwright. The live app has no switch to turn a solo player into a bot.

## Presentation

- Pass. `node tests/illustrations.mjs` entered all 15 doors at 844 × 390 and captured practice and the first round. All 15 kept the local player human. Practice samples reached at most 48 draw calls and 48,396 triangles. We also checked the menu at 1180 × 820, 390 × 844 and 1440 × 900.
- The menu and Boardwalk use 2D illustration. The games use illustrated characters and parallel projection. Floors, moving props, jumps, the planet and collision geometry still use the existing game engine. Camera framing keeps the whole kitchen and first fry pier visible. The touch hint moved below the starting characters in those two games.

## iPad launch

- Pass. After `npm run build`, `node tests/install.mjs` showed only setup in simulated mobile and desktop-mode iPad tabs. Both standalone signals opened the app. iPhone and Mac browser sessions opened normally. The test checked the room code, layout, manifest start address, scope and icon sizes.
- These checks used Chromium with simulated device signals and software graphics. They cannot establish Safari installation behavior, hardware frame rates or Pencil behavior on a physical iPad. The browser walkthrough sampled opening rounds. It did not repeat every full match from the individual game checks.
