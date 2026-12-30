// Fetch the same PNGs and audio files as the game. Sound only loads on Play.
const asset = name => '../../stack/' + name
async function sheet(name) {
  const image = new Image()
  image.src = asset('art/' + name + '.png')
  await image.decode()
  return image
}
const [paper, loading] = await Promise.all([sheet('atlas'), sheet('loading')])
const closeup = {on:false} // Weather uses the wide camera.
const $ = sel => document.querySelector(sel)
const element = (tag, parent, cls, text) => {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text) node.textContent = text
  parent.append(node)
  return node
}
const stamp = (ctx, k, x, y) => {
  const [u,v,w,h,ox,oy] = atlas[k]
  ctx.drawImage(paper,u,v,w,h,Math.round(x)-ox,Math.round(y)-oy,w,h)
}
const logo = $('#logo').getContext('2d')
stamp(logo,'fox0/stand0',42,66)
const valid = new Set(rows.flatMap(r => [r.id, ...(r.parts ?? []).map(p => p.id)]))
$('#total').textContent = valid.size.toLocaleString('en') + ' pieces'

const storage = 'stack-shack-pieces-v1'
const picks = new Set(), copy = $('#copy'), output = $('#numbers'), count = $('#count')
try {
  for (const id of JSON.parse(localStorage.getItem(storage) || '[]')) if (valid.has(id)) picks.add(id)
} catch {}
let restoreText
function updateTray() {
  clearTimeout(restoreText)
  const list = [...picks]
  output.value = list.join(', ')
  output.scrollLeft = output.scrollWidth
  count.textContent = list.length ? list.length + ' selected' : 'Tap a piece to mark it'
  copy.textContent = 'Copy'
  copy.disabled = !list.length
  try { localStorage.setItem(storage, JSON.stringify(list)) } catch {}
}
copy.onclick = async () => {
  let ok = false
  try {
    await navigator.clipboard.writeText(output.value)
    ok = true
  } catch {
    output.focus({preventScroll:true})
    output.select()
    output.setSelectionRange(0, output.value.length)
    try { ok = document.execCommand('copy') } catch {}
    if (ok) output.blur()
  }
  if (ok) copy.textContent = 'Copied'
  else count.textContent = 'Hold to copy numbers'
  restoreText = setTimeout(updateTray, 2500)
}
updateTray()

// Decode the shared sound strip once. A song is decoded only on demand.
// Switching rows stops the old source, including a pending decode.
let player, strip, current
async function decode(name) {
  const response = await fetch(asset(name))
  if (!response.ok) throw Error('Missing audio ' + name)
  return player.decodeAudioData(await response.arrayBuffer())
}
function stop() {
  if (!current) return
  const {button,source} = current
  current = null
  button.textContent = 'Play'
  button.setAttribute('aria-pressed','false')
  if (source) { source.onended = null; source.stop(); source.disconnect() }
}
async function listen(r, button) {
  const again = current?.button === button
  stop()
  if (again) return
  const request = current = {button}
  button.textContent = 'Stop'
  button.setAttribute('aria-pressed','true')
  try {
    player ??= new (window.AudioContext || window.webkitAudioContext)()
    await player.resume()
    if (current !== request) return
    if (!r.song && !strip) strip = decode('sounds/effects.wav').catch(e => { strip = null; throw e })
    const buffer = await (r.song ? decode('music/' + r.song) : strip)
    if (current !== request) return
    const source = request.source = player.createBufferSource()
    source.buffer = buffer
    source.connect(player.destination)
    source.onended = () => { if (current === request) stop() }
    if (r.song) source.start()
    else {
      const [offset, length] = sounds[r.effectName]
      source.start(0, offset, length)
    }
  } catch {
    if (current === request) { stop(); button.textContent = 'Retry' }
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })

