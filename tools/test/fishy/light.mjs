// WEBKIT=/path/to/pw_run.sh node tools/test/fishy/light.mjs [screenshots]
// Freeze only the decisions. The same table, air, lamps and panels keep moving.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { open, night, wait, clean } from './lab.mjs'

// Night one, first seller. Play the zoom and the lid bounce before freezing
// the caught pose. Jumping straight to 151 would leave the camera pulled back.
async function frog(p) {
  await p.setViewportSize({width:844,height:390})
  await night(p,1)
  await wait(p, () => !T.pictures.size)
  const covered = await p.evaluate(() => {
    const {game, table, panels, gl, draw, paint} = T, s = game.s
    T.resize()
    game.lesson = false
    Object.assign(s,{phase:T.REVEAL, seller:2, clock:0})
    s.dish.thing = 17
    Object.assign(s.dish,{claim:1, price:3, lie:true})
    for (const c of s.cats) c.vote = c.id === s.seller ? 0 : 2

    // As in tour.mjs, advance every frame but only submit the ones we read.
    const update = game.update, render = {}
    game.update = () => {
      for (const e of T.stepNight(s,[0,0,0])) T.hear(s,e)
    }
    for (const name of ['begin','shed','slide','wet','far','back','front','quad','light','onGlass','finish','flush']) {
      render[name] = paint[name]
      paint[name] = () => {}
    }
    try { __step(151) } finally {
      Object.assign(paint,render)
      game.update = update
    }
    if (s.clock !== 151 || table.zoom <= 1) throw Error('Missed the close-up')

    // Bound both eyes in the win / caught / win artwork, including breathing.
    // Use the actual camera rectangle and the bottom-left WebGL origin.
    const eyes = {kitten:[228,452,368,512], ginger:[675,325,855,416], black:[1190,376,1380,445]}
    const {set,draw:overlay} = panels
    let lens
    panels.set = (view,rect,safe) => { lens = rect; set(view,rect,safe) }
    function read() {
      draw(0)
      const [x,y,w,h] = lens, sx = gl.canvas.width/w, sy = gl.canvas.height/h
      return Object.values(eyes).map(([left,top,right,bottom]) => {
        const width = Math.ceil((right-left)*sx), height = Math.ceil((bottom-top)*sy)
        const pixels = new Uint8Array(width*height*4)
        gl.readPixels(Math.floor((left-x)*sx),Math.floor((y+h-bottom)*sy),width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        if (gl.getError()) throw Error('Could not read reaction')
        return pixels
      })
    }
    try {
      const shown = read()
      panels.draw = () => {}
      const bare = read()
      return Object.keys(eyes).filter((cat,i) => !shown[i].every((v,j) => v === bare[i][j]))
    } finally { Object.assign(panels,{set,draw:overlay}) }
  })
  assert.deepEqual(covered,[], 'Eyes covered at tick 151: ' + covered.join(', '))
  console.log('alley 844 390 frog, three reactions clear at tick 151')
}

const out = process.argv[2]
if (out) mkdirSync(out, {recursive:true})
const l = await open(9897, {width:1180, height:820, dpr:2}), {p} = l
try {
  await wait(p, () => T.ready && !T.pictures.size)
  await p.waitForSelector('#loading', {state:'detached'})
  await frog(p)
  for (const n of [3,6,9]) {
    await night(p,n)
    await wait(p, () => !T.pictures.size)
    const place = await p.evaluate(() => {
      const {game, pen, paint} = T
      for (const f of T.filesOf(pen.place).filter(f => f.endsWith('.webp'))) {
        if (!paint.has(T.sheetOf(f)+'-relief')) throw Error('Missing relief for ' + f)
      }
      window.resume = game.update
      game.update = () => {}
      game.lesson = false
      return pen.place
    })
    const views = [[1180,820],[844,390]]
    if (place === 'catfish') views.push([844,340],[667,331])
    for (const [width,height] of views) {
      await p.setViewportSize({width,height})
      const shots = await p.evaluate(save => {
        const {game, pen, table, gl, draw, world} = T, s = game.s, light = table.light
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
        function breeze() {
          world.update(.1,T.controls.view,pen.place,s,true)
          light.update(.1)
        }
        let i = 0
        while (world.gust && ++i < 40) breeze()
        while (!world.gust && ++i < 190) breeze()
        if (!world.gust) throw Error('No gust')
        const dim = new Map()
        for (let j=0; j<24; j++) {
          breeze()
          // Hanging lamps keep their order here. The shader list is sorted
          // by strength each frame and their screen positions sway.
          world.lamps.forEach((lamp,k) => {
            const strength = lamp[3], painted = lamp[7]
            if (strength < .82 * painted && !dim.has(k)) dim.set(k,j)
          })
          if (j===2 || j===7 || j===12) shot('gust'+j)
        }
        if (new Set(dim.values()).size < 2) throw Error('Lamps did not dip in sequence')
        if (pen.place === 'alley') {
          table.air.thunder()
          __step(3)
          if (light.flash < .5 || light.bolt[3] < .35) throw Error('No lightning')
          shot('lightning')
        }
        if (pen.place === 'catfish') {
          s.dish.omen = 1
          __step(10,90)
          shot('angry')
          if (world.face !== 'angry') throw Error('Catfish did not frown')
          const [left,top,w,h] = T.controls.view
          const sx = gl.canvas.width/w, sy = gl.canvas.height/h
          // Include the eyelids and breathing motion. Like the far bank,
          // the eyes slide down by 3/4 of the top crop on wide phones.
          const eyeY = 265 + .75 * Math.max(0,top)
          const width = Math.ceil(120*sx), height = Math.ceil(100*sy)
          function eyes() {
            draw(0)
            return [545,990].map(x => {
              const pixels = new Uint8Array(width*height*4)
              const u = Math.floor((x-60-left)*sx)
              const v = Math.floor((top+h-eyeY-50)*sy) // WebGL starts at the bottom
              gl.readPixels(u,v,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
              return pixels
            })
          }
          // Same seller and frozen frame. Skip just the bubble, its contents
          // and the price so neither the cats nor the headline change.
          function withoutOffer() {
            const {put,say} = pen
            let hiding = false, hidden = false
            try {
              pen.put = (name,...args) => {
                if (name === 'ui/bubble') hiding = true
                if (!hiding) return put(name,...args)
              }
              pen.say = (...args) => {
                if (!hiding) return say(...args)
                hiding = false
                hidden = true
              }
              const bare = eyes()
              if (!hidden) throw Error('Missing offer for seller ' + s.seller)
              return bare
            } finally {
              Object.assign(pen,{put,say})
            }
          }
          for (const seller of [1,2,3]) {
            s.seller = seller
            const offered = eyes(), bare = withoutOffer()
            for (const side of [0,1]) {
              if (!offered[side].every((v,i) => v === bare[side][i]))
                throw Error('Seller ' + seller + ' covers ' + (side ? 'right' : 'left') + ' eye on ' + innerWidth + 'x' + innerHeight)
            }
          }
          s.seller = 2
          s.dish.omen = table.omen = 0
        }
        s.news[s.round] = 2
        __step(17,85)
        const lit = (x,y) => {
          for (let i=0; i<light.count*4; i+=4) {
            if (Math.abs(light.lamps[i]-x)<.1 && Math.abs(light.lamps[i+1]-y)<.1 && light.lamps[i+3]>0) return light.glow.slice(i,i+3)
          }
        }
        if (light.gone!==1 || !table.candle || !lit(table.candle[0],table.candle[1]-160)) throw Error('No candle')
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
          const tone = table.golds.length && lit(...table.golds[0])
          if (!tone || (tone[1] > tone[0]) !== lie) throw Error('Wrong lid light')
          shot(lie ? 'lie' : 'truth')
        }
        return shots
      }, !!out)
      if (out) for (const [name,url] of Object.entries(shots)) {
        writeFileSync(out+'/'+place+'-'+width+'x'+height+'-'+name+'.jpg',Buffer.from(url.split(',')[1],'base64'))
      }
      console.log(place,width,height,Object.keys(shots).join(' '))
      assert.equal(await p.evaluate(() => T.gl.getError()),0)
    }
    await p.evaluate(() => { T.game.update = window.resume })
  }
  await clean(l)
} finally { await l.end() }
