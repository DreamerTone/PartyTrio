// Run with node stack/build.mjs. Builds stack-shack/index.html. Pages serves the art directly.
import { buildPieces } from '../tools/overview/stack.mjs'
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const shaders = Object.fromEntries(readdirSync(new URL('shaders/', import.meta.url)).map(name => [name, read('shaders/' + name)]))
const source = [
  'const artFolder = "../stack/art/"',
  'const atlas = ' + read('art/atlas.json'),
  'const sounds = ' + read('sounds/effects.json'),
  'const shaders = ' + JSON.stringify(shaders),
  ...['stage', 'food', 'tower', 'grill', 'guests', 'tortoise', 'gifts', 'stations', 'hands', 'hint', 'kitchen'].map(name => read('rules/' + name + '.js')),
  read('tutor.js'),
  read('../game/screen.js'),
  ...['picture', 'gl', 'render', 'day', 'place', 'guests', 'cast', 'closeup', 'air', 'controls', 'tray', 'gamepads', 'sync', 'room', 'hud', 'game', 'audio', 'weather', 'loop'].map(name => read(name + '.js'))
].join('\n\n')
// Match the physical launch images to iOS screen dimensions in CSS pixels.
const launch = readdirSync(new URL('art/launch/', import.meta.url)).filter(name => name.endsWith('.png')).sort().map(name => {
  const [w, h, dpr] = name.match(/\d+/g).map(Number)
  const media = '(device-width: ' + Math.min(w, h) / dpr + 'px) and (device-height: ' + Math.max(w, h) / dpr +
    'px) and (-webkit-device-pixel-ratio: ' + dpr + ') and (orientation: ' + (w > h ? 'landscape' : 'portrait') + ')'
  return '<link rel="apple-touch-startup-image" href="../stack/art/launch/' + name + '" media="' + media + '">'
}).join('\n  ')
mkdirSync(new URL('../stack-shack/', import.meta.url), { recursive: true })
writeFileSync(new URL('../stack-shack/index.html', import.meta.url), read('page.html')
  .replace('<!-- launch -->', launch)
  .replace('/* loading */', () => 'data:image/png;base64,' + readFileSync(new URL('art/loading.png', import.meta.url)).toString('base64'))
  .replace('/* scene */', () => source))

buildPieces()