// Use the actual painters for the walk, lanterns, weather and eight skies.
function makeStage(normals) {
  const screen = document.createElement('canvas')
  screen.width = 640
  screen.height = 427
  const gl = screen.getContext('webgl2',{alpha:false,depth:false,antialias:false})
  let paint
  if (gl && normals) {
    const init = () => { paint = makeRenderer(gl,paper,normals) }
    try { init() } catch { paint = null }
    screen.onwebglcontextlost = e => { e.preventDefault(); paint = null }
    screen.onwebglcontextrestored = init
  }
  const f=makePicture(), place=makePlace(f), sky=f.sky=makeDay()
  const cast=makeCast(f,place,null,null), weather=makeWeather(f,place,sky,{play(){}})
  const s=newKitchen(), neck=s.tortoise
  let lastRain=0
  return function preview(r,ctx,t) {
    const key = r.scene, rain = key==='rain', wind = key==='wind'||rain, night = key==='lights'||key==='supper'
    f.begin(640,427,0)
    f.red = 0
    f.time = t
    sky.paint(r.hour ?? (night ? 5 : key==='walk'?1:2))
    sky.storm = sky.flash = 0
    s.tick = Math.round(t*second)
    s.day = rain ? 3 : 1
    s.clock = 20*second
    s.wind = wind ? 140*Math.sin(t*1.7) : 0
    Object.assign(place,{lift:0,travel:t*stroll,gait:t,speed:1,wind:s.wind/150,wheel:t*9+(wind?12*t:0)})
    Object.assign(neck,{at:'walk',need:130})
    if (rain) {
      sky.storm = 1
      weather.update(s, Math.min(.1,t-lastRain),0)
      lastRain = t
    }
    place.behind(t)
    if (key==='walk'||key==='supper') {
      if (night) {
        const cycle = t%11
        neck.at = cycle<5?'stop':cycle<7?'hungry':cycle<9?'happy':'cross'
        neck.since = s.tick-Math.round((cycle%11-(cycle<5?0:cycle<7?5:cycle<9?7:9))*second)
        place.speed = 0
      } else place.lift = Math.round(1.3*Math.abs(Math.sin(Math.PI*t)))
      place.below(s,t,()=>cast.head(s,t))
    } else if (['lights','awning','rain','wind'].includes(key)) {
      place.shack(s,t)
      place.roof(t)
      if (rain) weather.draw()
    }
    if (paint) {
      paint(f)
      const [x,y,w,h] = r.crop
      ctx.drawImage(screen,x,y,w,h,0,0,w,h)
    } else drawFlat(f,ctx,r.crop)
  }
}

// A phone without WebGL can still inspect the drawings, poses and palettes.
function drawFlat(f,ctx,[left,top]) {
  const grad=ctx.createLinearGradient(0,-top,0,226-top)
  const colors=f.sky.colors
  for(let i=0;i<4;i++) grad.addColorStop(i/3,'rgb('+Array.from(colors.slice(i*3,i*3+3),v=>Math.round(255*v)).join(',')+')')
  ctx.fillStyle=grad
  ctx.fillRect(0,0,640,427)
  const a=f.sprites
  for(const run of f.runs) if (run.type==='sprite') for(let j=0;j<run.count;j++) {
    const i=(run.first+j)*16, x=a[i]-left, y=a[i+1]-top, w=a[i+6], h=a[i+7]
    const pad=a[i+9], kind=a[i+8]
    ctx.drawImage(paper,a[i+4],a[i+5],w,h,x+(kind===1?pad+a[i+10]:0),y+(kind===2?pad:0),w,h)
  }
  const d=f.air
  for(let j=0;j<f.airCount;j++) {
    const i=j*12
    ctx.fillStyle='rgba(201,221,255,'+d[i+7]+')'
    ctx.fillRect(d[i]-left,d[i+1]-top,d[i+2],d[i+3])
  }
}

