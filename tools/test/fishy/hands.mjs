import { open, sizes, clean } from './lab.mjs'
import assert from 'node:assert/strict'
const l = await open(9875), {p} = l
try {
  const issues = new Set()
  for (const [width,height] of sizes) {
    await p.setViewportSize({width,height})
    const errors = await p.evaluate(() => {
      const {game:g, controls:c, panels, table, tap, hand, packHand} = T
      T.resize()
      const issues = new Set()
      let time = 0
      const check = (label, enter) => {
        const panel = () => {
          c.begin()
          panels.set(c.view, c.view, {left:12, right:12, top:8, bottom:8})
          panels.draw(g.s, time, .05)
        }
        // Move through the entrance animation before measuring each layout.
        time += 2
        panel()
        for (let i=0;i<16;i++) { time += .0625; panel() }
        const seen = [], names = []
        for (const t of c.targets) {
          const {name,x,y,w,h,what,which} = t, [X,Y,W,H] = c.view, u = c.unit
          names.push(name)
          if (x-w/2<X-.01 || y-h/2<Y-.01 || x+w/2>X+W+.01 || y+h/2>Y+H+.01) issues.add(label+' edge '+name)
          if (Math.min(w,h)*u < 43.99) issues.add(label+' small '+name+' '+Math.round(Math.min(w,h)*u))
          for (const a of seen) {
            const overlap = Math.min((w+a.w)/2-Math.abs(x-a.x),(h+a.h)/2-Math.abs(y-a.y))*u
            if (overlap > 2) issues.add(label+' overlap '+name+' '+a.name+' '+Math.round(overlap))
          }
          seen.push(t)
          const act = c.act
          let sent
          c.act = (action, value) => { sent = [action,value] }
          tap(name)
          c.act = act
          if (typeof what === 'number' ? c.sample() !== packHand(what,which) : sent?.[0] !== what || sent[1] !== which) issues.add(label+' tap '+name)
        }
        for (const key of enter.split(' ')) if (key && !names.includes(key)) issues.add(label+' missing '+key)
      }
      // Exercise real hit testing and layout, without submitting thousands
      // of decorative quads to the GPU while measuring.
      const quad = T.paint.quad
      T.paint.quad = () => {}
      g.phase = 'title'; g.unlocked = 3; g.night = 2
      g.s = T.newNight(700,[true,false,false],3)
      check('title','play friends earlier later')
      const room = g.room
      g.room = {status:'friend', connected:true, seat:0, entry(){}, code:'1234', line:'', people:[true,true,false]}
      check('friends','play share x')
      g.room = room
      g.lesson = 'rules'; check('rules','got'); g.lesson = false
      g.phase = 'play'
      g.lesson = 'new'
      check('new night','got')
      g.lesson = false
      const s = g.s, cat = s.cats[0]
      check('ice','pick0 pick1 pick2 pick3 menu cat1 cat2 cat3')
      g.menu = true; check('menu','on mute out'); g.menu = false
      cat.ice[0] = 1; cat.pick = 0
      check('pack','claim0 claim1 claim2 claim3 claim4 claim5 back trick0 trick1 trick2')
      cat.ready = 10
      s.phase = T.JUDGE; s.seller = 1; s.clock = 80
      check('judge','buy liar look0 look1 look2')
      s.seller = 0; check('sell','face')
      s.phase = T.REVEAL; s.clock = 275; check('reveal','go')
      s.phase = T.TALLY; check('tally','')
      g.phase = 'over'; g.age = 3; s.winner=0; check('end','home next')
      T.paint.quad = quad
      return [...issues]
    })
    console.log(width,height,errors.length)
    for (const e of errors) issues.add(e)
  }
  await clean(l)
  assert.deepEqual([...issues],[])
} finally { await l.end() }
