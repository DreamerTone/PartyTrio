# Optional room server

Local only. Wrangler 4 ran the Worker with a SQLite-backed PartyRoom binding in local mode. No account, login, public deployment, paid service or remote database was used.

- From server/, `npm run check` and `npm test` against `npm run dev` passed. Three players moved together at 30.00 simulation steps and 19.33 snapshots per second in the measured window. The cap is 20. Missing codes, repeated creation and a fourth player were rejected. Silent controls triggered a bot after 2,038 ms. Input returned the seat. After a host disconnect the other two stayed connected and the host rejoined with the same avatar and ID.
- Four parallel two-player rooms walked around the Boardwalk, chose a different game each, started practice and reached round one. The first attempt got caught on the Boardwalk cannon en route to the studio. Walking around it let all four pass.
- In game/, `node tests/cloud.mjs` used three Chromium processes on loopback. All agreed on profiles and a reloaded guest’s movement before voting into Fishy Business. Four actual room sockets including the reload exchanged 601/693, 473/532, 16/16 and 171/207 messages. No browser errors or PeerJS traffic.
- With the emulator stopped, `npm run e2e` passed via local PeerJS. All saw the cannon fire and the same seat rejoin. All 65 unit and simulation tests passed. After building, `node tests/transport.mjs` intercepted sockets in Chromium. The production build picked PeerJS with the empty repository setting, and only the specified Worker with a sample owner configuration. A query parameter could not change the destination.

See [the phone setup guide](../../server/README.md). Real Cloudflare latency, account setup and cross-network play remain unverified.
