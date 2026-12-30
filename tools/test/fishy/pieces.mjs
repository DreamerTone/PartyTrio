// Run after tools/overview/fishy.mjs and tools/overview/fishy.py.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { open } from './lab.mjs'
const ids = JSON.parse(readFileSync(new URL('../../overview/fishy-ids.json',import.meta.url)))
const l = await open(process.env.WEBKIT?9880:9881), errors=[]
try {
  // A fresh page uses the system animation clock.
  const p = await l.b.newPage({viewport:{width:1180,height:820},hasTouch:true})
  p.on('pageerror', e => errors.push(e.message))
  p.on('console', m => { if (m.type()==='error') errors.push(m.text()) })
  p.on('response', r=>{ if (!r.ok()) errors.push(r.status()+' '+r.url()) })
  await p.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage
    window.paints = {}
    CanvasRenderingContext2D.prototype.drawImage = function(...args) {
      if (this.canvas.parentNode?.classList.contains('scene')) {
        const id = this.canvas.closest('article').id
        paints[id]=(paints[id]||0)+1
      }
      return draw.apply(this,args)
    }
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
  assert.equal(new Set(rows.map(r=>r.number)).size,rows.length)
  assert.deepEqual(rows.slice(0,3).map(r=>r.scene),['alley','river','catfish'])
  const crops = new Set()
  const crop = ({file,x,y,w,h})=>[file,x,y,w,h].join(':')
  for(const r of rows) {
    assert.equal(ids[r.number-1],r.key)
    assert(r.name && !/back\d|front\d|\//.test(r.name),r.key)
    if (r.x!=null) crops.add(crop(r))
    for (const c of r.layers||[]) {
      assert(c.dx>=0 && c.dy>=0 && c.dx+c.w<=r.w && c.dy+c.h<=r.h,r.key)
      if (c.frame!=null) assert(r.poses.includes(c.frame),r.key)
      crops.add(crop(c))
    }
  }
  for (const book of ['alley','river','catfish','world','common','letters','soft']) {
    const dir = book==='soft'?'art':'pix'
    const {pieces} = JSON.parse(readFileSync(new URL('../../../fishy/'+dir+'/'+book+'.json',import.meta.url)))
    for (const [key,sizes] of Object.entries(pieces)) {
      const [sheet,x,y,w,h] = book==='soft'?sizes:sizes.sort((a,b)=>b[5]-a[5])[0]
      const file = 'fishy/'+dir+'/'+book+'-'+sheet+'.webp'
      assert(crops.has(crop({file,x,y,w,h})),book+'/'+key)
    }
  }
  const strands = rows.filter(r=>r.key.includes('/willow/'))
  for (const r of strands) assert.equal(r.h,r.layers.reduce((n,p)=>n+p.h,0))
  assert.equal(strands.length,30)
  assert.deepEqual(rows.filter(r=>r.key.startsWith('catfish/fish/')).map(r=>r.layers.length),[2,2,2,2,2])
  const shots = process.env.SHOTS
  async function shot(name) {
    if (shots) await p.screenshot({path:shots+'/pieces-'+name+'.png'})
  }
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
    await shot(r.scene)
    const id = 'piece-'+r.number
    const before = await p.evaluate(()=>({...paints}))
    await p.waitForFunction(([id,n])=>paints[id]>n+1,[id,before[id]])
    const after = await p.evaluate(()=>({...paints}))
    for (const key in after) if (key!==id) assert.equal(after[key],before[key]||1,'Two tables moving')
  }
  async function see(key) {
    const r=rows.find(r=>r.key===key)
    const canvas = p.locator('#piece-'+r.number+' canvas')
    await canvas.evaluate(e=>e.scrollIntoView({block:'center'}))
    await p.waitForFunction(id=>document.querySelector(id).width>0,'#piece-'+r.number+' canvas')
    return canvas
  }
  for (const key of ['world/alley/walk/back1','world/alley/cast/cook','world/alley/cast/trade',
      'world/river/boat/0','world/river/koi/1','world/catfish/cast/0','world/catfish/fish','loading.webp']) {
    const canvas=await see(key)
    await canvas.evaluate(async e=>{
      const first=e.toDataURL()
      for (let i=0;i<40;i++) {
        await new Promise(resolve=>setTimeout(resolve,90))
        if (e.toDataURL()!==first) return
      }
      throw Error('No pose change for '+e.closest('article').id)
    })
    if (shots) await shot(key.replaceAll('/','-'))
  }
  if (shots) for (const key of ['world/river/hang/willow/0','world/river/table','catfish/fish/open','alley/ginger/calm','common/ui/green','common/thing/sardine']) {
    await see(key)
    await shot(key.replaceAll('/','-'))
  }
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>scrollTo(0,0))
  await p.waitForTimeout(350)
  await shot('phone')
  for (const key of ['world/alley/cast/cook','river/white/calm','common/ui/green']) {
    await see(key)
    await shot('phone-'+key.replaceAll('/','-'))
  }
  for(const [width,height] of [[390,844],[320,568],[375,667],[667,331],[844,390],[1180,820]]) {
    await p.setViewportSize({width,height})
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.frame canvas')].filter(e=>{
      const w=Number(e.style.aspectRatio.split('/')[0])
      return e.clientWidth>w && e.clientWidth%w!==0
    }).map(e=>e.closest('article').id)),[],width+'px fractional scale')
  }
  await p.locator('select').first().selectOption('1')
  assert.equal(await p.locator('#g1 nav').evaluate(e=>getComputedStyle(e).position),'sticky')
  const walker=p.locator('#g1 .tile').first()
  await walker.tap()
  await p.locator('article.audio .tile').last().tap()
  await p.locator('#copy').tap()
  assert.equal(await p.evaluate(()=>window.copied),[rows[3].number,rows.at(-1).number].sort((a,b)=>a-b).join(', '))
  await walker.tap()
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
  console.log(rows.length,'IDs, largest sizes, moving tables and poses, six widths, selection, copy and',n,'audio previews')
} finally {
  if (errors.length) console.error(errors.slice(0,5))
  await l.end()
}
