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
const budget = makeFrameBudget(), controls = makeControls(), tray = makeTray(picture, controls), stayAwake = matchWakeLock()
const guests = makeGuests(picture, place, controls), cast = makeCast(picture, place, guests, controls), tutor = makeTutor(), closeup = makeCloseup(picture, place, controls, cast)
const audio = makeAudio(interrupt), weather = makeWeather(picture, place, day, audio)
const game = makeGame(controls, { start: () => { guests.reset(); hud.reset(); tutor.reset(); pads.reset(); closeup.reset(); enterLandscape() }, over: () => audio.play('over', 320, -15, 1, .4) })
const room = game.room = makeRoom(game, game.inputs, audio, art[0])
const pads = makeGamepads(game.inputs, game, () => audio.unlock())
controls.did = (what, which) => {
  closeup.tap(game.s, what, which)
  tutor.did(what, which)
}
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
  closeup.hear(s, e)
  // From close up, only what happens on this screen throws sparks.
  const at = closeup.on ? closeup.place(s, e) : e
  if (at) air.hear(s, { ...e, x: at.x, y: at.y })
  if (game.phase === 'title') return
  audio.hear(s, e, e.type === 'stack' || e.type === 'perfect' ? s.plates[e.id].count : 0)
  hud.hear(e, clock)
  if (e.type === 'topple') camera.shake = Math.max(camera.shake, .5)
  if (e.type === 'storm' || e.type === 'sulk') camera.shake = 1
  if (e.type === 'step' && e.value) camera.shake = Math.max(camera.shake, .35)
}

function advance(seconds) {
  if ((controls.paused && picture.sky) || room.waiting) return
  clock += seconds
  controls.tick(seconds)
  pads.poll(seconds)
  audio.seat = game.seat
  const goal = game.phase === 'title' ? camera.rest - camera.high : camera.rest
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
  closeup.update(game.s, clock, seconds)
  hud.update(clock)
  weather.update(game.s, seconds, quality)
  air.update(game.s, seconds, quality)
  audio.update(game.s, seconds, game.phase, day)
  camera.shake = Math.max(0, camera.shake - 2.6 * seconds)
  stayAwake(game.phase === 'play')
}

// The whole tortoise with everything on its back.
function wide(s, seat) {
  const f = picture
  place.behind(clock)
  place.below(s, clock, () => cast.head(s, clock))
  place.shack(s, clock)
  air.behindFood()
  cast.cooks(s)
  cast.gear(s, clock)
  cast.stoves(s, clock)
  guests.deck(s, clock)
  cast.towers(s, clock)
  cast.bird(s, clock)
  place.roof(clock)
  air.stainsAndCrumbs()
  cast.gifts(s, clock)
  guests.sand(s, clock)
  place.before()
  weather.things()
  cast.bubbles(s, clock)
  cast.gems(s, clock)
  cast.foods(s)
  air.draw()
  weather.draw()
  f.onGlass()
  if (game.phase === 'play') tray.draw(s, clock, game.age)
  f.inWorld()
  cast.held(s, seat)
  f.onGlass()
}

function draw(seconds = 0) {
  const f = picture, { s, seat } = game
  f.begin(canvas.width, canvas.height, Math.round(camera.y))
  f.time = clock
  f.shakeX = Math.round(3 * camera.shake * Math.sin(clock * 71))
  f.shakeY = Math.round(2 * camera.shake * Math.sin(clock * 93))
  f.red = s.angry && hud.crack < .6 && game.phase !== 'title' ? 1 - hud.crack / .6 : 0
  cast.frame(clock)
  if (closeup.on) {
    // The boards are opaque all the way down.
    place.behind(clock, closeup.base - 8)
    weather.things()
    weather.draw()
    closeup.draw(s, clock)
  } else wide(s, seat)
  f.onGlass()
  closeup.cover()
  if (game.phase === 'play') tutor.draw(s, closeup.on ? closeup.cook : seat, clock, seconds)
  if (game.phase === 'play') pads.draw(f, s)
  hud.draw(s, clock, seconds)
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
