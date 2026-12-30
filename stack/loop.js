const canvas = document.querySelector('canvas')
const box = document.querySelector('#loading')
let landed = 0
const loadImage = async name => {
  const image = new Image()
  for (let left = 2; ; left--) {
    try {
      image.src = artFolder + name + '.png' + (left < 2 ? '?again=' + left : '')
      await image.decode()
      box.style.backgroundPositionX = ++landed * 50 + '%'
      return image
    } catch (e) {
      if (!left) throw e
      await new Promise(done => setTimeout(done, 700))
    }
  }
}
const art = await Promise.all(['atlas', 'relief'].map(loadImage))
const gl = canvas.getContext('webgl2', { alpha: false, depth: false, stencil: false, antialias: false })
let render = makeRenderer(gl, ...art)
const picture = makePicture(), day = makeDay(), place = makePlace(picture), air = makeAir(picture, place)
const budget = makeFrameBudget(), controls = makeControls(), stayAwake = matchWakeLock()
const guests = makeGuests(picture, place, controls), cast = makeCast(picture, place, guests, controls)
const audio = makeAudio(interrupt), weather = makeWeather(picture, place, day, audio)
const game = makeGame(controls, { start: () => { guests.reset(); hud.reset(); enterLandscape() }, over: () => audio.play('over', 320, -15, 1, .4) })
const room = game.room = makeRoom(game, game.inputs, audio, art[0])
const pollPads = makeGamepads(game.inputs, game, audio.unlock)
const hud = makeHud(picture, controls, game, place, audio)
const camera = { x: 0, y: 0, rows: 427, columns: 640, rest: 0, high: 70, shake: 0 }
let clock = 0, last = null, quality = 0

// Keep a stopped solo game at exactly the same tick, including its music.
// The first touch back is only for waking up, never a jump or a throw.
let upright = false, waiting = false, repaint = true
function interrupt() {
  last = null
  waiting ||= game.phase !== 'title'
  if (controls.paused) return
  controls.paused = true
  controls.reset()
  audio.pause(true)
  stayAwake(false)
  room.entry()
  room.interrupt(true)
}
function restore() {
  if (!controls.paused || document.hidden || upright || gl.isContextLost() || waiting) return
  last = null
  controls.paused = false
  controls.reset()
  room.interrupt(false)
  audio.pause(false)
  repaint = true
}
function wake(e) {
  if (!controls.paused || document.hidden || upright || gl.isContextLost() || e.repeat) return
  if (waiting) e.stopImmediatePropagation()
  waiting = false
  restore()
  audio.unlock()
}
for (const type of ['pointerdown', 'keydown']) addEventListener(type, wake, true)
addEventListener('blur', interrupt)
addEventListener('focus', restore)
addEventListener('pagehide', interrupt)
addEventListener('pageshow', restore)
document.addEventListener('visibilitychange', () => document.hidden ? interrupt() : restore())

// The biggest whole number of screen pixels per art pixel that still shows the
// whole kitchen. Whatever is left over shows more desert and more sky.
function resize() {
  const { clientWidth, clientHeight } = document.body, dpr = devicePixelRatio
  const width = Math.round(clientWidth * dpr), height = Math.round(clientHeight * dpr), coarse = matchMedia('(pointer: coarse)').matches
  const scale = Math.max(1, Math.floor(Math.min(width / 540, height / (coarse ? 316 : 380))))
  camera.columns = Math.ceil(width / scale)
  camera.columns += camera.columns & 1
  camera.rows = Math.ceil(height / scale)
  canvas.width = camera.columns
  canvas.height = camera.rows
  const css = n => n / dpr + 'px', x = Math.round((width - camera.columns * scale) / 2)
  canvas.style.width = css(camera.columns * scale)
  canvas.style.height = css(camera.rows * scale)
  canvas.style.left = css(x)
  canvas.style.top = '0px'
  // Hooks at the top, the tortoise's feet at the bottom.
  camera.rest = Math.min(61, Math.round((450 - camera.rows) * .66))
  const style = getComputedStyle(document.body), inset = side => Math.ceil(parseFloat(style['padding' + side]) * dpr / scale) || 0
  controls.unit = scale / dpr
  controls.x = x / scale
  controls.y = 0
  controls.view = { left: inset('Left') - Math.floor(x / scale) + 2, top: inset('Top') + 2, right: camera.columns + Math.ceil(x / scale) - inset('Right') - 2, bottom: camera.rows - inset('Bottom') - 2 }
  upright = height > width
  repaint = true
  document.body.classList.toggle('upright', upright)
  document.querySelector('#turn').style.setProperty('--pixel', css(Math.max(1, Math.floor(width / 200))))
  if (upright || document.hidden) interrupt()
  else restore()
  controls.reset()
}
resize()
new ResizeObserver(resize).observe(document.body)
addEventListener('resize', resize)
document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false })

