# Job 1: the gull

Put one gull on the pier and make him feel great to run, jump and flap. That's the whole job. No fry, no other gulls, no score, no menu, no words, no sound.

## His art

It's finished. Use it exactly as it is.

- `game/art/gull/red.png` has every frame, 8 in a row, each 80 by 88. `gull.json` says which is which. `anchor` is the spot on the floor under him in every frame. He faces right, so flip him to face left.
- `game/art/gull/red-light.png` lines up with it and is only for lighting. Red and green say which way a pixel faces: 0 is left or up, 128 is toward you, 255 is right or down. Blue is 255 on the outermost edge of his outline.
- `game/art/ui/` has the two thumb controls.
- `docs/look/gull-sunset.png`, `gull-night.png`, `gull-storm.png` and `gull-crate.png` show how he should look on the pier. Match them or beat them.

## Controls

- The left half of the screen runs. Wherever the thumb lands is the middle, and sliding left or right runs that way at full speed. If the thumb goes far, the middle follows it, so turning around only ever takes a small slide.
- The right half jumps. The whole half works, not only the picture. Tap again in the air to flap. Keep holding while he falls and he glides.
- Both thumbs work at once. A thumb keeps its job even if it slides over the middle.
- `move-ring` with `move-foot` in it rests near the bottom left, and jumps to the thumb while it's down. `jump` rests near the bottom right. Swap in the `-down` pictures while they're held. Place them by what the screen really shows, inside the safe area. They're drawn at the same pixel size as everything else.
- Arrow keys or A and D run and space jumps, so it can be tried on a computer too.
- Only the player moves him. No thumb, no movement.
- Tapping doesn't change the time of day anymore. The evening plays by itself.

## How he moves

Numbers are art pixels and seconds. They're a good start. Adjust them if something feels off, but keep him quick.

- He stands on y 284. The five `platforms` in `layout.json` hold him too: he lands on them from above, jumps up through them from below, and walks off the ends. He can't go past x 34 or 606, or off the top of the screen.
- Runs 175 a second. Full speed in 0.12, stopped in 0.1. Turning around at speed shows `skid` for a moment and kicks up dust, but he's already heading the other way.
- A held jump goes 80 high and takes 0.34 to get there. A quick tap goes about half as high. He falls a bit faster than he rises, up to 420 a second.
- Three flaps per jump, about 44, 34 and 24 high. Landing gives them back.
- Gliding drops 70 a second with a slow sway, and he can still steer.
- Forgiving: he can still jump 0.09 after running off an edge, and a tap up to 0.12 before landing counts the moment he lands.
- He reacts on the very next frame after a touch. Run the physics in fixed steps and draw in between them, so he's smooth and the same on every screen.

## Which frame when

- Standing: loop `stand` at about 4 a second, with a `blink` of 0.12 every few seconds.
- Running: one `run` frame for every 11 pixels he travels, so his feet never slide.
- Jumping: `rise` while he shoots up, `flapLevel` around the top, `fall` on the way down.
- Flapping: `flapDown` right away with the push, then `flapLevel`, then `flapUp`, all within 0.2.
- Gliding: loop `glide` slowly.
- Landing: `crouch` for 0.07. It never holds him back from running or jumping.

## Light

- He's lit only by what's really there: the sky of that moment, the sun, lightning, and every light in `layout.lights` when he's near it. Pink from the fries sign, cyan from the fish sign, gold from the window and the bulbs. When a sign blinks, its light on him blinks too.
- Use `red-light.png` so light lands on the side that faces it, in four or five clean steps instead of a smooth fade. The outer edge pixels that face a light take that light's color.
- His white feathers stay bright. He's always the easiest thing on screen to find.
- A soft dark spot sits on whatever is under him and shrinks as he goes up. On the wet floor he also gets a reflection, broken up by the planks.
- He's in front of the pier and the boxes, and behind the front waves, their spray and the near rain.

## Little touches

- Puffs at his feet when he starts, skids and lands, bigger after a long fall. Dust at sunset, water drops on the wet floor. Thin pale speed lines behind him at full speed. Two or three small feathers drift down when he flaps.
- All of it is made of whole art pixels and lit like he is.

## Tech

- The scene shader already uses all 16 textures an iPad allows. Move the twelve painted layers into one texture array first.
- Draw him and the effects into their own layer at art size, then blend that layer into the scene. Three gulls and a moving glowing fry will use the same layer later.
- Keep 60 frames a second on an iPad.

## Before you push

Play him with two real touches at once for a few minutes in all three skies: run, turn, tap jumps, held jumps, flaps, glides, every platform, both edges. Put your screenshots next to the target pictures. Fix whatever feels slow, slippery or stuck. Then update `docs/NOTES.md` and `docs/REPLY.md`, run the build, push to `fry-fight`, and stop.
