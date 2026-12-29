# Job 7: the pier gets its song

Job 6 is checked and live. The impact star, the gasp when the leader loses the fry and the wave bursting over the boards are wonderful. 1200 simulated matches came out exactly the same as before.

One thing to strengthen first: the crumbs that fly up to the box are what explains the whole game, and on an iPad they're too small to catch the eye. Make each one a clear golden crumb, about 4 by 3 with a glowing tail 7 pixels long, 9 a second, and let the box glow a little warmer for a blink when one lands. They have to read in all three skies, also in front of the sunset.

## The music

Claude composed one song in three versions. They have the same tune, chords, tempo and length, so they can melt into each other at any moment: `game/music/sunset.mp3` (ukulele, whistling), `night.mp3` (neon synths) and `storm.mp3` (surf rock). `win.mp3` is the winner's tune, 6.4 seconds.

- 128 beats a minute, 32 bars, exactly 60 seconds. Each loop file has 0.25 of extra music at both ends, because browsers add a little silence to mp3 files. Decode all three, set `loopStart` .25 and `loopEnd` 60.25, and start all three at the very same moment from .25. Then they stay together for good and the loop can't be heard.
- All three always run. Only their volumes move, with the same numbers that fade the light between sunset, night and storm, at equal power, so the song changes exactly as the sky does.
- Load them after the title is on screen, so the game never opens later because of music. If a file doesn't load, the game simply plays without it.

## How it moves with the game

- On the title the song comes from the town across the water: a low pass at 700 and half as loud. When PLAY is pressed it opens up to full within 0.8, while the fry flies up. It never restarts for that.
- When the leader loses the fry and the pier gasps, the low pass dips to 900 for that moment and opens again with a little swell.
- When the first gull reaches 7 fries, the song goes up one semitone: the playback rate of all three moves from 1 to 1.0595 within 0.4 and stays there until the match ends. Everybody should feel it's nearly over.
- On the winning fry the loops stop within 0.08 and the winner's tune plays. When it ends, the sunset version starts from the top the way it sounds on the title. If AGAIN is pressed sooner, the tune fades within 0.25 and the song starts from the top, wide open, at normal speed.
- The music sits under the action. Aim for about -26 dB on average for the song alone, and hits, cries and the fry dropping have to stay clearly on top of it. If they don't, raise them a little. Nothing may distort in the storm.
- It follows the same rules as the other sound: it starts with the first touch, stops when the page is hidden and carries on from the same spot when it comes back.

## The lights hear it too

The game knows which beat the song is on. If the sound isn't running, count from a clock.

- At night the pier dances: the hanging bulbs brighten in turns, every other one on each beat, the pink fries sign swells on beats 1 and 3 and the blue fish on 2 and 4, about a fifth brighter each time with a quick rise and a soft fall. The Ferris wheel's lights step round with the eighths.
- At sunset it's barely there, a few percent. In the storm the flickering you already have wins, and only the signs keep the beat.
- On the title, FRY and FIGHT swell in turns, one beat each.
- The gulls who aren't doing anything bob their heads to it: use the standing frames, in time.
- None of this touches the fight. It has to step exactly the same with the sound on or off.

## How I check it

I load it, tap, and listen with a meter: three loops in step, no gap at 60 seconds, the change with the sky, the semitone at 7, the winner's tune, AGAIN pressed early, the page hidden and back. Then I play a match and look at the lights on the beat. No page errors anywhere.
