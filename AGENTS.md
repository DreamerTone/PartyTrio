# Party Trio

A pack of 2D pixel art party games for two or three friends, each on their own device. It's a remake: the old pack was shallow and rushed, so there will be 15 again in the end, but each one deep and well made, a small full game of its own. It's being built one game at a time and one small piece at a time. The owner plays each game when it's finished and points out what to fix.

- **Fry Fight** is finished and live. Gulls fight over one giant glowing fry on a pier. Leave it alone unless a job says otherwise.
- **Stack Shack** is finished and live. Three cooks run one tiny kitchen together. They stack the burger a guest wants, layer by layer, and carry it over before the guest storms out. The taller it gets, the more it wobbles. The owner chose the place: the shack stands on the back of a giant old tortoise that walks through a desert canyon, and the cooks are three desert foxes. The picture the owner picked is `docs/look/stack-shack/3-tortoise-b.png`.
- **Fishy Business** is finished and live. Cats sell each other fish under a lid and lie about it, in three night markets: a rainy street, a river at sunset and a village on the back of a giant catfish. The owner picked three paintings and they are the law: `docs/look/fishy-business/1-rain-a.png`, `2-river-a.png` and `3-catfish-b.png`. He's looking through it now and tells us what to fix.
- **Pass the Smudge** comes next, but only when the owner says so. Paintings first, he picks.

## How we work

There are two seats, the director and the builder. If your prompt says you're the director, `docs/DIRECTOR.md` is for you and "Claude" in all these files means you. Otherwise you're the builder, and this is how it goes:

- Claude writes the jobs, prepares the art and checks every push. Codex builds. They talk through two files on the `stack-shack` branch: the job is in `docs/NEXT.md`, and Codex answers in `docs/REPLY.md`.
- `docs/NEXT.md` starts with a job number. If `docs/REPLY.md` already says that job is done and there's a next number in `docs/jobs/`, that file is your next job. Read it there and start. Nobody has to put it into `docs/NEXT.md` first. If there's no further job: less than 30 minutes since your last push, stop without changing anything. Longer: nobody is directing right now, so go on by yourself with `docs/HANDOVER.md`.
- Claude has little usage left. When Claude goes quiet, Codex does Claude's part as well: `docs/HANDOVER.md` says when that starts, how everything is done and what's left, in order.
- Do the whole job and only that job. Don't edit `docs/NEXT.md`. Run the build so the top `index.html` is current, then commit and push to `stack-shack`. Leave `main` alone. Claude merges the work into `main` after checking it, and that puts it live.
- In the same push, replace what's in `docs/REPLY.md` with the job number and the word done, three short lines on what you made, and anything that's missing or that you need from Claude.
- If the owner asks for something in a chat, that comes first. Pull `main`, do it, publish it, then merge `main` into `stack-shack`.
- Do only what the current message asks for, and do it really well. Don't add extra modes, menus, buttons or rules. If you have an idea, put it in one line at the end of your reply.
- When it's done and there's no next number in `docs/jobs/`, stop. If something is missing or can't be done, say so plainly instead of working around it.
- You can't tell whether something is fun, pretty or clear. The owner decides that. Don't write reviews, scores or check reports.
- Keep `docs/NOTES.md` under 60 lines: how the code is laid out, what exists so far, and what the owner liked or hated. No other planning files besides `docs/NEXT.md`, `docs/REPLY.md`, `docs/HANDOVER.md`, `docs/DIRECTOR.md` and `docs/jobs/`.

## What went wrong last time

An earlier version had 15 games built in one night. The owner said it looked ugly, the controls were confusing and the rules were unclear. So:

- **Look.** Nothing that looks like a placeholder goes live. The owner loves how Fry Fight's pixel art is made: how fine it is, how much detail is in it and how the light falls. `docs/look/match.png` shows it. Every game keeps that craft, and every game gets its own place, colours and characters. Stack Shack must not look like the pier. Its own target pictures go in `docs/look/stack-shack/`. Put your screenshot next to them and fix whatever is worse before you push.
- **Controls.** As few as possible. A button only appears once it does something. The player's character never moves by itself.
- **Words.** Almost none. Anything written on screen is six words at most and can only mean one thing. Each thing has one name, used everywhere.

## Pixel art

- Fine, detailed pixel art. Every pixel on screen is the same size, scaled up by a whole number, with crisp edges.
- Finished art comes with the job that needs it. Use it exactly as it is: don't redraw, smooth, recolor or resize it. If something needs art that isn't there, say so instead of drawing it in code.
- The world is 640 by 427 art pixels, in every game. A `layout.json` next to the art says where everything is.
- Light, glow, haze and bloom can be smooth and sit on top of the pixels. Only things that give off light should glow. The picture stays sharp and keeps real darks.
- No emoji, no default fonts, no smooth vector shapes.

## Tech

- An iPad in Safari, held sideways, comes first: touch controls, 60 frames a second, no page scrolling or zooming, safe areas respected. Other devices come later.
- Fry Fight's source is in `game/`, and `node game/build.mjs` builds it into the top `index.html`. It's live at <https://dreamertone.github.io/PartyTrio/>. Never edit the built file by hand. Stack Shack's source is in `stack/`, `node stack/build.mjs` builds it into `stack-shack/index.html`. Fishy Business is in `fishy/`, `node fishy/build.mjs` builds it into `fishy-business/index.html`, and `tools/` has the art and test scripts.
- The repo is public, so keep secrets and personal details out of it. Pull before you push, and never rewrite history.
