# Job 5: a real match

Job 4 is checked and live, and it's a riot. The painted signs are beautiful too. Now give the fight a beginning, a winner and another round. There is one rule, and it's the only sentence in the whole game: **Hold the fry. Fill your box.**

## New art

- `game/art/ui/boxes.png` is a sheet of score boxes that fill up fry by fry. Each picture is 48 by 64, 19 in a row. The red box is the first three rows, the green one the next three, the blue one for the sailor the last three. In each color, picture 0 is empty and picture 56 is full.
- `game/art/ui/sign-title.png`, `sign-play.png` and `sign-again.png` are the neon signs, each with a `-glow` version that says which pixels give off light. They bloom like the fries sign.
- `game/art/ui/rule.png` is the sentence. `game/art/ui/win.png` is a tiny golden fry, one for every match a gull has won.
- `docs/look/title.png` and `docs/look/match.png` show how it fits together.

## Opening

- The page opens at sunset. The three gulls stand around the fry in the middle of the pier. They look at it, look at each other, shuffle a little closer, hop back. Nobody touches it.
- The title sign hangs from the top on its ropes and sways a tiny bit. Its letters buzz on one after another, the way old neon does. `rule.png` sits right under it, and the PLAY sign under that.
- The thumb controls aren't there yet. Tapping PLAY makes the sign flash, the title swings up out of view, and the fry gets kicked high into the sky. The three boxes drop in at the top, the thumb controls slide in, and everybody can move right away while the fry falls back down with a whistle. When it lands, the match is on.

- Signs and boxes sit where the screen really shows them, inside the safe area, and stay put when the view slides to follow a gull. On an iPad in Safari the picture is a bit shorter, so check that title, sentence and PLAY all fit above the gulls there.

## Filling the box

- While a gull holds the fry, his box fills. It takes 24 seconds of holding to fill it completely, so it moves up one picture about every 0.43 seconds. It never goes down.
- The three boxes stand side by side at the top middle, always in the same order: red, green, blue. The box of whoever has the fry bounces gently. Every time a fry is all the way up, it pops: a small hop, a few crumbs and a bright little sound that gets higher with each fry.
- Gulls fly in front of the boxes, never behind them.

## The evening follows the match

It doesn't run on a clock anymore. It's sunset until somebody has 3 fries. Then night falls. The storm rolls in when somebody has 6. It never goes backwards during a match. When the storm comes, everybody knows it's almost over.

## Winning

- When a box is full, that gull wins. Everything drops to quarter speed for a moment, the fry bursts into a shower of golden crumbs, and small fries rain down on the winner. He shows off with his `win` frames. The other two flop down `dizzy`, then sit up and stare at him.
- His box slides down to the middle of the screen, still overflowing. The storm clears and the sun comes back while he celebrates.
- After 1.5 seconds the AGAIN sign drops in. One tap and the next match starts within a second: the boxes empty with a puff, and the fry is already falling.
- A `win.png` appears under his box for every match he's won since the page was opened.

## Calm the fight down

Now that holding the fry is worth something, the bots have to want to keep it. Claude ran 80 minutes of fights without a screen. The fry is loose almost half the time, half of all holds last under 0.7 seconds, the bots throw it away 16 times a minute, and there are 28 hits a minute. It's funny, but nobody ever really has it.

Aim for this instead:

- Somebody has the fry about 70 percent of the time. A normal hold lasts 2 to 3 seconds, and now and then somebody gets away with it for 8 or more.
- The bots throw it only when they're about to lose it anyway, 2 or 3 times a minute between them.
- About 15 hits a minute in total. The player gets hit 4 or 5 times a minute at most, and never twice within 3 seconds.
- Someone who has never played wins about one match in four. A decent player wins about half.
- When a bot is ahead, the other one goes after him just as hard as after the player.

The fight is one plain state, so run a few hundred matches without a screen to tune it. Try it with a player who reacts in half a second and misses a lot, and with one who reacts in a quarter of a second.

## Small things that matter

- If the page is hidden, the match waits exactly where it was.
- Tapping a sign works with one finger the first time, on the whole sign. It moves down 2 pixels while it's pressed. Enter or space work on a keyboard.
- No other words, numbers or timers anywhere.

Play five whole matches with real touches before you push. A match should take one to two and a half minutes, the lead should change hands, and it should always be clear who's winning just by looking. Then update `docs/NOTES.md` and `docs/REPLY.md`, run the build, push to `fry-fight`, and stop.
