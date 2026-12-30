// Run after tools/overview/fishy.mjs and tools/overview/fishy.py.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { open } from './lab.mjs'
const ids = JSON.parse(readFileSync(new URL('../../overview/fishy-ids.json',import.meta.url)))
const l = await open(9880), errors=[]
try {
  // A fresh page uses the system animation clock.
  const p = await l.b.newPage({viewport:{width:1180,height:820},hasTouch:true})
  p.on('pageerror', e => errors.push(e.message))
  p.on('console', m => { if (m.type()==='error') errors.push(m.text()) })
  p.on('response', r=>{ if (!r.ok()) errors.push(r.status()+' '+r.url()) })
  await p.addInitScript(() => {
    Object.defineProperty(navigator,'clipboard',{value:{writeText:s=>window.copied=s}})
    const start = AudioBufferSourceNode.prototype.start
    window.starts=[]
    AudioBufferSourceNode.prototype.start = function(...args) {
      window.starts.push([this.buffer.duration,...args])
      return start.apply(this,args)
    }
  })
  await p.goto(new URL('pieces/',l.p.url()).href)
  const rows = await p.evaluate(()=>JSON.parse(document.querySelector('script[type=module]').textContent.match(/^const rows = (.*)$/m)[1]))
  await p.waitForSelector('#piece-'+rows.at(-1).number)
  assert.equal(await p.locator('article').count(),rows.length)
  assert.equal(await p.locator('nav').count(),new Set(rows.map(r=>r.group)).size)
  assert.equal(await p.locator('header a').getAttribute('href'),'fishy-business-pieces.xlsx')
  for(const r of rows) assert.equal(ids[r.number-1],r.key)
  for (const r of rows.filter(r=>r.scene)) {
    const frame = p.locator('#piece-'+r.number+' canvas')
    await frame.evaluate(e=>e.scrollIntoView({block:'center'}))
    await frame.evaluate(async e=>{
      const ctx=e.getContext('2d'), pixels=()=>ctx.getImageData(0,0,e.width,60).data
      let first
      for(let i=0;i<45;i++) {
        await new Promise(resolve=>setTimeout(resolve,160))
        const shot=pixels()
        if (!first && shot[3]) first=shot
        if (first && shot.some((x,j)=>x!==first[j])) return
      }
      throw Error('The scene is still')
    })
    console.log(r.key,'moving')
    if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/pieces-'+r.scene+'.png'})
  }
  for(const [width,height] of [[320,568],[375,667],[667,331],[844,390],[1180,820]]) {
    await p.setViewportSize({width,height})
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await p.locator('select').first().selectOption('1')
  assert.equal(await p.locator('#g1 nav').evaluate(e=>getComputedStyle(e).position),'sticky')
  const cat=p.locator('#g1 .tile').first()
  await cat.tap()
  await p.locator('article.audio .tile').last().tap()
  await p.locator('#copy').tap()
  assert.equal(await p.evaluate(()=>window.copied),rows[3].number+', '+rows.at(-1).number)
  await cat.tap()
  assert.equal(await p.inputValue('#numbers'),String(rows.at(-1).number))
  const samples = new Map(rows.filter(r=>r.seconds).map(r=>[r.ambience || r.file,r]))
  let n=0
  for (const r of samples.values()) {
    const button=p.locator('#piece-'+r.number+' .play')
    await button.tap()
    await p.waitForFunction(n=>starts.length>n,n++)
    const [total,,offset,duration]=await p.evaluate(()=>starts.at(-1))
    assert.equal(offset,r.at)
    assert.equal(duration,r.seconds)
    assert(total>=offset+duration-.02,r.key)
  }
  assert.deepEqual(errors,[])
  console.log(rows.length,'IDs, sticky headings, five widths, selection, copy and',n,'audio previews')
} finally {
  if (errors.length) console.error(errors.slice(0,5))
  await l.end()
}
