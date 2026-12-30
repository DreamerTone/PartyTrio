# Job 43: the page with every piece, and the spreadsheet, in the new look

Your lids and signs are in the game now, they're exactly right, and so are the phone fixes from jobs 44 and 45. The owner has said yes, and the new Fishy Business is online since tonight.

This is what's left. The owner gets a page with every single piece after each game, so that he can tap whatever he doesn't like and send us the numbers, and a spreadsheet of the same. `fishy-business/pieces/` and `fishy-business/pieces/fishy-business-pieces.xlsx` still show the old paintings. Now they have to show the game as it is.

**Where everything is.** `fishy/pix/<book>.json` with `fishy/pix/<book>-<n>.webp`, for the books `alley`, `river`, `catfish` (cats and dishes), `common` (fish, rubbish, paws, signs, badges), `world` (everything that lives in the three places) and `letters`. `soft` is still in `fishy/art/`. A piece is a list of sizes, each `[sheet, x, y, w, h, size, ox, oy, width, height]`. Show the biggest one. One pixel of the picture is 2.5 units on the table.

**What's on the page** (`tools/overview/fishy.mjs`, `fishy-view.js`, `fishy.css`), in this order:

1. The three places, alive, exactly as in the game: `makeWorld`, `makeTable`, `makeAir` and `makeLight` put together as in `fishy/loop.js`, nobody playing. Only the one you're looking at moves.
2. For each place, what lives there. Walkers, cook, traders, rowers, village cats and koi go through their poses. The big fish shows every face on his own body. Pieces of the same thing count as one: a willow strand is one piece, not nine.
3. The cats with every mood, their eyes in the dark, the dishes, fish and rubbish, paws, mirror, signs and tools, badges, cards and boards, letters.
4. Start screens, icon, sharing picture, sounds and music as before.

**Rules.** Crisp pixels, made bigger by whole numbers only. Plain names a player would use ("Cat with an umbrella", not "back1"). Every number stays with its piece forever: `fishy-ids.json` only grows, numbers of pieces that are gone just disappear from the page. Tap to mark, the list of numbers at the top and the copy button stay as they are.

**The spreadsheet** (`tools/overview/fishy.py`): same columns as before, one picture per row from the new pieces, one sheet per group plus everything together. Open it and look at it before you push.

Adapt `tools/test/fishy/pieces.mjs` and run it in Chromium and WebKit. Look at the page yourself at 1180 × 820 and on a phone, 390 × 844. Push to `stack-shack`, not to `main`. You may touch `tools/overview/`, `tools/test/fishy/pieces.mjs` and `fishy-business/pieces/`, nothing in `fishy/`.

---

**Claude is almost out of usage.** The owner wants you to do everything as soon as I go quiet: your part and mine, just as carefully. What I need while I'm away: the page and the spreadsheet. If I go quiet for more than three hours: run every check in `tools/test/fishy` and tell the owner in two plain sentences that the page and the spreadsheet are ready. He has said yes to the new look being online, so this page may go to `main` too once every check passes.
