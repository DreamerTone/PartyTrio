// WEBKIT=/path/to/pw_run.sh node tools/test/fishy/light.mjs [screenshots]
// Freeze only the decisions. The same table, air, lamps and panels keep moving.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { open, night, wait, clean } from './lab.mjs'

const out = process.argv[2]
if (out) mkdirSync(out, {recursive:true})
const l = await open(9897, {width:1180, height:820, dpr:2}), {p} = l
try {
  await wait(p, () => T.ready && !T.pictures.size)
  await p.waitForSelector('#loading', {state:'detached'})
  for (const n of [3,6,9]) {
    await night(p,n)
    await wait(p, () => !T.pictures.size)
    const place = await p.evaluate(() => {
      const {game, pen, paint} = T
      for (const f of T.filesOf(pen.place).filter(f => f.includes('cats'))) {
        if (!paint.has(f.replace('.webp','-relief'))) throw Error('Missing relief for ' + f)
      }
      window.resume = game.update
      game.update = () => {}
      game.lesson = false
      return pen.place
    })
    for (const [width,height] of [[1180,820],[844,390]]) {
      await p.setViewportSize({width,height})
      const shots = await p.evaluate(save => {
        const {game, pen, table, gl, draw} = T, s = game.s, light = table.light
        const shots = {}
        T.resize()
        const canvas = document.createElement('canvas')
        canvas.width = innerWidth
        canvas.height = innerHeight
        const ctx = canvas.getContext('2d')
        function shot(name) {
          draw(0)
          ctx.drawImage(gl.canvas,0,0,innerWidth,innerHeight)
          const pixels = ctx.getImageData(0,0,innerWidth,innerHeight).data
          let white = 0
          for (let i=0; i<pixels.length; i+=4) {
            if (Math.min(pixels[i],pixels[i+1],pixels[i+2]) > 248) white++
          }
          if (gl.getError()) throw Error('GL error at ' + name)
          const fraction = white / (innerWidth * innerHeight)
          if (fraction > .01) throw Error(name + ' near-white area ' + (100*fraction).toFixed(2) + '%')
          shots[name] = save && canvas.toDataURL('image/jpeg',.96)
        }
        Object.assign(s, {phase:T.JUDGE, seller:2, clock:120})
        s.news[s.round] = 0
        Object.assign(s.dish, {thing:1, claim:1, price:3, signs:[1,1,1], lie:false, tells:0, omen:0})
        for (const c of s.cats) Object.assign(c, {pick:1, ready:true, vote:0, shown:0, twitch:0})
        table.rainy = 1
        __step(12,85)
        shot('quiet')
        if (!['buy','liar'].every(k => T.controls.targets.some(t => t.name === k))) throw Error('Choices hidden')
        // Catch the next normal gust, without waiting on the GPU for the lull.
        let i = 0
        while (light.wind && ++i < 40) light.update(.1,pen.place,false)
        while (!light.wind && ++i < 190) light.update(.1,pen.place,false)
        if (!light.wind) throw Error('No gust')
        const dim = new Map()
        for (let j=0; j<16; j++) {
          light.update(.1,pen.place,false)
          for (let k=0; k<light.count; k++) {
            const x = light.lamps[k*4]
            if (light.glow[k*4+3] < .7 && !dim.has(x)) dim.set(x,j)
          }
          if (j===2 || j===7 || j===12) shot('gust'+j)
        }
        if (new Set(dim.values()).size < 2) throw Error('Lamps did not dip in sequence')
        if (pen.place === 'alley') {
          table.air.thunder()
          __step(3)
          if (light.bolt[3]<.5) throw Error('No lightning')
          shot('lightning')
        }
        if (pen.place === 'catfish') {
          s.dish.omen = 1
          __step(10,90)
          shot('angry')
          s.dish.omen = table.omen = 0
        }
        s.news[s.round] = 2
        __step(17,85)
        if (light.gone!==1 || !table.candle || !light.also) throw Error('No candle')
        shot('dark')
        // Same claim, public clues and instant. Even a forced tell must not
        // give away a hidden lie anywhere on the buyer's screen.
        function read() {
          const pixels = new Uint8Array(gl.canvas.width * gl.canvas.height * 4)
          draw(0)
          gl.readPixels(0,0,gl.canvas.width,gl.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          return pixels
        }
        const honest = read()
        Object.assign(s.dish, {thing:8, lie:true, tells:1})
        Object.assign(s.cats[s.seller], {shown:60, twitch:1})
        const lie = read()
        if (!honest.every((v,i)=>v===lie[i])) throw Error('Hidden tell leaked in ' + pen.place)
        s.news[s.round] = 0
        s.phase = T.REVEAL
        s.clock = 159
        s.cats[game.seat].vote = 1
        for (const lie of [true,false]) {
          Object.assign(s.dish, {thing:lie ? 8 : 1, lie})
          __step(11,85)
          if (!table.golds.length || (light.tone[1] > light.tone[0]) !== lie) throw Error('Wrong lid light')
          shot(lie ? 'lie' : 'truth')
        }
        return shots
      }, !!out)
      if (out) for (const [name,url] of Object.entries(shots)) {
        writeFileSync(out+'/'+place+'-'+width+'-'+name+'.jpg',Buffer.from(url.split(',')[1],'base64'))
      }
      console.log(place,width,Object.keys(shots).join(' '))
      assert.equal(await p.evaluate(() => T.gl.getError()),0)
    }
    await p.evaluate(() => { T.game.update = window.resume })
  }
  await clean(l)
} finally { await l.end() }
