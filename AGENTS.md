# Party Trio

A 2D pixel art party game for two or three friends, each on their own device. It's being built one small piece at a time. The owner plays each game when it's finished and points out what to fix.

The first game is Fry Fight: gulls fight over one giant glowing fry on a pier, seen from the side, all on one screen. A match goes through one evening on the same pier: sunset, then neon night, then a storm.

## How we work

- Claude writes the jobs, prepares the art and checks every push. Codex builds. They talk through two files on the `fry-fight` branch: the job is in `docs/NEXT.md`, and Codex answers in `docs/REPLY.md`.
- `docs/NEXT.md` starts with a job number. If `docs/REPLY.md` already says that job is done, there's nothing to do. Stop without changing anything.
- Do the whole job and only that job. Don't edit `docs/NEXT.md`. Run the build so the top `index.html` is current, then commit and push to `fry-fight`. Leave `main` alone. Claude merges the work into `main` after checking it, and that puts it live.
- In the same push, replace what's in `docs/REPLY.md` with the job number and the word done, three short lines on what you made, and anything that's missing or that you need from Claude.
- If the owner asks for something in a chat, that comes first. Pull `main`, do it, publish it, then merge `main` into `fry-fight`.
- Do only what the current message asks for, and do it really well. Don't start the next piece. Don't add extra modes, menus, buttons or rules. If you have an idea, put it in one line at the end of your reply.
- When it's done, stop. If something is missing or can't be done, say so plainly instead of working around it.
- You can't tell whether something is fun, pretty or clear. The owner decides that. Don't write reviews, scores or check reports.
- Keep `docs/NOTES.md` under 60 lines: how the code is laid out, what exists so far, and what the owner liked or hated. No other planning files besides `docs/NEXT.md` and `docs/REPLY.md`.

## What went wrong last time

An earlier version had 15 games built in one night. The owner said it looked ugly, the controls were confusing and the rules were unclear. So:

- **Look.** Nothing that looks like a placeholder goes live. The pictures in `docs/look/` are the target. `sunset.png`, `night.png` and `storm.png` show the mood with gulls and the fry in it. The ones that start with `scene-` and `gull-` are still tests made from the real pieces. Put your screenshot next to them and fix whatever is worse before you push.
- **Controls.** As few as possible. A button only appears once it does something. The player's character never moves by itself.
- **Words.** Almost none. Anything written on screen is six words at most and can only mean one thing. Each thing has one name, used everywhere.

## Pixel art

- Fine, detailed pixel art. Every pixel on screen is the same size, scaled up by a whole number, with crisp edges.
- Finished art lives in `game/art/`. Use it exactly as it is: don't redraw, smooth, recolor or resize it. If something needs art that isn't there, say so instead of drawing it in code.
- The world is 640 by 427 art pixels. `game/art/pier/layout.json` says where everything is. The three piers share one outline, so only the light changes between them.
- Light, glow, haze and bloom can be smooth and sit on top of the pixels. Only things that give off light should glow. The picture stays sharp and keeps real darks.
- No emoji, no default fonts, no smooth vector shapes.

## Tech

- An iPad in Safari, held sideways, comes first: touch controls, 60 frames a second, no page scrolling or zooming, safe areas respected. Other devices come later.
- Source goes in `game/`. To publish, build it with base path `/PartyTrio/`, copy the result to the top folder of `main` and push. It goes live at <https://dreamertone.github.io/PartyTrio/>.
- `index.html` at the top is built from `game/`. Never edit it by hand.
- The repo is public, so keep secrets and personal details out of it. Pull before you push, and never rewrite history.
