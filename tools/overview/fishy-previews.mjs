// Called by fishy.py. Read the actual tables and audio buffers from the
// built page, with a repeatable starting pose and no audio output.
import { readFileSync } from 'node:fs'
import { open } from '../test/fishy/lab.mjs'

const html = readFileSync(new URL('../../fishy-business/pieces/index.html',import.meta.url),'utf8')
const l = await open(9882)
try {
  const {p} = l
  await p.addInitScript(()=>{
    let seed = 43
    Math.random = () => (seed = seed*16807%2147483647)/2147483647
  })
  await p.route('**/pieces/',route=>route.fulfill({contentType:'text/html',
    body:html.replace('</script>','window.gallery = {views,rows,track,preparePlace}</script>')}))
  await p.goto(new URL('pieces/',p.url()).href)
  await p.waitForFunction(()=>window.gallery,null,{polling:50})
  const previews = await p.evaluate(async ()=>{
    const {views,rows,track,preparePlace} = window.gallery
    const images = {}
    for (const v of views.values()) if (v.scene) {
      v.loaded ??= preparePlace(v)
      await v.loaded
      images[v.row.number] = v.canvas.toDataURL().split(',')[1]
    }
    // Each sound gets its own waveform, including the generated rain and birds.
    const ctx = new OfflineAudioContext(2,1,44100), canvas = document.createElement('canvas')
    canvas.width=144
    canvas.height=80
    const pen = canvas.getContext('2d')
    for (const row of rows) if (row.seconds) {
      const b = await track(ctx,row), samples = b.getChannelData(0)
      const at = i=>Math.round((row.at+row.seconds*i/canvas.width)*b.sampleRate)
      const peaks = Array.from({length:canvas.width},(_,x)=>{
        let peak = 0
        for (let i=at(x); i<at(x+1) && i<samples.length; i++) peak = Math.max(peak,Math.abs(samples[i]))
        return peak
      })
      const max = Math.max(...peaks)
      if (!max) throw Error('Empty sound '+row.key)
      pen.clearRect(0,0,144,80)
      pen.fillStyle='#ffcf74'
      peaks.forEach((peak,x)=>{
        const h = Math.round(37*peak/max)
        pen.fillRect(x,40-h,1,2*h+1)
      })
      images[row.number] = canvas.toDataURL().split(',')[1]
    }
    return images
  })
  if (l.log.length) throw Error(l.log.join('\n'))
  process.stdout.write(JSON.stringify(previews))
} finally {
  await l.end()
}
