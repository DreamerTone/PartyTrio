# Job 10: the last coat of varnish

Job 9 is checked and live, and it's wonderful. Claude met on the pier with up to five browsers at once, over a line with 120 milliseconds of delay and lost packets: rooms, scanning, the typed code, joining halfway, AGAIN from a friend, reloading, leaving and the host switching apps all work, and every match ended with the same score on every device.

Claude changed a few things since, so pull first:

- `game/room.js`: a friend who reloads gets his own gull back, a device that died can't hold its place, a full pier looks again for 3 seconds before it says so, and there are two more public helpers for finding a way between two homes.
- The bots adjust to whoever plays alone. `ease` goes up a little after a loss and down after a win (`game/fight-view.js`, `game/bots.js`).
- While the pictures load, a fry box fills up, and a picture that fails is asked for again.
- `game/art/share.png` shows up when somebody sends the link.

This is the last job for Fry Fight. No new features.

## Smooth on every device

- Measure the time between frames. When the last 2 seconds averaged more than 19 milliseconds, take one step down: first the glow is worked out at half its size, then the rain, spray and water get half as much detail, then feathers, crumbs and dust are halved. After 15 smooth seconds go one step back up, and never more than once in a match.
- The pixel art, the gulls, the fry, the boxes, the signs, the words and the fight itself never change with it.
- Look for anything that makes new arrays or objects every frame in the drawing, the effects and the online part, and reuse them where it's more than a handful. A stutter from cleaning up memory is worse than a slightly lower frame rate.
- An iPad that comes back from another app sometimes loses the picture. Check that it comes back by itself, in a match, on the title and in a room.

## Clean up

- Read through all of it once. Remove code, pictures and comments nothing uses any more.
- Bring `docs/NOTES.md` up to date, still under 60 lines, so that whoever builds the next game knows what can be shared: controls, controllers, rooms, sync, sound, music, screen sizes and the loading box.

## Then you're done

After this push, Fry Fight is finished. Turn off your 10 minute schedule. The owner looks at every piece next, and new jobs only come after that.

## How I check it

The whole list again: a match on nine screens, controllers, mouse and pencil, three friends online, the sound, a slow connection and a lost picture. The simulated matches have to come out exactly the same as before.
