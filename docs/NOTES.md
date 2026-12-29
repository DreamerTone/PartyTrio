# Party Trio

- The live page is a silent pier scene. Sunset and neon night hold for 20 seconds each. The storm builds over eight seconds, holds for 30, then clears to sunset. Tap anywhere to advance.
- The owner wants detailed pixel art, no clutter and no explanatory UI. The old collection had confusing controls and too many games at once.
- The three scene stills in `docs/look/` are the visual references. The owner wants the storm to be the big finish and the water to keep its color around the posts.
- `game/evening.js` loads the artwork, fits the screen using physical pixels, and runs the clock and touch input.
- `game/weather.js` moves the wave rows, times impacts at the posts and simulates rain, spray, ripples and lightning. Four coverage masks share one texture.
- `game/scene.frag` composites the layers at art resolution. It animates the water, reflections, foam and lighting, with a separate output for the glow maps.
- The sunset floor is dry. At night and in the storm, each entry in `layout.lights` casts a broken streak. Update its `x`, `y` or optional `power` before rendering to move or dim it.
- `game/render.js` sets up WebGL 2, passes measurements from `game/art/pier/layout.json` and blooms the lights from half to sixteenth size. The wave strips share one texture to keep the scene within 16 samplers.
- `game/page.html` and `game/manifest.webmanifest` set up Safari and the Home Screen.
- Run `node game/build.mjs` to regenerate the root `index.html` for GitHub Pages. Serve the repository under `/PartyTrio/`. The page uses the original PNGs directly.
