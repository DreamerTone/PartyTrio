// Run with node game/build.mjs. Pages serves the original art directly.
import { readFileSync, writeFileSync } from 'node:fs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const fragment = path => JSON.stringify(read(path).replace('#include "lighting.glsl"', read('lighting.glsl')))
const source = [
  'const layout = ' + read('art/pier/layout.json'),
  'const gullArt = ' + read('art/gull/gull.json'),
  'const gullSounds = ' + read('sounds/effects.json'),
  'const uiShader = ' + fragment('ui.frag'),
  'const actorShader = ' + fragment('actor.frag'),
  'const sceneShader = ' + fragment('scene.frag'),
  read('render.js'),
  read('weather.js'),
  read('gull.js'),
  read('fry.js'),
  read('bots.js'),
  read('fight.js'),
  read('sync.js'),
  read('room.js'),
  read('fight-view.js'),
  read('board.js'),
  read('screen.js'),
  read('controls.js'),
  read('gamepads.js'),
  read('music.js'),
  read('sound.js'),
  read('evening.js'),
].join('\n\n')
writeFileSync(new URL('../index.html', import.meta.url),
  read('page.html')
    .replace('/* loading */', () => 'data:image/png;base64,' +
      readFileSync(new URL('art/ui/loading.png', import.meta.url)).toString('base64'))
    .replace('/* scene */', () => source))