function bounds(r) {
  if (r.scene) return r.crop.slice(2)
  if (r.loading) return [72,70]
  if (r.burger) return [180,202]
  if (r.gift) return [106,110]
  if (r.ticket) return [94,160]
  if (r.grill) return [146,201]
  if (r.spin) return [74,114]
  if (r.plate || r.splat) return [76,80]
  const frames = r.frames.map(k => atlas[k])
  const max = fn => Math.max(...frames.map(fn))
  const ox = max(a => a[4]), oy = max(a => a[5])
  const spare = r.gauge ? 5 : r.jump ? 104 : r.drop || r.crumb ? 28 : r.mood || r.roll ? 16 : r.load ? 14 : r.medal ? 24 : 0
  const width = Math.max(32, ox + max(a => a[2]-a[4]) + (r.drift || r.crumb ? 32 : r.load ? 22 : 10))
  const height = Math.max(30, oy + max(a => a[3]-a[5]) + spare + 10)
  r.x = ox + Math.floor((width - ox - max(a => a[2]-a[4])) / 2)
  r.y = oy + spare + Math.floor((height - spare - oy - max(a => a[3]-a[5])) / 2)
  return [width,height]
}

// The same heights and landing bounce as the burger on the counter.
function burgerPreview(ctx, frames, t) {
  const phase = (t + 2.85) % 5.3
  let y = 183 - 204 * smooth(4.7, 5.3, phase)
  stamp(ctx, frames[0], 91, 195)
  const dip = 5 * (1 - smooth(0, .29, phase % .5)) * Math.cos(21 * (phase % .5))
  for (const [i, key] of frames.slice(1).entries()) {
    const since = phase - i * .5
    if (since < 0) break
    const u = Math.min(1, since / .4)
    stamp(ctx, key, 91 + (key === 'big/cheese' ? 0 : (i % 3 - 1) * 2), y - Math.min(70, y - atlas[key][5] - 3) * (1 - u * u) + (phase < 3.5 ? dip : 0))
    y -= 3 * foodHeight[foodNames.indexOf(key.replace('big/', 'food/'))]
  }
}

// The spatula turns the patty edge-on halfway through its 76-pixel arc.
function grillPreview(ctx, frames, t) {
  const [stove,raw,done,track,needle] = frames
  const side = sideTicks(morning,RAW) * .68 / second
  const phase = (t + side - 1) % (2 * side)
  const u = clamp((phase - side) / .52,0,1)
  const x = 73 + Math.round(11 * Math.sin(u * 2 * Math.PI))
  const y = 122 - Math.round(76 * 4 * u * (1-u))
  const [ax,ay,w,h,ox,oy] = atlas[u > .5 ? done : raw]
  const high = Math.round(h * Math.max(.12, Math.abs(Math.cos(u * Math.PI))))
  stamp(ctx,stove,73,172)
  ctx.drawImage(paper,ax,ay,w,h,x-ox,y-oy+Math.round((h-high)/2),w,high)
  stamp(ctx,track,73,184)
  stamp(ctx,needle,31+84*.68*(phase % side)/side,178)
  for (const sign of [-1,1]) {
    const i = Math.floor(t*12 + (sign+1)*2.5) % 10
    if (i < 6) stamp(ctx,'ui/steam'+i,73+sign*22+6*Math.sin(t*3+sign),y-26)
  }
}

const gifts = makePicture(), giftCast = makeCast(gifts), morning = newKitchen()
function giftPreview(ctx, kind, t) {
  gifts.begin(106,110,0)
  gifts.onGlass()
  Object.assign(morning.gifts[0], {kind,x:53,y:84})
  giftCast.gifts(morning,t)
  const a = gifts.sprites
  for (let i=0; i<gifts.count*16; i+=16) {
    ctx.globalAlpha = 1 - a[i + 15]
    ctx.drawImage(paper,a[i+4],a[i+5],a[i+6],a[i+7],a[i],a[i+1],a[i+2],a[i+3])
  }
  ctx.globalAlpha = 1
}

