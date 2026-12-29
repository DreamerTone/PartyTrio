# Job 8: every screen, every controller

Job 7 is checked and live. Claude recorded what comes out of the game: the three versions stay in step, the song opens up on PLAY, follows the sky, goes up at 7 and makes way for the winner's tune. Lovely work.

Two notes from that. The action sounds were 6 to 25 dB quieter than the song, so nobody would have heard a bonk. Claude lifted them in `game/sound.js` (see `lift`), so leave those numbers alone. And the lights at night are a bit shy: make them a third brighter on their beat instead of a fifth, so everybody notices that the pier is dancing.

Friends will open this on phones and computers, so it has to be just as good there. On the iPad nothing changes.

New pictures in `game/art/ui/`: `sign-turn` (two pictures side by side, 132 by 92 each, plus its glow), `key-move`, `key-jump`, `key-bite`, `pad-move`, `pad-jump` and `pad-bite`.

## It fits every screen

- Work out the size in real screen pixels, W by H: scale is the largest of `ceil(H / 427)`, `floor(min(W / 560, H / 290))` and `ceil(devicePixelRatio)`. That gives 4 on the owner's iPad, 3 on an iPhone in Safari, 3 on a 1920 by 1080 monitor and 4 on a very wide one. Right now phones and wide monitors are zoomed in so far that half the fight is off the screen.
- When the screen is wider than the pier at that scale, the painting carries on past both edges: sky, sea, pier, lights, rain and waves are mirrored there and sink into shadow, down to a third of their brightness 110 pixels out. Gulls, the fry, signs and boxes are never mirrored.
- With 290 rows or more, the title shows everything from the FRY sign down to the gulls' feet. With fewer, the sign moves up and its ropes get cut off first.
- The boxes always stay clear of the clock, the notch and the corners.

## Phones

- Held upright, `sign-turn` hangs in the middle, the two pictures take turns every 0.6, the picture behind it dims to 40 percent and the match waits. Turned sideways, it swings up out of the way and the match goes on. The same on an iPad held upright.
- On Android, PLAY also goes full screen and keeps the phone sideways, if the browser lets it. Never on an iPhone or iPad.
- The screen doesn't fall asleep during a match.
- The buttons stay under the thumbs, clear of the notch and the home bar.

## Computers

- Left and right arrows or A and D move. Space, W or up jumps. X or J bites and throws. Enter, Space or a click presses the sign.
- The last thing somebody used decides what's shown. After a touch, the round buttons are there. After a key, a mouse, a pencil or a controller, they aren't.
- In the first match with keys or a controller, the same three pictures show up in the same corners for a moment, each with its label underneath: the move ring with `key-move`, the wing with `key-jump`, the beak with `key-bite`, or the `pad-` ones for a controller. Each one drops away once it's been used, and all of them after 8 seconds.
- The arrow cursor disappears during a match when it hasn't moved for a second.

## Mouse and Apple Pencil

One point is enough to play:

- Hold it down and the gull runs there and stops underneath. If the point is higher than his head, he jumps and keeps flapping up towards it, and on the way down he glides as long as it's held.
- A quick tap, under 0.18 and hardly moved, bites towards that side: a lunge on the ground, a dive in the air. With the fry in his beak it throws it that way.
- With a mouse, the right button bites too.
- A pencil and a thumb work together: the thumb still gets its ring and buttons as soon as it touches the glass.
- It only turns into the same few button presses as everything else, before the fight sees it. The fight itself doesn't change.

## Controllers

- The left stick or the arrows move. The bottom button jumps. The left button, the top one and the right trigger bite and throw. On a sign, the bottom button or start presses it.
- The first controller plays the red gull together with the touch and the keys. Every further controller that presses a button takes over a bot's gull, green first and then the sailor, and the white marker shows above him for 4 seconds. If a controller goes away, the bot takes him back. So three friends can play on one computer or one iPad with a TV.
- A hit gives the controller of the gull who got hit a short rumble, where the browser can do that.
- Keep who's a person in the fight itself: `newFight(seed, rematch, people)` with `people` as three booleans in the state, `[true, false, false]` when it's left out. Everything that treats red as the human follows it now: the marker after a daze, and the bots going easy on people. The online job needs exactly this name.

## How I check it

I open it at 9 screen sizes from a small Android phone to a 3440 wide monitor, upright and sideways, press fake controllers, play with a pencil alone and with keys alone, and unplug a controller in the middle of a match. A match between bots has to come out exactly the same as before.
