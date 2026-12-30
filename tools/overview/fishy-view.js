// Only visible tiles need their own drawing buffers.
const $ = s => document.querySelector(s)
function el(tag, parent, cls, text) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text) e.textContent = text
  parent.appendChild(e)
  return e
}
const cache = new Map()
function picture(file) {
  if (!cache.has(file)) {
    const img = new Image()
    img.src = '../../'+file
    cache.set(file,img.decode().then(()=>img))
  }
  return cache.get(file)
}
const logo = $('#logo')
logo.width = logo.height = 180
logo.getContext('2d').drawImage(await picture('fishy/art/icon-180.png'),0,0)
$('#total').textContent = rows.length+' pieces'
const marked = new Set(), numbers = $('#numbers'), copy = $('#copy')
function refresh() {
  numbers.value = [...marked].sort((a,b)=>a-b).join(', ')
  $('#count').textContent = marked.size ? marked.size+' selected' : 'Tap a piece to mark it'
  copy.disabled = !marked.size
  copy.textContent = 'Copy'
}
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(numbers.value)
    copy.textContent = 'Copied'
  } catch {
    numbers.focus()
    numbers.select()
    copy.textContent = document.execCommand('copy') ? 'Copied' : 'Select'
  }
}
let audio, active
const tracks = new Map()
function track(ctx,row) {
  const key = row.ambience || row.file
  if (!tracks.has(key)) tracks.set(key, row.ambience
    ? Promise.resolve().then(()=>atmosphere(ctx,row.ambience))
    : fetch('../../'+row.file).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)))
  return tracks.get(key)
}
function listen(row,button) {
  const last = active
  if (last) {
    last.source?.stop()
    last.button.textContent = 'Play'
    last.button.setAttribute('aria-pressed','false')
    active = null
    if (last.button===button) return
  }
  audio ??= new (window.AudioContext || window.webkitAudioContext)()
  audio.resume()
  const playing = active = {button}
  button.setAttribute('aria-pressed','true')
  button.textContent = 'Stop'
  track(audio,row).then(buffer => {
    if (playing!==active) return
    const source = playing.source = audio.createBufferSource()
    source.buffer = buffer
    source.connect(audio.destination)
    source.onended = () => {
      if (active===playing) { active=null; button.textContent='Play'; button.setAttribute('aria-pressed','false') }
    }
    source.start(0,row.at,row.seconds)
  }).catch(() => {
    tracks.delete(row.ambience||row.file)
    if (playing===active) { active=null; button.textContent='Retry'; button.setAttribute('aria-pressed','false') }
  })
}

