# Party Trio

- Fry Fight has one playable red-cap gull on the pier. The evening advances automatically. Sunset and neon night hold for 20 seconds each. The storm builds over eight seconds, holds for 30, then clears to sunset.
- The owner wants detailed pixel art, no clutter and no explanatory UI. The old collection had confusing controls and too many games at once.
- The scene and gull stills in `docs/look/` are the visual references. The owner wants the storm to be the big finish and the water to keep its color around the posts.
- `docs/look/gull/painted-action.png` and `painted-parts.png` are artwork for Claude to prepare. The playable gull still uses the original red-cap sheet.
- `game/sound.js` synthesizes stereo sound with Web Audio on the first gesture. It suspends when hidden. Footfalls follow the run frames, and wave hits and thunder come from the weather events.
- `game/evening.js` loads the artwork, fits the screen in physical pixels and runs the clock. On cropped screens the view shifts near the edges to keep the gull visible.
- `game/controls.js` tracks each thumb by pointer ID. Slide on the left to run. Tap on the right to jump or flap and hold to glide. A/D or the arrow keys and Space also work.
- `game/gull.js` steps movement at 240 Hz and interpolates between steps. It handles one-way landings on the five platforms, animation from `game/art/gull/gull.json` and the pixel effects.
- `game/weather.js` moves the wave rows, times impacts at the posts and simulates rain, spray, ripples and lightning. Four coverage masks share one texture.
- `game/render.js` sets up WebGL 2 and blooms the lights from half to sixteenth size. The twelve paintings share one texture array. The scene uses six samplers.
- `game/actor.frag` lights the art-size actor layer using the sprite's direction map. It shares light positions, sign voltage and bulb flicker with the pier through `game/lighting.glsl` and the renderer.
- `game/scene.frag` draws the shadow and wet reflection, then blends the actor layer behind the front waves, spray and near rain. Only light sources feed the bloom pass.
- The sunset floor is dry. At night and in the storm, each entry in `layout.lights` casts a broken streak. Update its `x`, `y` or optional `power` before rendering to move or dim it.
- `game/page.html` and `game/manifest.webmanifest` set up Safari and the Home Screen.
- Run `node game/build.mjs` to regenerate the root `index.html`. Serve the repository under `/PartyTrio/`. Claude reviews `fry-fight` before merging to `main` for GitHub Pages.
