# Job 9: friends on the same pier

Job 8 is checked and live. Claude looked at nine screens from a small phone to an ultra-wide monitor, joined with three controllers, played with only a mouse and only a pencil, and everything did what it should. Great work.

Claude also gave the gulls real voices: `game/sounds/effects.wav` is a sound pack, and `clip` in `game/sound.js` plays pieces of it at a set loudness. Leave those numbers alone too.

Now the thing the whole pack is for: two or three friends, each on their own device, fighting over the same fry.

Claude prepared the difficult part, so this job is mostly about connecting it and making it feel lovely:

- `game/sync.js` is the shared fight. Every device runs all of it with your `newFight` and `stepFight`, only the buttons travel, and when somebody's buttons arrive late the last moments are replayed with them. It was tested with three pretend devices over bad connections: every match ended with the same score everywhere, also when somebody joined halfway or froze for a second. Use it as it is. If you think something in it has to change, say so in your reply.
- `game/vendor/peerjs.min.js` (version 1.5.5) connects browsers directly, and `game/vendor/qrcode.mjs` (version 2.0.4) works out the code to scan. Both are MIT, and their licenses are next to them. Load them only when somebody opens a room or a friend's link.
- Pictures in `game/art/ui/`: `code-board` (135 by 149, with paper of 111 by 111 at 12, 8) and the lines `line-share`, `line-copied`, `line-finding`, `line-lost` and `line-full`. The FRIENDS, SHARE and X signs are already there.

## Opening the pier to friends

- The title shows PLAY and FRIENDS next to each other. After a match it's AGAIN and FRIENDS.
- FRIENDS opens a room. The two bots fly off the pier and only the player's own gull stays. FRIENDS turns into SHARE with a small X beside it, the sentence changes to `line-share`, and `code-board` drops onto the boards on the right with a thud, in front of the fish stall.
- The room is six random letters and digits, without the ones that look alike. The link is the game's own address with `#` and those six behind it. The host's address bar shows it too.
- The board shows that link as a code to scan: level L, 3 pixels a square, color 43 22 38, in the middle of the paper, not tinted by the evening light. Claude scanned it from a screenshot in all three skies.
- SHARE opens the share sheet with the link. Where there's no share sheet, it copies the link and `line-copied` shows for 2 seconds.
- X closes the room and the bots fly back in.

## A friend arrives

- He opens the link and sees the title with `line-finding` instead of the sentence, and an X to give up. There's nothing to type, no names and no chat.
- As soon as he's connected, his gull flies in from the sea with a cry and lands with a puff, on everybody's screen. The first friend is the green gull and the second is the sailor. So whoever stands on the pier is in the room. When somebody leaves, his gull flies off.
- Anybody in the room can press PLAY or AGAIN. The bots fly in for the empty places when the match starts.
- A friend who arrives during a match takes over a bot's gull right away, with a cry and the white marker. Somebody who leaves, or goes quiet for more than a second, is replaced by the bot and gets his gull back when he returns.
- With three people already there, the next one sees `line-full` for 3 seconds and then the normal title.
- On everybody's own screen the white marker, the camera, the bite button with the right hat and the louder sounds belong to his own gull. For the first 4 seconds the marker also shows under his own box.

## It keeps working

- The host will often leave the page for a moment to send the link. When he comes back, the same room is still open. A friend who opens the link in the meantime keeps trying every 2 seconds for two minutes, and only then sees `line-lost` for 4 seconds and the normal title.
- If a friend loses the host for more than 3 seconds during a match, the match simply goes on with bots on his own device.
- One failed connection never breaks the game. Playing alone doesn't need any of this, doesn't load it and stays exactly as it is.

## How it connects

- Keep the room in one file, `game/room.js`, so the service behind it can be swapped later. The host's id is `partytrio-fry-` and the six characters. Leave the PeerJS servers at their defaults.
- Room messages (who's here, somebody pressed a sign) go over PeerJS's own channel, `reliable: true` and JSON. The fight goes over a second channel on the same connection: `createDataChannel('fight', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 })`, as JSON text. Skip a packet when more than 20,000 bytes are still waiting.
- Take only what you expect from a packet. Anything broken or from a different version gets ignored, never an error.

## Using `sync.js`

- `makeSync(seat)`: the host is seat 0 and friends are 1 and 2. The host starts a match with `sync.begin(match, fight)`, where `match` goes up by one each time and `fight` comes from `newFight` with the right `people`. Friends get it with their first packet.
- Every frame: `sync.replay()` and then `sync.step(input)` as many times as `sync.due(seconds, now)` says. Both give back the events to show and play. An event never comes twice, even when a moment is replayed.
- After the steps, the host sends `sync.speak(now, seat)` to each friend, and a friend sends `sync.speak(now)` to the host. Whatever arrives goes into `sync.hear(packet, now, seat)`. `now` is always `performance.now()`.
- `sync.take(seat, true or false)` gives a gull to a person or back to its bot. It uses your `setPerson`.
- Controllers on the host's own screen keep working the way they do now: hand their buttons over with `sync.step(input, { 1: buttons })`. Online friends get the places that are left. On a friend's device only his own gull is played, by touch, keys or the first controller.
- Add `sync.nudge[0]` to `[2]` to where the gulls are drawn and `[3]` to the fry, so a correction glides instead of jumping.
- Celebrate only when `sync.over` is true. The gasp has to come from an event as well, so nobody sees it twice. Only the host slows down his clock for it, and the friends follow it by themselves.

## How I check it

Three browsers with 120 milliseconds of delay and 3 percent of packets lost. I open a room, scan the code, join before and during a match, play to the end, press AGAIN from a friend's device, leave, come back, close the host's page and look for errors on all three. I compare the scores at the end, and I play alone without internet.
