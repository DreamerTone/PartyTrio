const canvas = document.querySelector('canvas')
const layers = ['bg', 'pier', 'glow-bg', 'glow-pier']
const images = await Promise.all(['sunset', 'night'].flatMap(look =>
  layers.map(async layer => {
    const image = new Image()
    image.src = 'game/art/pier/' + layer + '-' + look + '.png'
    await image.decode()
    return image
  })
))

const gl = canvas.getContext('webgl2', {
  alpha: false, depth: false, stencil: false, antialias: false
})
const [w, h] = layout.canvas
canvas.width = w
canvas.height = h
let render = renderer(gl, images)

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
  Object.assign(canvas.style, {
    left: css(-left), top: css(-top),
    width: css(w * scale), height: css(h * scale)
  })
}
resize()
new ResizeObserver(resize).observe(document.body)
window.addEventListener('resize', resize)
document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false })

const hold = 20
const dissolve = 6
let elapsed = 0, lastTime, rest = hold
let from = 0, to = 0, night = 0, progress = 1, duration = dissolve

function change(target, seconds) {
  from = night
  to = target
  progress = 0
  duration = seconds
  rest = hold
}

canvas.addEventListener('pointerdown', e => {
  if (e.isPrimary && e.button === 0) change(1 - to, .65)
})

// The clock driving waves and lights never resets at a dissolve or a tap.
function frame(ms) {
  const dt = lastTime == null ? 0 : Math.min(.1, (ms - lastTime) / 1000)
  lastTime = ms
  elapsed += dt
  if (progress < 1) {
    progress = Math.min(1, progress + dt / duration)
    const f = progress * progress * (3 - 2 * progress)
    night = from + (to - from) * f
  } else if ((rest -= dt) <= 0) {
    change(1 - to, dissolve)
  }
  render(elapsed, night)
  handle = requestAnimationFrame(frame)
}

let handle = requestAnimationFrame(frame)
document.addEventListener('visibilitychange', () => { lastTime = null })
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  cancelAnimationFrame(handle)
})
canvas.addEventListener('webglcontextrestored', () => {
  render = renderer(gl, images)
  lastTime = null
  handle = requestAnimationFrame(frame)
})
