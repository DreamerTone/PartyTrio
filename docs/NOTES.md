# Party Trio

- Fry Fight has one playable red-cap gull and one giant glowing fry. Red starts left of the drop and picks it up on contact. There are no opponents or scores yet.
- The evening advances automatically. Sunset and neon night hold for 20 seconds each. The storm builds over eight seconds, holds for 30, then clears to sunset.
- The owner wants detailed pixel art, no clutter and no explanatory UI. The old collection had confusing controls and too many games at once.
- The scene, gull and fry stills in `docs/look/` are the visual references. The owner likes the glow in `night.png` and wants the storm to be the big finish and the water to keep its color around the posts.
- `game/evening.js` loads the artwork, fits the screen in physical pixels and runs the clock. On cropped screens the view leaves extra room near the fry.
- `game/controls.js` tracks each thumb by pointer ID. Slide on the left to run. Tap on the right to jump or flap and hold to glide. The throw button appears while carrying. Keyboard controls are A/D or arrows, Space and J or X.
- `game/fry.js` steps the gulls and fry together at 240 Hz and interpolates for display. It handles the drop, rotating collisions, bounces, crumbs and pickup. Only the thrower has a 0.3 second wait to catch it again.
- `game/gull.js` handles movement, one-way landings, animation and throwing. Carrying means speed 150, a 66-pixel jump, two flaps of 36 and 26 pixels and no glide. The boundary leaves room for the fry.
- `game/art/gull/gull.json` maps poses on the new sheets to the fry's center and turn. Mirror the x offset and use (24 − turn) modulo 48 for left. Only the red sheets load.
- `game/sound.js` starts stereo Web Audio on the first gesture and suspends when hidden. It follows the weather, footfalls, landings, pickup and the pan and spin of the thrown fry.
- `game/weather.js` moves the wave rows, times impacts at the posts and simulates rain, spray, ripples and lightning. Four coverage masks share one texture.
- `game/render.js` sets up WebGL 2 and blooms the lights from half to sixteenth size. The twelve paintings share one texture array. The scene uses seven samplers.
- `game/actor.frag` draws the fry behind up to three gulls. Separate color and glow outputs keep the beak in front of the light. The pier and gulls share the lights in `game/lighting.glsl`, including the moving gold light with a radius of 130.
- `game/scene.frag` draws the shadow and wet reflection, then blends the actor layer behind the front waves, spray and near rain. Only light sources feed the bloom pass.
- The sunset floor is dry. At night and in the storm, each entry in `layout.lights` casts a broken streak. Update its `x`, `y` or optional `power` before rendering to move or dim it.
- `game/page.html` and `game/manifest.webmanifest` set up Safari and the Home Screen.
- Run `node game/build.mjs` to regenerate the root `index.html`. Serve the repository under `/PartyTrio/`. Claude reviews `fry-fight` before merging to `main` for GitHub Pages.
