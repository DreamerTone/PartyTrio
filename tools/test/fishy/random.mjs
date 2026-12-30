// Seeded random fingers. Paint the table at each decision and each reveal.
import { open, night, clean } from './lab.mjs'
import assert from 'node:assert/strict'
const l = await open(9878, {width:667,height:331,dpr:0.5})
try {
  for (let n=1;n<=12;n++) {
    // Every present turns up in one of these nights.
    await l.p.evaluate(charms => { T.game.charms = charms }, n*73&511)
    await night(l.p,n).catch(async e => {
      console.log(l.log, await l.p.evaluate(() => [T.pen.place,T.game.s.place,[...T.pictures.keys()]]))
      throw e
    })
    const taps = await l.p.evaluate(seed => {
      const {game, controls, tap, table, draw} = T
      let taps = 0
      const rnd = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296
      for (let i=0; i<500 && game.phase==='play'; i++) {
        const s = game.s, c = s.cats[0]
        const choices = controls.targets.filter(t => typeof t.what === 'number' || t.what === 'note')
        if (choices.length && rnd() > .12) {
          tap(choices[Math.floor(rnd()*choices.length)].name)
          taps++
        }
        const key = [s.phase,s.turn,s.round,s.seller].join()
        const delay = s.phase===T.PACK && !c.ready ? 40 : s.phase===T.JUDGE ? 54 : 145
        for (let t=0;t<delay && key===[s.phase,s.turn,s.round,s.seller].join();t++) T.run(1)
        table.update(s,.1)
        draw(.1)
      }
      if (game.phase!=='over') throw Error('night did not end')
      T.gl.readPixels(0,0,1,1,T.gl.RGBA,T.gl.UNSIGNED_BYTE,new Uint8Array(4))
      return taps
    },n)
    assert(taps>5)
    await clean(l)
    console.log(n,taps,'taps')
  }
} finally { await l.end() }
