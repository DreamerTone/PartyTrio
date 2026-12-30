const canvas = document.querySelector('canvas'), box = document.querySelector('#loading')
const gl = canvas.getContext('webgl2', { alpha: false, depth: false, stencil: false, antialias: false })
if (!gl) {
  box.dataset.word = 'This browser is too old for the night market'
  throw Error('No WebGL 2')
}
const pictures = new Map()
async function picture(name) {
  if (!pictures.has(name)) pictures.set(name, (async () => {
    for (let left = 2; ; left--) try {
      const image = new Image()
      image.src = artFolder + name + (left < 2 ? '?again=' + left : '')
      await image.decode()
      return image
    } catch (e) {
      if (!left) throw e
      await new Promise(done => setTimeout(done, 700))
    }
  })().finally(() => pictures.delete(name)))
  return pictures.get(name)
}
let paint = makePaint(gl)
const pen = makePen(paint), controls = makeControls(canvas), stayAwake = matchWakeLock()
let budget = makeFrameBudget(), level = 0, pace = 16, before = 16, since = 0, capped = false
let veil = 0, clock = 0, last = null, repaint = true, upright = false, waiting = false, safe = { left: 12, right: 12, top: 8, bottom: 8 }, glass = [0, 0, 1536, 1024], loaded = null, loading = null
const game = makeGame(controls, { start: () => { table.reset(); showPlace() }, over: won => audio.over(won), quiet: () => audio.quiet(), clock: () => clock })
const table = makeTable(pen, game), panels = makePanels(pen, controls, game, table, paint), audio = makeAudio(game, table)
const room = game.room = makeRoom(game, game.inputs, audio)
const air = table.air = makeAir(pen, table), light = table.light = makeLight(table, air)
light.rumble = wait => audio.play('thunder', -34, .8, .5, wait)
const pads = makeGamepads(controls, game, () => audio.unlock())
controls.did = t => { if (typeof t.what !== 'number' && t.what !== 'none') audio.play('tap', -22) }

