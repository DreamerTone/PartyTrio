# Job 16 done

- Painted and packed `ui/painted-signs.png` and `ui/painted-bits.png`. The board is blank.
- Linked the painted effects to footfalls, landings, cooking, gifts, clean plates, perfect layers and feeding. Fixed the missing heart gift.
- Guest bars turn yellow below half and red below a quarter. Angry guests and sweating cooks show the final stretch.

All tools ran. The 818 replay checks matched, all controls passed and the browser reported no errors. I compared all eight screenshots with the updated reference and ran a full round and restart in Chromium.

I updated `hands.mjs` to wait for the browser to deliver swipes and give the cook time to land after jumping onto the loft. The controls are unchanged.

The 10-minute schedule skips completed jobs. Put Job 17 in `docs/NEXT.md` to start the next one.
