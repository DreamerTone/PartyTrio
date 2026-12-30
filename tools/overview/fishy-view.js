// Large drawings keep their full pixels. Scroll the frame on a small phone.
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
logo.width = logo.height = 68
logo.getContext('2d').drawImage(await picture('fishy/art/icon-180.png'),0,0,68,68)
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
  const key = row.ambience || row.file
  if (!tracks.has(key)) tracks.set(key, row.ambience
    ? Promise.resolve().then(()=>atmosphere(audio,row.ambience))
    : fetch('../../'+row.file).then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)))
  tracks.get(key).then(buffer => {
    if (playing!==active) return
    const source = playing.source = audio.createBufferSource()
    source.buffer = buffer
    source.connect(audio.destination)
    source.onended = () => {
      if (active===playing) { active=null; button.textContent='Play'; button.setAttribute('aria-pressed','false') }
    }
    source.start(0,row.at,row.seconds)
  }).catch(() => {
    tracks.delete(key)
    if (playing===active) { active=null; button.textContent='Retry'; button.setAttribute('aria-pressed','false') }
  })
}

// Use the game's own water, rain, lamps, table and poses. Upload only the
// current place to one shared WebGL canvas, including its movement mask.
let renderer, current
function paintPlaceInit() {
  if (!renderer) {
    const target = document.createElement('canvas')
    target.width = 1536
    target.height = 1024
    const gl = target.getContext('webgl2',{alpha:false,depth:false,antialias:false})
    if (!gl) return
    const paint = makePaint(gl)
    paint.resize(1536,1024)
    renderer = {paint,target}
  }
}
function paintPlace(view,t) {
  const {paint,target} = renderer
  if (view!==current) {
    if (current) for (const k of current.files.keys()) paint.dropSheet(k)
    for (const [k,img] of view.files) paint.addSheet(k,img)
    current = view
  }
  const {scene,table,state,ctx} = view, dt = Math.min(.1,t-(view.last??t))
  view.last = t
  table.update(state,dt)
  table.air.update(dt)
  const light = table.light
  light.update(dt,scene,false)
  paint.begin([0,0,1536,1024])
  paint.shed(light)
  paint.plate({plate:scene,life:scene+'-life'},{time:t,rain:tables[scene].rain,breath:scene==='catfish'?1:0,wind:light.wind,mist:light.mist,haze:light.haze,cam:light.cam})
  table.draw(state)
  paint.light({bloom:1,focus:{x:768,y:512,size:330,dark:0},flash:[1,1,1,0]})
  ctx.drawImage(target,0,0)
}
async function preparePlace(view) {
  const {scene,ctx} = view
  const book = await (await fetch('../../fishy/art/'+scene+'.json')).json()
  const soft = await (await fetch('../../fishy/art/soft.json')).json()
  const keys = [scene,scene+'-life',scene+'-depth','soft-0',...Array.from({length:book.sheets},(_,i)=>[scene+'-cats-'+i,scene+'-cats-'+i+'-relief']).flat()]
  const files = new Map(await Promise.all(keys.map(async k=>[k,await picture('fishy/art/'+k+(k.endsWith('-life')?'.png':'.webp'))])))
  ctx.drawImage(files.get(scene),0,0)
  if (!renderer) paintPlaceInit()
  if (!renderer) return
  const pen = makePen(renderer.paint)
  pen.add(scene,scene+'-cats',book)
  pen.add('common','soft',soft)
  pen.place = scene
  const state = newNight(41,[true,false,false],1+3*placeNames.indexOf(scene)), table = makeTable(pen,{s:state,seat:0,phase:'title'})
  table.air = makeAir(pen,table)
  table.light = makeLight(table,table.air)
  Object.assign(view,{files,state,table})
}
const byKey = new Map(rows.map(r=>[r.key,r]))
async function prepare(view) {
  const {row} = view
  if (row.scene) {
    view.ctx = view.canvas.getContext('2d')
    return preparePlace(view)
  }
  const alternate = {calm:'blink',sell:'talk',talk:'sell'}[row.mood]
  if (alternate) view.alt = byKey.get(row.key.slice(0,row.key.lastIndexOf('/')+1)+alternate)
  view.image = await picture(row.file)
  if (view.alt) view.second = await picture(view.alt.file)
  if (row.fish) view.base = await picture('fishy/art/catfish.webp')
  if (visible.has(view)) show(view)
  view.animated = !!(view.alt || row.cat || row.strip)
}
function show(v) {
  v.canvas.width=v.w
  v.canvas.height=v.h
  v.ctx=v.canvas.getContext('2d')
  render(v,0)
}
function render(v,t) {
  const {row,ctx,w,h} = v
  const alt = v.alt && (row.mood==='calm' ? t%3>2.87 : Math.sin(t*15+1)+Math.sin(t*9.7)<-.2)
  const r = alt?v.alt:row, img = alt?v.second:v.image, width = r.w/(r.strip||1)
  const sy = r.cat?1+.007*Math.sin(t*1.9)+(r.mood==='win'?.018*Math.abs(Math.sin(t*11)):0):1
  ctx.clearRect(0,0,w,h)
  if (r.fish) {
    ctx.drawImage(v.base,0,0,1536,h,0,0,1536,h)
    ctx.drawImage(img,r.x,r.y,r.w,r.h,r.ox,r.oy,r.w,r.h)
  } else {
    const x = r.strip?Math.floor(t*9)%r.strip*width:r.x||0
    ctx.drawImage(img,x,r.y||0,width,r.h,Math.round((w-width)/2),h-Math.round(r.h*sy),width,Math.round(r.h*sy))
  }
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
    v.ratio = e.intersectionRatio
    visible.add(v)
    if (v.animated!=null && !v.ctx) show(v)
    v.loaded ??= prepare(v)
  }
},{threshold:[0,.25,.5,.75,1]})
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
  let widest = 0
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
      if (!row.scene && !row.strip && row.x==null) {
        const img = el('img',frame)
        img.loading='lazy'
        img.width=row.w
        img.height=row.h
        img.alt=''
        img.src='../../'+row.file
        widest=Math.max(widest,row.w+6)
      } else {
        const canvas = el('canvas',frame)
        const w = row.fish?1536:row.w/(row.strip||1)+(row.cat?32:0)
        const h = row.fish?810:row.h+(row.cat?24:0)
        canvas.width=row.scene?w:0
        canvas.height=row.scene?h:0
        // Big cats shrink to fit a phone, small things grow until you can tap them.
        const space = Math.min(innerWidth,1200)-46, scale = w>space ? space/w : Math.max(1,Math.ceil(88/Math.max(w,h)))
        if (!row.scene) {
          canvas.style.width=w*scale+'px'
          canvas.style.height=h*scale+'px'
        }
        widest=Math.max(widest,w*scale+6)
        views.set(canvas,{row,w,h,canvas,scene:row.scene})
        observer.observe(canvas)
      }
    } else widest=330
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
  grid.style.setProperty('--width',Math.max(140,widest)+'px')
}
let lastFrame=0
function animate(ms) {
  requestAnimationFrame(animate)
  if (ms-lastFrame<50 || document.hidden) return
  lastFrame=ms
  // Keep one scene resident when two large cards meet at a screen edge.
  let best
  for(const v of visible) {
    if (v.files && (!best || v.ratio>best.ratio)) best=v
    if (v.animated && v.ctx) render(v,ms/1000)
  }
  if (best) paintPlace(best,ms/1000)
}
refresh()
requestAnimationFrame(animate)
