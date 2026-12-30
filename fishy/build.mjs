// Run with node fishy/build.mjs. Builds fishy-business/index.html. Pages serves the art directly.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const shaders = Object.fromEntries(readdirSync(new URL('shaders/', import.meta.url)).map(name => [name, read('shaders/' + name)]))
const art = name => existsSync(new URL('art/' + name + '.json', import.meta.url)) ? read('art/' + name + '.json') : '{"sheets":0,"pieces":{}}'
// Match the physical launch images to iOS screen dimensions in CSS pixels.
const launch = readdirSync(new URL('art/launch/', import.meta.url)).filter(name => name.endsWith('.png')).sort().map(name => {
  const [w, h, dpr] = name.match(/\d+/g).map(Number)
  const media = '(device-width: ' + Math.min(w, h) / dpr + 'px) and (device-height: ' + Math.max(w, h) / dpr +
    'px) and (-webkit-device-pixel-ratio: ' + dpr + ') and (orientation: ' + (w > h ? 'landscape' : 'portrait') + ')'
  return '<link rel="apple-touch-startup-image" href="../fishy/art/launch/' + name + '" media="' + media + '">'
}).join('\n  ')
const source = [
  'const artFolder = "../fishy/art/"',
  'const shaders = ' + JSON.stringify(shaders),
  'const placeArt = {' + ['alley', 'river', 'catfish'].map(name => name + ': ' + art(name)).join(', ') + '}',
  'const commonArt = ' + art('common'), 'const letterArt = ' + art('letters'), 'const softArt = ' + art('soft'), 'const lampArt = ' + read('art/lamps.json'), 'const sounds = ' + read('sounds/effects.json'),
  ...['stage', 'things', 'cats', 'charms', 'night', 'hands', 'minds', 'hint'].map(name => read('rules/' + name + '.js')),
  read('../game/screen.js'),
  ...['paint', 'pen', 'controls', 'table', 'air', 'light', 'panels', 'audio', 'sync', 'room', 'gamepads', 'game', 'loop'].map(name => read(name + '.js')),
  process.argv.includes('--test') ? 'window.T = { game, table, panels, controls, pen, paint, hand, packHand, step: n => { for (let i = 0; i < n; i++) for (const e of stepNight(game.s, [controls.sample(), 0, 0])) hear(game.s, e) } }' : ''
].join('\n\n')
mkdirSync(new URL('../fishy-business/', import.meta.url), { recursive: true })
writeFileSync(new URL('../fishy-business/index.html', import.meta.url), read('page.html')
  .replace('<!-- launch -->', launch)
  .replace('/* loading */', () => 'data:image/webp;base64,' + readFileSync(new URL('art/loading.webp', import.meta.url)).toString('base64')).replace('/* game */', () => source))
