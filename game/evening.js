const canvas = document.querySelector('canvas')
const layers = ['bg', 'pier', 'glow-bg', 'glow-pier']
const looks = ['sunset', 'night', 'storm']
// One fry lands in the box for every eighth of the pictures. A picture that
// fails gets two more tries before anything gives up.
const box = document.querySelector('#loading')
let asked = 0, landed = 0
const loadArt = (folder, names) => Promise.all(names.map(async name => {
  asked++
  const image = new Image()
  for (let left = 2; ; left--) {
    try {
      image.src = 'game/art/' + folder + '/' + name + '.png' + (left < 2 ? '?again=' + left : '')
      await image.decode()
      break
    } catch (e) {
      if (!left) throw e
      await new Promise(done => setTimeout(done, 700))
    }
  }
  landed++
  box.style.backgroundPositionX = Math.floor(landed / asked * 8) * 12.5 + '%'
  return image
}))
const [images, sprites, [frySheet], [hitSheet], [marker], icons, signs] = await Promise.all([
  loadArt('pier', [...looks.flatMap(look => layers.map(layer => layer + '-' + look)),
    'wave-small', 'wave-medium', 'wave-big']),
  Promise.all(['red', 'green', 'sailor'].map(name => loadArt('gull', [name, name + '-light']))),
  loadArt('fry', ['fry']),
  loadArt('fx', ['hit']),
  loadArt('ui', ['you']),
  loadArt('ui', ['move-ring', 'move-foot', 'move-foot-down', 'jump', 'jump-down',
    'throw', 'throw-down', 'bite-red', 'bite-red-down', 'bite-green', 'bite-green-down',
    'bite-sailor', 'bite-sailor-down',
    'key-move', 'key-jump', 'key-bite', 'pad-move', 'pad-jump', 'pad-bite']),
  Promise.all(['sign-title', 'sign-play', 'sign-again', 'sign-turn', 'sign-friends', 'sign-share', 'sign-x',
    'rule', 'boxes', 'win', 'code-board', 'line-share', 'line-copied', 'line-finding', 'line-full', 'line-lost'
  ].map(async name => {
    const sign = name.startsWith('sign-')
    return [sign ? name.slice(5) : name, await loadArt('ui', sign ? [name, name + '-glow'] : [name])]
  })).then(Object.fromEntries)
])
signs.you = [marker]

const gl = canvas.getContext('webgl2', {
  alpha: false, depth: false, stencil: false, antialias: false
})
const [w, h] = layout.canvas
canvas.width = w
canvas.height = h
const makeRenderer = () => renderer(gl, images, sprites, frySheet, hitSheet, marker, signs)
let render = makeRenderer()
const budget = makeFrameBudget()

const controls = makeControls(icons)
const music = makeMusic()
const play = enableSound(music, () => room.seat)
const inputs = [controls, null, null]
const fight = makeFight(play, inputs)
const room = fight.room = makeRoom(fight, inputs, play, signs['code-board'][0])
const pollPads = makeGamepads(inputs, fight, play.unlock)
const stayAwake = matchWakeLock()
const ownGull = () => fight.gulls[room.seat]
const board = makeBoard(fight, controls, signs)
controls.camera = board
controls.start = name => {
  if (name === 'play' || name === 'again') enterLandscape()
  room.press(name)
  if (fight.phase === 'match') stayAwake(true)
}
let follow, lastTime, portrait = false, turnTime = 0, liftTime = 1
function resize() {
  const width = Math.round(document.body.clientWidth * devicePixelRatio)
  const height = Math.round(document.body.clientHeight * devicePixelRatio)
  const scale = Math.max(Math.ceil(height / h), Math.floor(Math.min(width / 560, height / 290)),
    Math.ceil(devicePixelRatio))
  const side = Math.max(0, Math.ceil((width / scale - w) / 2))
  if (canvas.width !== w + 2 * side) canvas.width = w + 2 * side
  board.rows = Math.floor(height / scale)
  if (portrait !== (height > width)) {
    portrait = height > width
    if (portrait) turnTime = 0
    liftTime = 0
    lastTime = null
    play.pause(portrait)
  }
  const spare = h * scale - height
  // Favor the sea slightly, while keeping the crescent in the shorter Safari view.
  const top = Math.round(spare / 2 + Math.min(spare * .06, scale * 1.5))
  const left = Math.round((w * scale - width) / 2)
  // Keep the GPU surface at art size. The compositor repeats each texel
  // scale times on both axes, with the origin on a physical pixel boundary.
  const css = n => n / devicePixelRatio + 'px'
  canvas.style.width = css(canvas.width * scale)
  canvas.style.height = css(h * scale)
  controls.resize(scale, portrait)
  // Widen the margin continuously on approach and release so a catch or
  // throw at a cropped edge never jumps the camera.
  let oldX, oldY
  const snap = (n, max) => clamp(Math.round(n / scale), 0, Math.floor(max / scale)) * scale
  follow = ({ x, y }) => {
    const fry = fight.fry
    const near = fry.visible ? 1 - smooth(90, 200, Math.hypot(fry.x - x, fry.y - y)) : 0
    const reach = 47 + Math.round(47 * near)
    let dx = clamp(clamp(left, (x + reach) * scale - width, (x - reach) * scale), 0, w * scale - width)
    let dy = clamp(clamp(top, (y + 16) * scale - height, (y - 90 - Math.round(9 * near)) * scale), 0, spare)
    // Keep the stage above the gulls clear on short Safari viewports.
    const framing = fight.phase === 'title' ? 1 : fight.phase === 'won'
      ? smooth(0, 1.12, fight.age) : 1 - smooth(0, .86, fight.age)
    dx = side ? -side * scale : snap(dx + (left - dx) * framing, w * scale - width)
    const stage = Math.max(28 - controls.bounds.top, 290 - controls.bounds.bottom)
    const stageTop = clamp(stage * scale, 0, top)
    dy = snap(dy + (stageTop - dy) * framing, spare)
    board.x = dx / scale
    board.y = dy / scale
    if (dx !== oldX) canvas.style.left = css(-dx - side * scale)
    if (dy !== oldY) canvas.style.top = css(-dy)
    oldX = dx
    oldY = dy
  }
  follow(ownGull())
}
resize()
new ResizeObserver(resize).observe(document.body)
window.addEventListener('resize', resize)
document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false })