let stageView, preparing
function scenePreview(r,ctx,t) {
  if (stageView) return stageView(r,ctx,t)
  preparing ??= sheet('relief').catch(() => null).then(normals => { stageView = makeStage(normals) })
}

function drawPiece(r,ctx,t) {
  ctx.clearRect(0,0,r.w,r.h)
  if (r.scene) return scenePreview(r,ctx,t)
  if (r.gift) return giftPreview(ctx,r.gift,t)
  if (r.grill) return grillPreview(ctx,r.frames,t)
  if (r.burger) return burgerPreview(ctx,r.frames,t)
  if (r.loading) return ctx.drawImage(loading,Math.floor(t*6)%9*72,0,72,70,0,0,72,70)
  const frames = r.frames, first = frames[0], cycle = t % 1
  if (r.gauge) {
    const unit = r.scale === 2 ? 2 : 1
    stamp(ctx,first,r.x,r.y)
    stamp(ctx,frames[1],r.x + unit * (42 * (t % 4) / 4 - 21),r.y - 4 * unit)
    return
  }
  if (r.ticket) {
    const h = 86 + Math.round(55 * (.5 + .5 * Math.sin(t * 1.7)))
    const [top, row, end] = frames
    stamp(ctx,top,5,5)
    const [x,y,w] = atlas[row]
    ctx.drawImage(paper,x,y,w,1,5,29,w,h-34)
    stamp(ctx,end,5,h-5)
    return
  }
  if (r.plate) {
    stamp(ctx,'food/plate',38,59)
    stamp(ctx,first,38,54)
    return
  }
  if (r.spin) {
    const u = t % 1.1 / 1.1, i = Math.round(u * 16) % 16
    const k = frames[i], a = atlas[k]
    stamp(ctx,k,37,82 - 46 * 4*u*(1-u) + (i ? 0 : Math.floor(a[3]/2)))
    return
  }
  if (r.splat) {
    const u = t % 1.4
    if (u < .36) stamp(ctx, first,38,16+420*u*u)
    else stamp(ctx,frames[1],38,68)
    return
  }
  if (r.travel) {
    const [u,v,w,h] = atlas[first], shift = Math.floor(t*r.travel)%w
    for (const x of [shift-w,shift,shift+w]) ctx.drawImage(paper,u,v,w,h,x,5,w,h)
    return
  }
  let x = r.x, y = r.y, i = r.fps ? Math.floor(t*r.fps)%frames.length : 0
  if (r.jump) {
    const u = clamp((t % 1.28 - .11) / .89, 0, 1)
    y -= 98 * 4 * u * (1-u)
    i = u === 0 || u === 1 ? 0 : u < .36 ? 1 : u < .58 ? 2 : 3
  }
  if (r.flip) {
    const u = t % 1.2
    i = u < .12 ? 0 : u < .37 ? 1 : u < .58 ? 2 : 3
  }
  if (r.medal) y -= 24 * (1 - Math.min(1, t % 2 / .2)) ** 2
  if (r.mood) {
    const beat = t % 1.6
    i = r.mood === 'chew' ? Math.floor(t*7)%2 : r.mood === 'blink' ? +(beat>.15) : r.mood === 'wait' ? +(t%3.4<.14) : +(beat>1.1)
    if (r.mood === 'hop') y -= 15 * Math.abs(Math.sin(t*4))
    if (r.mood === 'cross' || r.mood === 'storm') x += 2 * Math.sin(t*32)
    else y += Math.sin(t*4)
  }
  if (r.swing) x += 1.5 * Math.sin(t*1.9)
  if (r.bob) y += 2 * Math.sin(t*3)
  if (r.drift) x += 14 * Math.sin(t*.25)
  if (r.roll) y -= 15 * Math.abs(Math.sin(t*5))
  if (r.effect && first !== 'ui/flame0') i = Math.min(frames.length-1, Math.floor(cycle*r.fps))
  if (r.drop) y -= 24 * (1-cycle*cycle)
  if (r.crumb) { x += 24*(cycle-.5); y -= 24*4*cycle*(1-cycle) }
  stamp(ctx,frames[i],x,y)
  if (r.load) {
    const lift = r.jump ? [-5,11,11,9][i] : i%4 === 1 ? 1 : 0
    stamp(ctx,'food/heel',x+2,y-49-lift)
  }
}

