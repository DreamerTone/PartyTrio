// node tools/test/pieces.mjs [out] after node stack/build.mjs.
// Reuse the local server and browser with a live animation clock.
import { lab } from './lab.mjs'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const read = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url)))
const ids = read('tools/overview/stack-ids.json')
const atlas = read('stack/art/atlas.json'), sounds = read('stack/sounds/effects.json')
const out = process.argv[2]
if (out) mkdirSync(out,{recursive:true})
const {b,p: game,end} = await lab({port:9858})
try {
  const p = await b.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors = [], files = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('request', q => files.push(q.url()))
  p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  await p.addInitScript(() => {
    window.plays = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.plays.push([this.buffer.duration,...args])
      return start.apply(this,args)
    }
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async s => { window.copied = s }}})
  })
  const snap = async name => {
    if (out) await p.screenshot({path:out + '/' + name + '.png'})
  }
  await p.goto(new URL('pieces/',game.url()).href)
  await p.waitForSelector('.burger canvas')
  const index = await p.evaluate(() => {
    const rows = [...document.querySelectorAll('.surface')].map(n => n.piece)
    const pieces = rows.flatMap(r => [r, ...(r.parts ?? [])])
    const singles = pieces.filter(r => r.frames.length === 1 || r.mood).map(r => r.frames[0])
    const numbers = [...document.querySelectorAll('article')].map(n => +n.dataset.id)
    return {singles,numbers:numbers.concat(rows.flatMap(r => (r.parts ?? []).map(x => x.id)))}
  })
  assert.deepEqual(index.singles.sort(),Object.keys(atlas).sort())
  assert.equal(index.numbers.length,new Set(index.numbers).size)
  assert(index.numbers.every(id => ids[id-1]))
  console.log(index.singles.length, 'individual drawings,', index.numbers.length, 'unique numbers')
  const section = i => p.locator('#group-' + i)
  const jump = async i => {
    await p.evaluate(i => document.getElementById('group-' + i).scrollIntoView(),i)
    await p.waitForTimeout(250)
  }
  const tile = id => p.locator('article[data-id="' + id + '"] > .tile')
  const number = key => ids.indexOf(key) + 1
  const burger = number('scene/burger'), red = number('mid/fox0/stand'), green = number('mid/fox1/stand')
  await snap('foods')
  await tile(burger).tap()
  await tile(burger).tap()
  assert(await p.locator('#copy').isDisabled())
  await tile(burger).tap()
  // The onion used to have a transparent notch just inside the right edge.
  const onion = tile(number('big/onion'))
  await onion.evaluate(el => el.scrollIntoView({block:'center'}))
  const slice = onion.locator('canvas')
  await slice.waitFor()
  await p.waitForFunction(el => el.parentNode?.piece.last >= 0, await slice.elementHandle())
  assert(await slice.evaluate(c => {
    const {width:w,height:h} = c
    const data = c.getContext('2d').getImageData(0,0,w,h).data
    for (let y = 0; y < h; y++) {
      let last = -1
      for (let x = 0; x < w; x++) if (data[(y*w+x)*4+3]) {
        if (last >= 0 && x !== last+1) return false
        last = x
      }
    }
    return data[(Math.floor(h/2)*w+Math.floor(w/2))*4+3] === 255
  }), 'Onion must be solid through the edges')
  await snap('onion')
  await section(0).locator('select').selectOption('1')
  await tile(red).tap()
  await section(1).locator('.scarf').tap()
  assert(await tile(red).isHidden())
  assert.equal(await tile(green).getAttribute('aria-pressed'),'false')
  await tile(green).tap()
  await section(1).locator('article[data-scarf="1"] summary').first().tap()
  const pose = number('frame/mid/fox1/stand0')
  await tile(pose).tap()
  await snap('scarf')
  await section(1).locator('.scarf').tap()
  assert(await tile(number('mid/fox2/stand')).isVisible())
  assert.equal(await section(11).locator('.scarf').textContent(),'Blue')
  await section(1).locator('.scarf').tap()
  assert.equal(await tile(red).getAttribute('aria-pressed'),'true')
  const list = [burger,red,green,pose]
  await p.locator('#copy').tap()
  assert.equal(await p.evaluate(() => window.copied),list.join(', '))
  await p.reload()
  await p.waitForSelector('.surface canvas')
  assert.equal(await p.locator('#numbers').inputValue(),list.join(', '))
  for (const width of [320,375,390,667,844,1180]) {
    await p.setViewportSize({width,height:width===1180 ? 820 : 800})
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),'Overflow at ' + width)
  }
  await jump(0)
  await snap('tablet')
  await p.setViewportSize({width:390,height:844})
  for (let i = 2; i < 15; i++) {
    await jump(i)
    await section(i).locator('canvas').first().waitFor({state:'attached'})
    // The landscapes share one renderer and paint one card per frame.
    await p.waitForFunction(i => {
      const canvases = [...document.querySelectorAll('#group-' + i + ' .surface canvas')]
      return canvases.length && canvases.every(c => c.parentNode.piece.last >= 0)
    }, i)
    assert(await p.locator('.surface canvas').count() < 24)
    if (i === 4) await p.waitForTimeout(1200)
    await snap('group-' + i)
  }
  assert(!files.some(k => k.endsWith('.wav') || k.endsWith('.mp3')))
  assert.deepEqual(await p.evaluate(() => plays),[])
  await jump(15)
  await p.waitForFunction(() => !document.querySelector('.surface canvas'))
  const play = async (key,n) => {
    await tile(number(key)).locator('..').locator('.play').tap()
    await p.waitForFunction(i => plays.length > i, n, {timeout:10000})
    return p.evaluate(() => plays.at(-1))
  }
  assert.equal(await section(15).locator('.play').count(),Object.keys(sounds).length)
  assert.deepEqual((await play('sound/grab',0)).slice(2),sounds.grab.slice(0,2))
  assert.deepEqual((await play('sound/coin',1)).slice(2),sounds.coin.slice(0,2))
  for (const [i,name] of ['day','night','storm'].entries()) {
    assert((await play('music/' + name,2+i))[0] > 60)
    assert.equal(await p.locator('.play[aria-pressed=true]').count(),1)
  }
  await section(16).locator('.play').last().tap()
  assert.equal(await p.locator('.play[aria-pressed=true]').count(),0)
  await snap('music')
  assert(files.every(url => new URL(url).origin === new URL(game.url()).origin))
  assert.deepEqual(errors,[])
  console.log('Scarf, individual frames, copy, reload, sizes, on-screen canvases, sounds and music passed')
} finally { await end() }