// Only the place we're at is in memory, the next one is fetched beforehand.
const filesOf = name => ['art/' + name + '.webp', 'art/' + name + '-life.png', 'art/' + name + '-depth.webp', ...Array.from({ length: placeArt[name].sheets }, (_, i) => 'pix/' + name + '-' + i + '.webp')]
const sheetOf = file => file.replace(/\.\w+$/, '').replace(/^art\//, '')

// Which way every pixel faces comes later. Until then the light falls on it as
// on something flat, and nobody waits.
async function bringRelief(sheets) {
  for (const sheet of sheets) {
    const file = sheet + '-relief'
    if (!paint.has(sheet) || paint.has(file)) continue
    try {
      const image = await picture(file + '.webp')
      if (paint.has(sheet) && !paint.has(file)) paint.addSheet(file, image, { pixels: true })
    } catch {}
  }
}
// Friends bring their own cats along: the grey one and the ginger one live in
// the alley, so their pictures stay when we go somewhere else together.
const friendsCats = filesOf('alley').filter(f => f.startsWith('pix')).map(sheetOf)
async function bringFriends() {
  if (!game.room?.status || friendsCats.every(paint.has)) return
  for (const f of friendsCats) if (!paint.has(f)) {
    const image = await picture(f + '.webp')
    if (game.room.status && !paint.has(f)) paint.addSheet(f, image, { pixels: true })
  }
  bringRelief(friendsCats)
}
async function showPlace() {
  try { await goThere() } catch {
    // The line was gone for a moment: try again until the place is there.
    loading = null
    setTimeout(showPlace, 1500)
  }
}
async function goThere() {
  const name = placeNames[game.s.place]
  bringFriends()
  if (loaded === name) {
    loading = null
    return
  }
  if (loading === name) return
  loading = name
  // Decode first. A new selection can supersede this one before the fade.
  const files = filesOf(name), images = await Promise.all(files.map(picture))
  if (loading !== name) return
  // Not before it's dark, so nobody sees the pictures change.
  for (let i = 0; i < 40 && veil < 1 && loaded && !document.hidden; i++) await new Promise(done => setTimeout(done, 16))
  if (loading !== name) return
  if (loaded) for (const file of filesOf(loaded)) {
    const sheet = sheetOf(file)
    if (!game.room?.status || !friendsCats.includes(sheet)) for (const old of [sheet, sheet + '-relief']) paint.dropSheet(old)
  }
  files.forEach((file, i) => paint.addSheet(sheetOf(file), images[i], { pixels: file.startsWith('pix'), smooth: false }))
  loaded = name
  loading = null
  pen.place = name
  bringRelief(files.filter(f => f.startsWith('pix')).map(sheetOf))
  repaint = true
}
async function common() {
  const files = [['pix/common', commonArt], ['pix/letters', letterArt], ['art/soft', softArt]].flatMap(([name, { sheets }]) => Array.from({ length: sheets }, (_, i) => name + '-' + i + '.webp'))
  const images = await Promise.all(files.map(picture))
  files.forEach((f, i) => paint.addSheet(sheetOf(f), images[i], { pixels: f.startsWith('pix') }))
  bringRelief(files.filter(f => f.includes('common')).map(sheetOf))
}
for (const name in placeArt) pen.add(name, 'pix/' + name, placeArt[name])
pen.add('common', 'pix/common', commonArt)
pen.also = 'alley'
pen.add('common', 'pix/letters', letterArt)
pen.add('common', 'soft', softArt)
await Promise.all([common(), showPlace()])

let ready = false
function interrupt() {
  if (!ready) return
  last = null
  waiting ||= game.phase === 'play'
  controls.paused = true
  controls.reset(true)
  audio.pause(true)
  stayAwake(false)
  room.entry()
  room.interrupt(true)
}
function restore() {
  if (!ready) return
  if (document.hidden || upright || gl.isContextLost()) return
  last = null
  controls.paused = false
  room.interrupt(false)
  audio.pause(false)
  repaint = true
}
addEventListener('pagehide', interrupt)
addEventListener('pageshow', restore)
document.addEventListener('visibilitychange', () => document.hidden ? interrupt() : restore())

// The painting is 3 to 2. Taller screens lose a bit at the sides, wider ones a
// bit of the awning, and very wide ones see more of the market left and right.
function size() {
  // A device that can't keep up gets a few pixels less, and nobody waits.
  const w = Math.round(glass[2] / grid), h = Math.round(glass[3] / grid), k = Math.min(4, document.body.clientWidth * devicePixelRatio / w) * [1, .75, .5, .35][level]
  canvas.width = Math.round(w * k)
  canvas.height = Math.round(h * k)
  paint.resize(w, h, canvas.width, canvas.height)
}
// To save its battery a tablet may show thirty pictures a second whatever we
// do. When far fewer pixels don't make it any faster, it gets them all back.
function keepUp(ms) {
  if (last == null || capped) {
    if (last != null) pace += (Math.min(200, ms - last) - pace) * .05
    capped &&= pace > 20 && pace < before * 1.3
    return budget.sample(ms, false, true)
  }
  pace += (Math.min(200, ms - last) - pace) * .05
  budget.sample(ms, game.phase === 'play', false)
  if (budget.level !== level) {
    if (!level) before = pace
    level = budget.level
    since = ms
    size()
  } else if (level === 3 && ms - since > 3000 && pace > before * .9) {
    capped = true
    level = 0
    budget = makeFrameBudget()
    size()
  }
}
function resize() {
  const { clientWidth: w, clientHeight: h } = document.body, wide = w / h
  let height = wide <= 1.5 ? 1024 : Math.max(872, 1536 / wide), width = height * wide
  // Whole pixels, so nothing gets stretched.
  width = Math.round(width / grid) * grid
  height = Math.round(height / grid) * grid
  const x = Math.round((1536 - width) / 2 / grid) * grid, y = 1024 - height
  glass = [x, y, width, height]
  size()
  const style = getComputedStyle(document.body), unit = w / width, inset = side => (parseFloat(style['padding' + side]) || 0) / unit
  safe = { left: Math.max(12, inset('Left')), right: Math.max(12, inset('Right')), top: Math.max(8, inset('Top')), bottom: Math.max(8, inset('Bottom') * .5) }
  controls.view = glass
  controls.rect = { left: 0, top: 0, unit }
  Object.assign(controls, { unit, x: -x, y: -y })
  upright = h > w
  document.body.classList.toggle('upright', upright)
  upright || document.hidden ? interrupt() : restore()
  repaint = true
}
ready = true
resize()
new ResizeObserver(resize).observe(document.body)
document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false })

