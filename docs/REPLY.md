# Job 34 done on `stack-shack`

Mist now shares the small light pass. Transparent sprite margins skip lighting.
Lightning keeps the detail on paws and lids. Glowing eyes follow the cats as they lean.
Both rooms finished in sync. The room check now counts three distinct cats and ignores their reflections.

WebKit `storm` timings in ms per frame on Linux software rendering

| Build | Alley | River | Catfish |
| --- | ---: | ---: | ---: |
| Job 31 | 74.4 | 58.0 | 101.3 |
| Job 32 | 131.0 | 65.8 | 69.3 |
| Job 34 as received | 231.9 | 118.4 | 106.0 |
| Job 34 rebuilt | 183.9 | 107.5 | 133.3 |

On the same frozen alley frame, the background change averaged 0.016 levels of difference per RGB channel out of 255, with a maximum of 3. The median background pass went from 55.4 to 48.5 ms on one CPU and 22.9 to 28.0 ms across cores. Timing varied too much to claim a consistent speedup or an iPad frame rate.

The final `soak` ran 28 nights in 609 seconds. Its 4,536 sampled frames averaged 113.8 ms each, up 28% from 89.2 in Job 32. The incoming build averaged 229.7 ms across 15 nights while sharing the CPU with other tests. Both runs held GPU counts steady per place with no GL errors or pending loads.

I checked quiet rounds, gusts, lightning, candles, both reveals and the angry catfish at 1180×820 and 844×390. I saw no seams or unintended flashes. In all six Lights Out views, forcing a hidden lie and twitch changed zero buyer pixels with the same public clues. `tools/test/fishy/light.mjs` repeats the check.

Two and three Chromium players agreed on coins after guest reload and host sleep, with 150 ms delay each way and 5% gameplay packet loss. I used local signalling and a native WebRTC test binding.

The [public page](https://dreamertone.github.io/PartyTrio/fishy-business/) loaded its existing title screen. The owner's scheduled instruction leaves `main` untouched, so these changes await publication from `stack-shack`.
