// WEBKIT=/path/to/pw_run.sh node tools/test/fishy/storm.mjs [screenshots]
import { open, night, clean, wait } from './lab.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
if (!process.env.WEBKIT) throw Error('Set WEBKIT to the Playwright WebKit executable')
const out = process.argv[2]
if (out) mkdirSync(out,{recursive:true})
const l = await open(9879, {width:1180,height:820,dpr:2}), {p} = l
try {
  await wait(p, () => T.ready && T.pictures.size===0)
  await p.waitForSelector('#loading',{state:'detached'})
  async function screen(name, setup) {
    await p.evaluate(setup)
    const result=await p.evaluate(() => {
      const gl=T.gl, pixel=new Uint8Array(4)
      const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      __step(16,85)
      flush()
      const t=performance.now()
      __step(20)
      flush()
      return [(performance.now()-t)/20, gl.getError(), T.controls.targets.map(t=>t.name)]
    })
    assert.equal(result[1],0)
    assert(result[2].includes(({title:'play',rules:'got',news:'got',presents:'gift0',end:'next'})[name]))
    console.log(name,result[0].toFixed(1),'ms/frame')
    if(out) await save(name)
  }
  async function save(name) {
    const png = await p.evaluate(() => { T.draw(0); return T.gl.canvas.toDataURL() })
    writeFileSync(out+'/'+name+'.png', Buffer.from(png.split(',')[1], 'base64'))
  }
  await screen('title',()=>T.draw(0))
  await screen('rules',()=>T.tap('play'))
  await screen('news',()=>{ T.game.night=2; T.tap('got') })
  await screen('end',()=>{
    T.tap('got')
    const {game}=T
    game.s.winner=game.seat
    game.s.phase=T.TALLY
    game.s.round=2
    T.run(1)
  })
  await screen('presents',()=>T.tap('next'))
  await p.evaluate(()=>{ T.tap('gift0'); T.game.lesson=false })
  const bytes = await p.evaluate(async () => {
    const files = performance.getEntriesByType('resource')
    const common = new Set(files.filter(e => /\/fishy\/(pix|art)\/(common|world|soft|letters)-.*\.webp$/.test(e.name)).map(e => e.name))
    const measure = async files => (await Promise.all(files.map(async file=>{
      const im = new Image()
      im.src = file
      await im.decode()
      return im.width*im.height*4
    }))).reduce((a,b)=>a+b,0)
    const shared = await measure([...common]), result = []
    if (!shared) throw Error('No shared sheets measured')
    for (const name of T.placeNames) {
      const sheets = T.filesOf(name)
      const relief = sheets.filter(f => f.endsWith('.webp')).map(f => T.sheetOf(f)+'-relief.webp')
      const local = await measure([...sheets,...relief].map(file => T.artFolder+file))
      result.push((shared+local)/1048576)
    }
    return result
  })
  for (let i=0; i<=10; i++) {
    const place = i%3
    await night(p, [3,6,9][place])
    await wait(p, () => T.pictures.size===0)
    const live = await p.evaluate(() => T.placeNames.map(name => T.filesOf(name).filter(file => T.paint.has(T.sheetOf(file))).length))
    assert.equal(live.filter(Boolean).length,1)
    assert.equal(live[place],await p.evaluate(() => T.filesOf(T.pen.place).length))
    if (i>=3) continue
    // Three accusations, raining hard or swallowing, a rising lid,
    // flying coins, smell and the lights on the water. Wait for actual GPU work.
    const result = await p.evaluate(() => {
      const {game, table, gl} = T, s = game.s
      Object.assign(s,{phase:T.REVEAL, clock:159, seller:2})
      s.cats.forEach(c=>{c.vote=2; c.pick=1})
      Object.assign(s.dish,{thing:8,claim:1,lie:true})
      if (!s.place) s.news[s.round]=1
      table.rainy=2.6
      table.gulp=table.clock
      for(const c of s.cats) table.hear(s,{type:'pay',by:c.id,value:12})
      const pixel = new Uint8Array(4)
      const flush = () => gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      __step(4)
      flush()
      const start = performance.now()
      __step(24)
      flush()
      return [(performance.now()-start)/24,gl.getError(),T.pen.place]
    })
    assert.equal(result[1],0)
    console.log(result[2],result[0].toFixed(1),'ms/frame',bytes[place].toFixed(1),'MiB of RGBA sheets')
    if (out) await save(result[2])
  }
  // Rapid reversals used to leave the old asynchronous request in charge.
  await p.evaluate(() => { for(const n of [4,7,4]) {T.game.night=n;T.game.start()} })
  await wait(p,()=>T.ready && T.pictures.size===0)
  assert.equal(await p.evaluate(()=>T.pen.place),'river')
  await clean(l)
} finally { await l.end() }
