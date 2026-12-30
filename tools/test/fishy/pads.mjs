import assert from 'node:assert/strict'
import { open, clean } from './lab.mjs'
const l = await open(9876, {width:667,height:331})
try {
  const progress = await l.p.evaluate(() => {
    const { game, controls:c, pads, table } = T
    const pad = {connected:true, axes:[0,0], buttons:Array.from({length:16},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    const used = new Set()
    function press(button) {
      pad.buttons[button].pressed = true
      pads.poll(.02)
      pad.buttons[button].pressed = false
      pads.poll(.02)
      if (c.targets.length && !c.targets.some(t => t.name === c.focus)) throw Error('lost focus '+c.focus)
    }
    const check = () => {
      if (c.targets.length && !c.targets.some(t => t.name === c.focus)) throw Error('no focus '+c.focus)
      used.add(c.focus)
    }
    press(0)
    __step(14,90)
    check()
    if (c.focus !== 'got') throw Error('first lesson')
    press(0)
    __step(2)
    press(9)
    __step(1)
    check()
    press(1)
    __step(1)
    check()
    press(15)
    if (c.focus !== 'pick1') throw Error('right')
    press(14)
    for (let i=0;i<400 && game.phase==='play';i++) {
      check()
      const s = game.s, cat = s.cats[0]
      if (/^(pick|claim|look|go)/.test(c.focus)) press(0)
      else if (s.phase===T.JUDGE && !cat.vote && s.seller!==0) press(s.round===1 ? 2 : 3)
      else if (c.focus==='face' && cat.twitch) press(2)
      T.run(45)
      table.update(s,.1)
      T.draw(.05)
    }
    T.run(110)
    T.draw(0)
    check()
    return [game.phase,c.focus,game.s.round,[...used]]
  })
  console.log(progress)
  assert.deepEqual(progress.slice(0,3),['over','next',2])
  for (const target of ['pick0','claim0','face','look0','on']) assert(progress[3].includes(target))
  await clean(l)
} finally { await l.end() }
