// A short walk through one night with pictures of every kind of moment.
// node tools/test/fishy/tour.mjs <night> <folder> [width] [height]   (only the shape of the window matters, small is quick)
import { open, wait, clean } from './lab.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const [n = 1, out = '/tmp/tour', width = 590, height = 410] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const l = await open(+(process.env.TOUR_PORT || 9893), { width: +width, height: +height }), { p } = l
let count = 0
const snap = async name => {
  const path = String(count++).padStart(2, '0')+'-'+name
  const { image, ...state } = await p.evaluate(() => {
    renderFrame(true)
    try { T.draw(0) } finally { renderFrame(false) }
    // Read this frame before WebKit can clear the drawing buffer.
    const canvas = document.createElement('canvas')
    canvas.width = innerWidth
    canvas.height = innerHeight
    canvas.getContext('2d').drawImage(T.gl.canvas, 0, 0, canvas.width, canvas.height)
    const s = T.game.s
    return {image:canvas.toDataURL(), phase:s.phase, clock:s.clock, round:s.round, targets:T.controls.targets.map(t=>t.name)}
  })
  writeFileSync(out+'/'+path+'.png', Buffer.from(image.split(',')[1], 'base64'))
  writeFileSync(out+'/frames.jsonl', JSON.stringify({path,...state})+'\n', {flag:count===1?'w':'a'})
}
try {
  await wait(p,()=>T.ready)
  await p.waitForSelector('#loading',{state:'detached'})
  await p.evaluate(n => {
    const paint=T.paint, render={}
    // Walk the game's clock and hit tests on every frame. Submit only
    // the frames being photographed to the GPU on software renderers.
    for (const name of ['begin','shed','slide','wet','far','back','front','quad','light','onGlass','finish','flush']) render[name]=paint[name]
    window.renderFrame=on=>{for(const name in render) paint[name]=on?render[name]:()=>{}}
    renderFrame(false)
    T.game.night=n
    T.game.unlocked=n
    T.game.press('home')
    __step(6,60)
  },+n)
  await wait(p,()=>T.ready)
  await p.evaluate(() => __step(30, 60))
  await snap('title')
  await p.evaluate(n => { T.game.night = n; T.game.start(); __step(4, 60) }, +n)
  await p.waitForFunction(() => T.ready, null, { polling: 40, timeout: 45000 })
  await p.evaluate(() => __step(20, 60))
  if (await p.evaluate(() => T.game.lesson)) {
    await snap('lesson')
    await p.evaluate(() => { T.tap('got'); __step(20,60) })
  }
  const seen = new Set()
  for (let i = 0; i < 900 && await p.evaluate(() => T.game.phase === 'play'); i++) {
    const kind = await p.evaluate(() => {
      const {s} = T.game, c = s.cats[0], mine = s.seller === 0
      if (s.phase === T.PACK) return c.ready ? 'pack-ready' : c.pick >= 0 ? 'pack-chosen' : 'pack'
      if (s.phase === T.JUDGE) return mine ? 'judge-mine' : c.vote ? 'judge-voted' : 'judge'
      if (s.phase === T.TALLY) return 'tally'
      return (s.phase === T.REVEAL ? 'reveal' : 'serve') + (mine ? '-mine' : '')
    })
    if (!seen.has(kind)) {
      // A vote or the last packed box can advance the phase on the next tick.
      if (kind !== 'judge-voted' && kind !== 'pack-ready') await p.evaluate(() => __step(10, 60))
      await snap(kind)
      seen.add(kind)
      if (kind==='reveal' || kind==='reveal-mine') {
        await p.evaluate(() => __step(39,60))
        await snap(kind+'-open')
      }
    }
    await p.evaluate(i => {
      const { game, controls, tap } = T, s = game.s, c = s.cats[0], has = name => controls.targets.some(t => t.name === name)
      if (s.phase === T.PACK && !c.ready) {
        const free = controls.targets.filter(t => /^(pick|claim)\d/.test(t.name))
        if (free.length) tap(free[i * 7 % free.length].name)
      } else if (s.phase === T.JUDGE && s.seller !== 0 && !c.vote) {
        if (i % 4 === 0 && has('look' + i % 3)) tap('look' + i % 3)
        else if (i % 4 === 3) tap(i % 8 === 3 ? 'buy' : has('liar') ? 'liar' : 'buy')
      } else if (has('face') && i % 2) tap('face')
      __step(12, 60)
    }, i)
  }
  await p.evaluate(() => __step(60, 60))
  if (await p.evaluate(()=>T.game.phase!=='over')) throw Error('Night did not finish')
  await snap('over')
  console.log([...seen].join(' '))
  await clean(l)
} finally { await l.end() }
