# Optional Cloudflare rooms

**Off by default.** The [game](https://dreamertone.github.io/PartyTrio/) uses direct PeerJS rooms while [rooms.json](../rooms.json) has an empty address. Solo always runs on the device. Try the optional server if friends on different networks have trouble reaching one another.

## Set up from your phone

1. Sign in at [Cloudflare](https://dash.cloudflare.com/) and stay on Workers Free. In Workers & Pages choose **Create application**, then the option to import a repository for a **Worker**. Use the browser’s desktop site option if a control is hidden.
2. Connect GitHub and select just **DreamerTone/PartyTrio**. Choose branch **main**. In build settings set the Worker name to **party-trio-rooms**, the root directory to **server**, the build command to `npm run check` and the deploy command to `npx wrangler deploy`. Leave package installation enabled. If offered a watch list, include both server and game/src. The rules live in the latter.
3. Pick your workers.dev subdomain if asked. Deploy. The Wrangler file creates the free-plan SQLite Durable Object. No database, API token in the repo or payment details are needed. If asked to upgrade, stop and keep using direct rooms.
4. Open the new HTTPS address with `/health` at the end. Check that you see the game names and 20. Copy the address **without** `/health`.
5. In a browser open [the GitHub editor](https://github.com/DreamerTone/PartyTrio/edit/main/rooms.json). Replace the empty value with your address, as in `{"server":"https://party-trio-rooms.example.workers.dev"}` using your own subdomain. Keep the quotes. Commit to main. Only the public address belongs in this file.
6. Wait for Pages to finish. Check [the published setting](https://dreamertone.github.io/PartyTrio/rooms.json), reload the game on both devices, make a **new** room and share the code. Existing rooms stay on their original connection.

**Switch off** by changing the file back to `{"server":""}` and starting a fresh room after Pages updates. To stop hosting too, remove the Worker in Cloudflare after everyone leaves. A redeploy or restart can end a running room. Check usage in the dashboard. Free quotas are shared across the account.

## Local checks

Use Node 24. From server/ run `npm ci`, `npm run check`, then `npm run dev` to start Wrangler locally. No login needed. In a second terminal run `npm test` from server/. In game/ install with `npm ci`, then run `node tests/cloud.mjs` with Chromium available. For manual development use `VITE_ROOM_SERVER=http://127.0.0.1:8787 npm run dev` from game/. Only the development build accepts this local override. Stop the emulator with Ctrl+C.

Each five-character code maps to one SQLite-backed Durable Object. It keeps the active match in memory, uses the same fixed-step rules as the host worker and sends at most 20 snapshots a second per socket. It stops ticking when empty. A disconnected seat is reserved for the original tab. Empty rooms can disappear at any time. A bot covers a silent seat after about two seconds. Room codes are for trusted friends. Participants receive game state, including hidden information, so a modified client could spoil secrets. No chat, drawings or names are written to storage by the game.