// Only visible surfaces own a drawing buffer. Hundreds of offscreen
// canvases quickly exhaust Safari's canvas memory on older phones.
const visible = new Set()
let scheduled = 0
function schedule() {
  if (!scheduled) scheduled = requestAnimationFrame(renderPieces)
}
// On phones the wide scenes travel through the frame at native scale.
// A finger can take over at any point, without moving the page sideways.
function position(box) {
  const r = box.firstChild.piece
  const w = box.clientWidth
  if (!w || w === r.boxWidth) return
  r.boxWidth = w
  r.span = Math.max(0, r.scale * r.w - w)
  box.classList.toggle('wide', r.span > 0)
  box.scrollLeft = Math.round(r.scale * (r.focus ?? r.w/2) - w/2)
  r.offset = box.scrollLeft
  r.panStart = null
}
const sizes = new ResizeObserver(entries => {
  for (const {target} of entries) position(target)
})
const observer = new IntersectionObserver(changes => {
  for (const {target:surface, isIntersecting, intersectionRect} of changes) {
    const r = surface.piece
    if (!isIntersecting || !intersectionRect.width || !intersectionRect.height) {
      visible.delete(r)
      sizes.unobserve(surface.parentElement)
      if (r.ctx) {
        const canvas = r.ctx.canvas
        canvas.width = canvas.height = 1
        canvas.remove()
        r.ctx = null
      }
      continue
    }
    if (r.ctx) continue
    const canvas = element('canvas',surface)
    canvas.width = r.w
    canvas.height = r.h
    r.ctx = canvas.getContext('2d')
    r.ctx.imageSmoothingEnabled = false
    const box = surface.parentElement
    position(box)
    sizes.observe(box)
    r.last = -1
    visible.add(r)
  }
  if (visible.size) schedule()
}, {rootMargin:'0px 0px -68px 0px', threshold:[0,.001]})

function renderPieces(ms) {
  scheduled = 0
  let running = false, scene
  for (const r of visible) {
    if (r.span > 48 && r.pan && !r.touched) {
      r.panStart ??= ms
      const phase = (r.offset + Math.max(0, ms - r.panStart - 1200) * .048) % (2 * r.span)
      r.ctx.canvas.parentElement.parentElement.scrollLeft = Math.round(r.span - Math.abs(phase - r.span))
      running = true
    }
    if (!r.animated && r.last >= 0) continue
    if (r.animated) running = true
    if (r.last >= 0 && ms-r.last < r.interval) continue
    if (r.scene) {
      if (!scene || r.last < scene.last) scene = r
      continue
    }
    r.last = ms
    r.start ??= ms
    drawPiece(r,r.ctx,(ms - r.start)/1000)
  }
  // One WebGL context shared by all landscapes, oldest frame first.
  if (scene) {
    scene.last = ms
    drawPiece(scene,scene.ctx,ms/1000)
  }
  if (running) schedule()
}

let scarf = 0
const scarves = ['Red','Green','Blue'], cloth = ['#ff5142','#69ca41','#378aff']
function switchScarf() {
  for (const button of document.querySelectorAll('.scarf')) {
    button.textContent = scarves[scarf]
    button.setAttribute('aria-label', scarves[scarf] + ' scarf. Switch scarf')
    button.style.setProperty('--swatch', cloth[scarf])
  }
  for (const card of document.querySelectorAll('[data-scarf]')) card.hidden = Number(card.dataset.scarf) !== scarf
}