const weather = makeWeather(play)
let elapsed = 0, target = 0, progress = 1, duration
let mood = { night: 0, storm: 0, wind: 0, rain: 0, swell: 0 }
let from

function change(next, seconds) {
  from = { ...mood }
  target = next
  duration = seconds
  progress = 0
}

function transition(t) {
  const entering = target === 2
  const ramp = (key, end, start, stop) => {
    const f = smooth(start, stop, t)
    mood[key] = from[key] * (1 - f) + end * f
  }
  ramp('night', +(target === 1), entering ? .09 : 0, 1)
  ramp('storm', +entering, entering ? .09 : 0, 1)
  ramp('wind', +entering, 0, entering ? .39 : .92)
  ramp('rain', +entering, entering ? .03 : 0, entering ? .98 : .78)
  ramp('swell', +entering, entering ? .21 : .08, entering ? .95 : .83)
}

const turnNotice = {}
function turnSign(seconds) {
  if (portrait) turnTime += seconds
  else liftTime += seconds
  if (liftTime >= .46) {
    board.turn = null
    return
  }
  const { left, top, right, bottom } = controls.bounds
  const t = liftTime / .46
  const y = board.y + (top + bottom) / 2 - 46
  board.turn = turnNotice
  turnNotice.x = Math.round(board.x + (left + right) / 2 - 66 + 15 * Math.sin(5 * t))
  turnNotice.y = Math.round(y + 9 * Math.sin(t * Math.PI) - (y + 100) * t * t)
  turnNotice.frame = Math.floor(turnTime / .6) % 2
  turnNotice.dim = .4 + .6 * smooth(0, .85, t)
}

// The clock driving waves and lights never resets at a dissolve.
function advance(seconds) {
  fight.density = budget.level >= 3 ? .5 : 1
  const dt = fight.update(seconds, mood.night + mood.storm, -Math.min(35, weather.gust * 48))
  room.frame(seconds)
  const gull = ownGull()
  elapsed += dt
  const best = Math.max(...fight.state.scores)
  const sky = fight.phase === 'won' ? 0 : best >= 6 * fryTicks ? 2 : best >= 3 * fryTicks ? 1 : 0
  if (sky !== target) change(sky, [1.45, 6, 5][sky])
  if (progress < 1) {
    progress = Math.min(1, progress + dt / duration)
    transition(progress)
  }
  weather.update(elapsed, dt, mood, target === 2, fight, budget.level >= 2)
  stayAwake(fight.phase === 'match')
  controls.slide(fight.phase === 'match', Math.round(126 * (1 - smooth(0, .37, fight.age))), seconds)
  controls.carry(gull, room.seat)
  syncBeat(fight, music.update(seconds, mood, fight, best))
  play('update', elapsed, mood, weather, gull, fight.fry)
  follow(gull)
}

function frame(ms) {
  if (document.hidden || !render || gl.isContextLost()) return
  if (!portrait) budget.sample(ms, fight.phase === 'match', lastTime == null)
  const seconds = lastTime == null ? 0 : (ms - lastTime) / 1000
  lastTime = ms
  if (!portrait) {
    pollPads()
    advance(Math.min(.1, seconds))
  } else if (!musicRequested) advance(0)
  turnSign(seconds)
  render(elapsed, mood, weather, fight, board, budget.level)
  if (!musicRequested) {
    box.className = 'done'
    setTimeout(() => box.remove(), 400)
    musicRequested = true
    setTimeout(music.load, 0)
  }
  handle = requestAnimationFrame(frame)
}

let musicRequested = false
// Safari can show a cached page before or after restoring its GPU resources.
// Keep one frame loop and rebuild only the GPU side, including room artwork.
let handle = requestAnimationFrame(frame)
function suspendFrames() {
  cancelAnimationFrame(handle)
  lastTime = null
}
function resumeFrames() {
  suspendFrames()
  if (document.hidden || gl.isContextLost()) return
  resize()
  render ??= makeRenderer()
  handle = requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange', resumeFrames)
window.addEventListener('pagehide', suspendFrames)
window.addEventListener('pageshow', resumeFrames)
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  suspendFrames()
  render = null
})
canvas.addEventListener('webglcontextrestored', resumeFrames)
