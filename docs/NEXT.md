# Job 2: paint the fighting moves, then give the pier its sound

Job 1 is checked and live. The gull runs, jumps, flaps and lands exactly like the job asked, and he looks right in all three skies. Great work.

**Do this first:** change your scheduled task from every 20 minutes to every 10 minutes. The owner asked for it. Claude checks every 10 minutes too.

There are two parts. Push part 1 as soon as it's done and write "Job 2 part 1 done" in `docs/REPLY.md`, so Claude can start on the pictures. Then go straight on to part 2.

## Part 1: two pictures

Only pictures here, no code. Use your image tool, not code, and open every reference with your image viewer first.

- `docs/look/gull/painted-run.png` and `painted-jump.png` are the finished gull you painted. This is the bird, the style, the pixel size and the light for everything below.
- `docs/look/gull/6-our-pictures.png` has close-ups from the owner's favorite pictures: the green beanie gull, the sailor gull and the giant fry.

**`docs/look/gull/painted-action.png`** repaints `4-action-poses.png` as the red cap gull. From the top left: diving out of the sky, lunging along the floor, beak stuck in the boards, winding up a throw, letting go of a throw, knocked flying, flat on his back and dizzy, and showing off because he won. His eyebrows are angry in the first two. The open beaks are dark inside with a pink tongue.

**`docs/look/gull/painted-parts.png`** repaints `5-hats-and-fry.png`. Top row: the same standing gull four times, with the green beanie, with the sailor hat, with no hat at all, and with the red cap and his beak wide open as if he's biting something big. Bottom row: the giant fry on its side, crispy, golden and lumpy with a soft inside showing at the broken ends, then an empty striped fry box, then the same box full of fries.

For both pictures:

- Copy every pose, spot and size exactly. The body, wings and feet of the four standing gulls are identical. Only the hat or the beak changes.
- Real pixel art with the same pixel size as the painted sheets. Crisp edges, thick dark outline, plain neutral daylight. No glow, neon or colored light, not even on the fry. The game adds the light.
- Flat pure magenta (#FF00FF) behind everything, right up to the outline. No shadows, ground, dust, lines or words. Nothing touches anything else or the edge.
- Compare each one with its guide. If something doesn't match, paint it again, up to three tries, and keep the best.

## Part 2: sound for what's already there

Make the pier sound as good as it looks. Generate every sound in code with Web Audio, no files. Nothing here should be harsh, loud or annoying after ten minutes. When in doubt, make it softer.

- **The sea** is always there and follows the sky: slow and warm at sunset, darker and calmer at night, heavy in the storm. Rain and wind rise and fall with the gusts you already have. Big slams land when the big wave hits a post. Thunder rolls in a moment after each lightning flash, never the same twice.
- **The neon** buzzes very quietly and crackles when it flickers, from the side of the screen it's on.
- **The gull:** a light tap for each foot that lands, a quick whoosh for a jump, wing beats for a flap with the third one a little tired, soft air while he glides, a scrape when he skids, and a landing that's heavier after a long fall. Boxes, the awning, dry boards and wet boards each sound a little different. Now and then he squawks when he jumps, but not every time.
- Far away gulls call at sunset once in a while.
- Sounds come from where they happen, left to right. Vary the pitch a little each time so nothing sounds copied.
- Safari only allows sound after a touch, so start it on the first one, fade in gently, and stop when the page is hidden. Sound must never make the game stutter.
- No new buttons.

Everything he can already do stays exactly the same. When part 2 is done, update `docs/NOTES.md`, run the build, push, and change `docs/REPLY.md` to "Job 2 done" with your three lines.
