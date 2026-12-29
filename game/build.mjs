// Run with node game/build.mjs. Pages serves the original art directly.
import { readFileSync, writeFileSync } from 'node:fs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const source = [
  'const layout = ' + read('art/pier/layout.json'),
  'const sceneShader = ' + JSON.stringify(read('scene.frag')),
  read('render.js'),
  read('weather.js'),
  read('evening.js'),
].join('\n\n')
writeFileSync(new URL('../index.html', import.meta.url),
  read('page.html').replace('/* scene */', () => source))