function hear(s, e) {
  table.hear(s, e)
  if (e.type === 'round' && e.id === RAIN) air.thunder()
  audio.hear(s, e)
  if (e.type === 'lid' && e.by !== game.seat && !personAt(s, e.by)) game.watch(table.who(e.by), s.dish)
}
function draw(seconds) {
  const { s } = game, name = loaded, [fx, fy] = table.front(), zoom = table.zoom
  if (!name) return
  const w = glass[2] / zoom, h = glass[3] / zoom, world = [lerp(glass[0], fx - w / 2, zoom > 1 ? 1 : 0), lerp(glass[1], clamp(fy - 210 - h / 2, glass[1], glass[1] + glass[3] - h), zoom > 1 ? 1 : 0), w, h]
  world[0] = clamp(world[0], glass[0], glass[0] + glass[2] - w) + grid * Math.round(3 * table.shake * Math.sin(clock * 71))
  world[1] += grid * Math.round(2 * table.shake * Math.sin(clock * 93))
  const dark = newsNow(s) === DARK && game.phase === 'play' && s.phase !== TALLY && s.phase !== REVEAL
  light.update(seconds, name, dark)
  table.shade = light.gone
  paint.begin(glass)
  paint.shed(light, clock)
  paint.plate({ plate: name, life: name + '-life', other: name + '-other' }, { time: clock, rain: tables[name].rain * table.rainy, breath: name === 'catfish' ? 1 : 0, wind: light.wind, mist: light.mist, haze: light.haze, cam: light.cam })
  table.draw(s)
  paint.light({ bloom: 1, lens: world, focus: { x: fx, y: fy - 150, size: 330 * (glass[3] / 1024), dark: table.dark }, flash: [1, .95, .8, Math.max(table.flash * .5, air.flash * .2)] })
  paint.onGlass(glass)
  controls.begin()
  panels.set(glass, world, safe)
  panels.draw(s, clock, seconds)
  controls.focusPad()
  // It gets dark for a moment while we walk to the next place.
  veil = clamp(veil + seconds * (loading ? 5 : -3), 0, 1)
  if (veil) pen.put('soft/dot', glass[0] + glass[2] / 2, glass[1] + glass[3] / 2, { sx: glass[2] / 8, sy: glass[3] / 8, tint: [.06, .04, .05], alpha: veil })
  paint.finish()
}
function frame(ms) {
  requestAnimationFrame(frame)
  if (document.hidden || gl.isContextLost()) return
  if (controls.paused && !repaint) return
  if (!controls.paused) keepUp(ms)
  const seconds = controls.paused || last == null ? 0 : Math.min(.1, (ms - last) / 1000)
  last = controls.paused ? null : ms
  clock += seconds
  controls.tick(seconds)
  if (!controls.paused) pads.poll(seconds)
  // A night only begins once its place is there.
  if (!controls.paused && !room.waiting && loaded === placeNames[game.s.place]) game.update(seconds, hear)
  if (!controls.paused) room.frame(seconds)
  table.update(game.s, seconds)
  air.update(seconds)
  audio.update(game.s, seconds, clock)
  stayAwake(game.phase === 'play' && !controls.paused)
  repaint = false
  draw(seconds)
  if (box.isConnected && !box.className) {
    box.className = 'done'
    setTimeout(() => box.remove(), 400)
  }
}
requestAnimationFrame(frame)
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); interrupt() })
canvas.addEventListener('webglcontextrestored', async () => {
  paint = makePaint(gl)
  location.reload()
})