// One WebGL renderer, three independent clocks. Each tile holds its last
// frame while another place is playing, even when both are on screen.
let renderer
const glass = [0,0,1536,1024]
async function setup(w,h) {
  const target = document.createElement('canvas')
  target.width = w
  target.height = h
  const gl = target.getContext('webgl2',{alpha:false,depth:false,antialias:false})
  if (!gl) throw Error('The live tables need WebGL 2')
  const paint = makePaint(gl)
  paint.resize(w,h,w,h)
  const pen = makePen(paint)
  pen.also = 'alley'
  for (const [book,art] of Object.entries(books)) {
    pen.add(['letters','soft'].includes(book)?'common':book,book==='soft'?'soft':'pix/'+book,art)
  }
  async function upload(book) {
    const prefix = book==='soft'?'art/':'pix/'
    const sheets = Array.from({length:books[book].sheets},(_,i)=>book+'-'+i)
    if (placeNames.includes(book) || book==='common') sheets.push(...sheets.map(k=>k+'-relief'))
    if (placeNames.includes(book)) sheets.push(book+'-wet')
    await Promise.all(sheets.map(async key=>{
      const wet = key.endsWith('-wet')
      const image = await picture('fishy/'+prefix+key+(wet?'.png':'.webp'))
      paint.addSheet(wet||book==='soft'?key:'pix/'+key,image,{pixels:book!=='soft'})
    }))
  }
  await Promise.all(['common','letters','soft','world'].map(upload))
  return {pen,paint,target,upload}
}
async function preparePlace(v) {
  const {scene,w,h} = v
  renderer ??= setup(w,h)
  const {pen,paint,target,upload} = await renderer
  await upload(scene)
  const s = newNight(41,[true,false,false],1+3*placeNames.indexOf(scene))
  const game = {s,seat:0,phase:'title'}, table = makeTable(pen,game)
  const air = table.air = makeAir(pen,table), world = makeWorld(pen,paint,game,table)
  const light = table.light = makeLight(table,air,world)
  table.seat = world.seat
  const ctx = v.canvas.getContext('2d')
  v.draw = seconds => {
    pen.place = scene
    table.update(s,seconds,glass[3])
    air.update(seconds)
    const [fx,fy] = table.front()
    world.update(seconds,glass,scene,s,false)
    light.update(seconds)
    table.shade = light.gone
    table.rock = world.rock
    table.under = world.under
    paint.begin(glass)
    paint.shed(light,table.clock)
    world.back(light.flash)
    table.draw(s)
    world.front()
    paint.light({bloom:.55,lens:glass,focus:{x:fx,y:fy-150,size:330,dark:table.dark},flash:[1,.95,.8,table.flash*.5]})
    paint.onGlass(glass)
    paint.finish()
    ctx.drawImage(target,0,0)
  }
  v.draw(0)
}
const byKey = new Map(rows.map(r=>[r.key,r]))
async function prepare(view) {
  const {row} = view
  if (row.scene) return preparePlace(view)
  const alternate = {calm:'blink',sell:'talk',talk:'sell'}[row.mood]
  if (alternate) view.alt = byKey.get(row.key.slice(0,row.key.lastIndexOf('/')+1)+alternate)
  const parts = row.layers || (view.alt?[row,view.alt]:[row])
  view.images = new Map(await Promise.all(parts.map(async p=>[p.file,await picture(p.file)])))
  view.animated = !!(view.alt || row.cat || row.strip || row.poses)
  if (visible.has(view)) show(view)
}
function show(v) {
  v.canvas.width=v.w
  v.canvas.height=v.h
  v.ctx=v.canvas.getContext('2d')
  v.ctx.imageSmoothingEnabled=false
  render(v,0)
}
function render(v,t) {
  const {row,ctx,w,h,images} = v
  ctx.clearRect(0,0,w,h)
  if (row.layers) {
    const frame = row.poses?.[Math.floor(t*row.fps)%row.poses.length]
    for (const p of row.layers) if (p.frame==null || p.frame===frame) {
      ctx.drawImage(images.get(p.file),p.x,p.y,p.w,p.h,p.dx,p.dy,p.w,p.h)
    }
    return
  }
  const alt = v.alt && (row.mood==='calm' ? t%3>2.87 : Math.sin(t*15+1)+Math.sin(t*9.7)<-.2)
  const r = alt?v.alt:row, width = r.w/(r.strip||1)
  const x = r.strip?Math.floor(t*8/1.3)%r.strip*width:r.x
  const rise = r.cat ? Math.round(1+Math.sin(t*1.9)+(r.mood==='win'?3*Math.abs(Math.sin(t*11)):0)) : 0
  ctx.drawImage(images.get(r.file),x,r.y||0,width,r.h,Math.round((w-width)/2),h-r.h-rise,width,r.h)
}
const views = new Map(), visible = new Set()
const observer = new IntersectionObserver(entries=>{
  for (const e of entries) {
    const v = views.get(e.target)
    if (!e.isIntersecting) {
      visible.delete(v)
      // iOS caps the combined backing stores of every canvas on the page.
      if (!v.scene && v.ctx) {
        v.canvas.width=v.canvas.height=0
        v.ctx=null
      }
      continue
    }
    visible.add(v)
    if (v.animated!=null && !v.ctx) show(v)
    v.loaded ??= prepare(v)
  }
})
const groups = [...new Set(rows.map(r=>r.group))]
for (const [i,group] of groups.entries()) {
  const section = el('section',$('main'))
  section.id = 'g'+i
  const nav = el('nav',section)
  el('h2',nav,null,group)
  const jump = el('label',nav,'jump','Jump')
  const select = el('select',jump)
  select.setAttribute('aria-label','Jump to group')
  groups.forEach((g,j)=>el('option',select,null,g).value=j)
  select.value=i
  select.onchange = () => { $('#g'+select.value).scrollIntoView(); select.value=i }
  const grid = el('div',section,'grid'+(group==='Places'?' places':''))
  grid.style.setProperty('--width',({Sounds:330,Songs:330,'Home and sharing':400,'Live light':400}[group]||174)+'px')
  for (const row of rows.filter(r=>r.group===group)) {
    const card = el('article',grid,row.seconds?'audio':'')
    card.id='piece-'+row.number
    const tile = el('button',card,'tile')
    tile.setAttribute('aria-pressed','false')
    tile.onclick = () => {
      const on = card.classList.toggle('selected')
      tile.setAttribute('aria-pressed',String(on))
      if (on) marked.add(row.number)
      else marked.delete(row.number)
      refresh()
    }
    if (!row.seconds) {
      const frame = el('span',tile,'frame'+(row.scene?' scene':''))
      // Large home-screen files can be discarded by Safari between visits.
      if (!row.scene && !row.strip && !row.layers && row.x==null) {
        const img = el('img',frame)
        img.loading='lazy'
        img.width=row.w
        img.height=row.h
        img.alt=''
        img.src='../../'+row.file
      } else {
        const canvas = el('canvas',frame)
        const w = row.w/(row.strip||1)+(row.cat?10:0)
        const h = row.h+(row.cat?10:0)
        canvas.width=row.scene?w:0
        canvas.height=row.scene?h:0
        // Draw every sprite at its native size. Enlarge in whole steps only.
        const scale = Math.max(1,Math.ceil(85/Math.max(w,h)))
        if (!row.scene) canvas.style.width=w*scale+'px'
        canvas.style.aspectRatio=w+'/'+h
        if (w>370) card.classList.add('wide')
        else if (w>170) card.classList.add('large')
        views.set(canvas,{row,w,h,canvas,scene:row.scene})
        observer.observe(canvas)
      }
    }
    const label = el('span',tile,'label')
    el('span',label,'code','#'+row.number)
    el('span',label,'name',row.name)
    if (row.seconds) {
      const b = el('button',card,'play','Play')
      b.setAttribute('aria-label','Play '+row.name)
      b.setAttribute('aria-pressed','false')
      b.onclick = () => listen(row,b)
    }
  }
}
const heading = $('nav'), tray = $('footer')
let lastFrame=0, current
function animate(ms) {
  requestAnimationFrame(animate)
  if (ms-lastFrame<32 || document.hidden) return
  const seconds = Math.min(.1,(ms-lastFrame)/1000)
  lastFrame=ms
  let best, closest=Infinity
  for (const v of visible) {
    if (v.draw) {
      const {top,bottom} = v.canvas.getBoundingClientRect()
      const start = Math.max(heading.getBoundingClientRect().bottom,0), end = tray.getBoundingClientRect().top
      const distance = Math.abs(top+bottom-start-end)
      if (bottom>start && top<end && distance<closest) {
        best=v
        closest=distance
      }
    }
    if (v.animated && v.ctx) render(v,ms/1000)
  }
  if (best) best.draw(best===current ? seconds : 0)
  current=best
}
refresh()
requestAnimationFrame(animate)
