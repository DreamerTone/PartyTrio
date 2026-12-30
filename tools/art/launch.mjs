// Apple expects one exact-size PNG per screen and orientation. Capture the
// game's actual first paint before its script runs. Run after stack/build.mjs.
import { lab } from '../test/lab.mjs'
import { readFileSync, mkdirSync } from 'node:fs'
const page = readFileSync('stack-shack/index.html', 'utf8').split('<script type="module">')[0]
const out = 'stack/art/launch'
mkdirSync(out, { recursive: true })
const { b, end } = await lab({ port: 9854 })
try {
  for (const [short, long, dpr] of [[820,1180,2], [744,1133,2], [1024,1366,2], [390,844,3], [375,667,2]]) {
    for (const [width, height] of [[long, short], [short, long]]) {
      const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: dpr })
      await p.setContent(page)
      await p.screenshot({ path: out + '/' + width * dpr + 'x' + height * dpr + '@' + dpr + 'x.png' })
      await p.close()
    }
  }
} finally { await end() }