function hear(s, e) {
  cast.hear(s, e, clock)
  air.hear(s, e)
  if (game.phase === 'title') return
  audio.hear(s, e, e.type === 'stack' || e.type === 'perfect' ? Math.max(1, ...s.plates.filter(p => Math.abs(p.x - e.x) < 40 && usable(p)).map(p => p.count)) : 0)
  hud.hear(e, clock)
  if (e.type === 'topple') camera.shake = Math.max(camera.shake, .5)
  if (e.type === 'storm' || e.type === 'sulk' || e.type === 'chomp') camera.shake = 1
  if (e.type === 'step' && e.value) camera.shake = Math.max(camera.shake, .35)
}

function advance(seconds) {
  if ((controls.paused && picture.sky) || room.waiting) return
  clock += seconds
  pollPads()
  controls.tick(seconds)
  audio.seat = game.seat
  // Start lifting the camera while the tortoise is stopping. Even the
  // widest open mouth (121 pixels tall) must clear the top on late nights.
  const neck = game.s.tortoise
  const nightTop = stage.floor - neck.need + 61 - 121 - controls.view.top - 3
  const goal = game.phase === 'title' ? camera.rest - camera.high :
    neck.at === 'walk' ? camera.rest : Math.min(camera.rest, nightTop)
  camera.y += (goal - camera.y) * Math.min(1, 4.5 * seconds)
  if (Math.abs(goal - camera.y) < .4) camera.y = goal
  camera.x = Math.floor((world.width - camera.columns) / 2)
  game.update(seconds, { x: camera.x, y: Math.round(camera.y) }, hear)
  room.frame(seconds)
  day.update(game.s, seconds)
  picture.sky = day
  // Move one step in half a second. Never change an entire layer at once.
  quality += clamp(budget.level - quality, -2 * seconds, 2 * seconds)
  place.update(game.s, seconds, quality)
  guests.update(game.s, clock, game.phase === 'over' ? game.age : 0)
  hud.update(clock)
  weather.update(game.s, seconds, quality)
  air.update(game.s, seconds, quality)
  audio.update(game.s, seconds, game.phase, day)
  camera.shake = Math.max(0, camera.shake - 2.6 * seconds)
  stayAwake(game.phase === 'play')
}

function draw(seconds = 0) {
  const f = picture, { s, seat } = game
  f.begin(canvas.width, canvas.height, Math.round(camera.y))
  f.time = clock
  f.shakeX = Math.round(3 * camera.shake * Math.sin(clock * 71))
  f.shakeY = Math.round(2 * camera.shake * Math.sin(clock * 93))
  f.red = s.angry && hud.crack < .6 && game.phase !== 'title' ? 1 - hud.crack / .6 : 0
  const target = game.phase === 'play' ? whatNow(s, s.cooks[seat]) : { act: '', i: -1 }
  place.behind(clock)
  place.below(s, clock, () => cast.head(s, clock))
  cast.frame(clock)
  place.shack(s, clock)
  air.behindFood()
  cast.line(s, target.act === 'line' ? target.i : -1)
  s.grill.forEach((g, i) => {
    if (!g.x) return
    cast.stove(g, clock, (target.act === 'take' || target.act === 'grill') && target.i === i ? .2 + .15 * Math.sin(clock * 9) : 0)
    f.lamp(g.x, g.y - 16, 96, .5 + .5 * day.lamps + .06 * Math.sin(clock * 17 + i), 1, .5, .16)
  })
  cast.gear(s, target)
  guests.deck(s, clock)
  cast.plates(s, false, target)
  cast.bird(s)
  place.roof(clock)
  air.stainsAndCrumbs()
  cast.foods(s, clock, target)
  cast.cooks(s, room.sync?.nudge, seat)
  cast.gifts(s, clock, target)
  guests.sand(s, clock)
  place.before()
  weather.things()
  cast.bubbles(s, clock)
  if (game.phase === 'play') tutor.draw(s, seat, clock, seconds)
  hud.inKitchen(s, seat, target, clock)
  air.draw()
  weather.draw()
  f.onGlass()
  hud.draw(s, seat, target, clock, seconds)
  render(f, quality, room.qr)
}

function frame(ms) {
  handle = requestAnimationFrame(frame)
  if (document.hidden || gl.isContextLost()) return
  if (controls.paused && !repaint) return
  if (!controls.paused) budget.sample(ms, game.phase === 'play', last == null)
  const seconds = controls.paused || last == null ? 0 : Math.min(.1, (ms - last) / 1000)
  if (!controls.paused) {
    last = ms
    advance(seconds)
  } else if (!picture.sky) advance(0)
  repaint = false
  draw(seconds)
  if (box.isConnected && !box.className) {
    box.className = 'done'
    setTimeout(() => box.remove(), 400)
    audio.load()
  }
}
let handle = requestAnimationFrame(frame)
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  interrupt()
})
canvas.addEventListener('webglcontextrestored', () => {
  render = makeRenderer(gl, ...art)
  repaint = true
  restore()
})
