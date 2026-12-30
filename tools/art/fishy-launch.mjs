// node tools/art/fishy-launch.mjs, then node fishy/build.mjs
// The same five screens as launch.mjs. Keep the ginger cat at the exact
// centre by taking the largest centred crop that stays inside the painting.
import { lab } from '../test/lab.mjs'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
const out = 'fishy/art/launch'
mkdirSync(out, {recursive:true})
const {p,end} = await lab({port:9867})
try {
  const png = readFileSync('docs/look/fishy-business/1-rain-a.png').toString('base64')
  await p.evaluate(async data => {
    window.alley = new Image()
    alley.src = 'data:image/png;base64,' + data
    await alley.decode()
  }, png)
  for (const [short,long,dpr] of [[820,1180,2],[744,1133,2],[1024,1366,2],[390,844,3],[375,667,2]]) {
    for (const [w,h] of [[short*dpr,long*dpr],[long*dpr,short*dpr]]) {
      const data = await p.evaluate(([w,h]) => {
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d', {alpha:false}), x = 744, y = 438
        const k = Math.min(x*2/w, y*2/h)
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(alley,x-w*k/2,y-h*k/2,w*k,h*k,0,0,w,h)
        return canvas.toDataURL().split(',')[1]
      }, [w,h])
      writeFileSync(out+'/'+w+'x'+h+'@'+dpr+'x.png', Buffer.from(data,'base64'))
    }
  }
} finally { await end() }