function pieceCard(grid,r) {
  const sound = r.effectName || r.song
  const card = element('article',grid,sound ? 'audio' : '')
  card.dataset.id = r.id
  if (r.scarf != null) card.dataset.scarf = r.scarf
  const tile = element('button',card,'tile')
  if (!sound) {
    const box = element('span',tile,'frame')
    const surface = element('span',box,'surface')
    const [w,h] = bounds(r)
    r.w = w
    r.h = h
    r.scale ??= 4
    r.animated = r.scene || r.frames.length > 1 || r.loading || r.bob || r.crumb || r.drop || r.roll || r.swing || r.travel || r.drift || r.gift || r.medal
    r.interval = r.scene ? (r.hour != null ? 220 : 65) : r.grill || r.burger || r.jump || r.spin || r.splat || r.crumb || r.mood || r.medal ? 16 : r.fps || r.drop || r.roll ? 32 : 60
    surface.piece = r
    surface.style.width = w * r.scale + 'px'
    surface.style.height = h * r.scale + 'px'
    if (r.burger) card.classList.add('burger')
    r.pan = r.scene || r.w > 400
    if (r.pan) box.onpointerdown = () => { r.touched = true }
    if (w * r.scale > 430 || r.scene || r.gauge || (w * r.scale > (widths[r.group] ?? 160) + 32 && !r.burger)) card.style.gridColumn = '1 / -1'
    observer.observe(surface)
  }
  const caption = element('span',tile,'label')
  element('span',caption,'code','#' + r.id)
  element('span',caption,'name',r.name)
  function mark() {
    const on = picks.has(r.id)
    card.classList.toggle('selected',on)
    tile.setAttribute('aria-pressed',String(on))
  }
  mark()
  tile.onclick = () => {
    if (picks.has(r.id)) picks.delete(r.id)
    else picks.add(r.id)
    mark()
    const details = grid.closest('details')
    if (details) details.classList.toggle('marked', !!grid.querySelector('.selected'))
    updateTray()
  }
  if (sound) {
    const play = element('button',card,'play','Play')
    play.setAttribute('aria-pressed','false')
    play.setAttribute('aria-label','Play ' + r.group + ' ' + r.name)
    play.onclick = () => listen(r,play)
  }
  if (r.parts) {
    const details = element('details',card)
    const n = r.parts.length
    element('summary',details,'',n + (n === 1 ? ' frame' : ' frames'))
    details.classList.toggle('marked', r.parts.some(p => picks.has(p.id)))
    details.ontoggle = () => {
      if (!details.open || details.querySelector('.parts')) return
      const parts = element('div',details,'parts')
      for (const p of r.parts) pieceCard(parts,p)
    }
  }
}

const groups = [...new Set(rows.map(r => r.group))]
const widths = {'Big foods':364,'Your fox':298, Guests:300, Kitchen:250, Tortoise:300,
  'Shack & lamps':210, Presents:306, Desert:208, Sky:250, 'Small foods':276, 'Small foxes':304,
  'Small guests':300, 'Buttons & type':210, Sounds:255, Music:255}
for (const [index, group] of groups.entries()) {
  const section = element('section',$('main'))
  section.id = 'group-' + index
  const nav = element('nav',section)
  element('h2',nav,'',group)
  if (group === 'Your fox' || group === 'Small foxes') {
    const change = element('button',nav,'scarf')
    change.onclick = () => { scarf = (scarf + 1) % 3; switchScarf() }
  }
  const jump = element('label',nav,'jump','Jump to')
  const select = element('select',jump)
  select.setAttribute('aria-label','Jump to section')
  for (const [j,title] of groups.entries()) select.add(new Option(title,j,false,j === index))
  select.onchange = () => {
    const dest = document.getElementById('group-' + select.value)
    select.value = index
    dest.scrollIntoView()
  }
  const grid = element('div',section,'grid')
  if (widths[group]) grid.style.setProperty('--width', widths[group] + 'px')
  for (const r of rows) if (r.group === group) pieceCard(grid,r)
}
switchScarf()
