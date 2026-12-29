const canvas = document.querySelector('canvas')
const layers = ['bg', 'pier', 'glow-bg', 'glow-pier']
const looks = ['sunset', 'night', 'storm']
const loadArt = (folder, names) => Promise.all(names.map(async name => {
  const image = new Image()
  image.src = 'game/art/' + folder + '/' + name + '.png'
  await image.decode()
  return image
}))
const [images, sprites, [frySheet], [marker], icons] = await Promise.all([
  loadArt('pier', [...looks.flatMap(look => layers.map(layer => layer + '-' + look)),
    'wave-small', 'wave-medium', 'wave-big']),
  Promise.all(['red', 'green', 'sailor'].map(name => loadArt('gull', [name, name + '-light']))),
  loadArt('fry', ['fry']),
  loadArt('ui', ['you']),
  loadArt('ui', ['move-ring', 'move-foot', 'move-foot-down', 'jump', 'jump-down',
    'throw', 'throw-down', 'bite-red', 'bite-red-down'])
])

const gl = canvas.getContext('webgl2', {
  alpha: false, depth: false, stencil: false, antialias: false
})
const [w, h] = layout.canvas
canvas.width = w
canvas.height = h
let render = renderer(gl, images, sprites, frySheet, marker)

const controls = makeControls(icons)
const play = enableSound()
const fight = makeFight(play, [controls, null, null])
const [gull] = fight.gulls
let follow
function resize() {
  const width = Math.round(document.body.clientWidth * devicePixelRatio)
  const height = Math.round(document.body.clientHeight * devicePixelRatio)
  const scale = Math.ceil(Math.max(width / w, height / h))
  const spare = h * scale - height
  // Favor the sea slightly, while keeping the crescent in the shorter Safari view.
  const top = Math.round(spare / 2 + Math.min(spare * .06, scale * 1.5))
  const left = Math.round((w * scale - width) / 2)
  // Keep the GPU surface at art size. The compositor repeats each texel
  // scale times on both axes, with the origin on a physical pixel boundary.
  const css = n => n / devicePixelRatio + 'px'
  canvas.style.width = css(w * scale)
  canvas.style.height = css(h * scale)
  controls.resize(scale)
  // Widen the margin continuously on approach and release so a catch or
  // throw at a cropped edge never jumps the camera.
  let oldX, oldY
  follow = ({ x, y }) => {
    const fry = fight.fry
    const near = fry.visible ? 1 - smooth(90, 200, Math.hypot(fry.x - x, fry.y - y)) : 0
    const reach = 47 + Math.round(47 * near)
    const dx = clamp(clamp(left, (x + reach) * scale - width, (x - reach) * scale), 0, w * scale - width)
    const dy = clamp(clamp(top, (y + 16) * scale - height, (y - 90 - Math.round(9 * near)) * scale), 0, spare)
    if (dx !== oldX) canvas.style.left = css(-dx)
    if (dy !== oldY) canvas.style.top = css(-dy)
    oldX = dx
    oldY = dy
  }
  follow(gull)
}
resize()
new ResizeObserver(resize).observe(document.body)
window.addEventListener('resize', resize)
document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false })

const weather = makeWeather(play)
const hold = [20, 20, 30]
const dissolve = [6, 6, 8]
let elapsed = 0, lastTime, rest = hold[0], target = 0, progress = 1, duration
let mood = { night: 0, storm: 0, wind: 0, rain: 0, swell: 0 }
let from

function change(next, seconds) {
  from = { ...mood }
  target = next
  duration = seconds
  progress = 0
  rest = hold[next]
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

// The clock driving waves and lights never resets at a dissolve.
function frame(ms) {
  const dt = lastTime == null ? 0 : Math.min(.1, (ms - lastTime) / 1000)
  lastTime = ms
  elapsed += dt
  if (progress < 1) {
    progress = Math.min(1, progress + dt / duration)
    transition(progress)
  } else if ((rest -= dt) <= 0) {
    const next = (target + 1) % looks.length
    change(next, dissolve[next])
  }
  weather.update(elapsed, dt, mood, target === 2)
  fight.update(dt, mood.night + mood.storm)
  controls.carry(gull)
  play('update', elapsed, mood, weather, gull, fight.fry)
  follow(gull)
  render(elapsed, mood, weather, fight.gulls, fight.fry, fight.kick)
  handle = requestAnimationFrame(frame)
}

let handle = requestAnimationFrame(frame)
document.addEventListener('visibilitychange', () => { lastTime = null })
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  cancelAnimationFrame(handle)
})
canvas.addEventListener('webglcontextrestored', () => {
  render = renderer(gl, images, sprites, frySheet, marker)
  lastTime = null
  handle = requestAnimationFrame(frame)
})
