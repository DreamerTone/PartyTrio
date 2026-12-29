# Party Trio

- The live page is a silent pier scene. Sunset and neon night each hold for 20 seconds and dissolve for six. Tap anywhere to switch early.
- The owner wants detailed pixel art, no clutter and no explanatory UI. The old collection had confusing controls and too many games at once.
- The two scene stills in `docs/look/` are the visual references. The owner hasn't reviewed the moving scene yet.
- `game/evening.js` loads the artwork, fits the screen using physical pixels, and runs the clock and touch input.
- `game/scene.frag` composites the layers at art resolution. It animates the water, reflections, foam and lighting, with a separate output for the glow maps.
- `game/render.js` sets up WebGL 2, passes measurements from `game/art/pier/layout.json` and blooms the lights from half to sixteenth size.
- `game/page.html` and `game/manifest.webmanifest` set up Safari and the Home Screen.
- Run `node game/build.mjs` to regenerate the root `index.html` for GitHub Pages. Serve the repository under `/PartyTrio/`. The page uses the original PNGs directly.
