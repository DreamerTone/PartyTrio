import assert from 'node:assert/strict'
import { open, clean, wait } from './lab.mjs'
const l = await open(9877, {width:667,height:375}), {p} = l
try {
  await p.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (this.loop && this.loopEnd > 60) window.song = this
      return start.apply(this,args)
    }
  })
  await p.touchscreen.tap(5,5)
  await l.step(3)
  await wait(p, () => window.song?.context.state === 'running')
  for (const phase of ['title','rules','new','ice','story','menu','serve','judge','reveal','tally','end']) {
    const tick = await p.evaluate(phase => {
      const {game:g,tap} = T
      if (phase === 'rules') tap('home rules')
      if (phase === 'new') {
        __step(11,90)
        tap('got')
        g.night=2
        g.start()
        __step(12,90)
        if (g.lesson!=='new') throw Error('Missing night instructions')
      }
      if (phase === 'ice') tap('got')
      if (phase === 'menu') tap('menu')
      if (phase === 'serve') tap('on')
      const s = g.s
      const target = ['ice','serve','judge','reveal','tally'].indexOf(phase)
      for(let n=0; n<60000 && (phase==='end' ? g.phase!=='over' : target>=0 && s.phase!==target); n++) T.run(1)
      __step(2)
      if (phase === 'story') T.tap('pick1')
      if (phase === 'judge') T.tap('look0')
      Object.defineProperty(document, 'hidden', {configurable:true,value:true})
      document.dispatchEvent(new Event('visibilitychange'))
      dispatchEvent(new Event('pagehide'))
      __step(4,5000)
      return s.tick
    },phase)
    await wait(p, () => song.context.state==='suspended')
    const back = await p.evaluate(() => {
      const before = T.game.s.tick
      delete document.hidden
      dispatchEvent(new Event('pageshow'))
      document.dispatchEvent(new Event('visibilitychange'))
      __step(1,90000)
      return [before,T.game.s.tick]
    })
    assert.deepEqual(back,[tick,tick],phase)
    await wait(p, () => song.context.state==='running')
    const result = await p.evaluate(() => {
      const cat = T.game.s.cats[0]
      __step(2,20)
      return [cat.pick,cat.looks,T.controls.sample()]
    })
    if (phase==='story') assert.equal(result[0],1)
    if (phase==='judge') assert.equal(result[1],1)
    assert.equal(result[2],0)
    console.log(phase,tick)
  }
  await clean(l)
} finally { await l.end() }
