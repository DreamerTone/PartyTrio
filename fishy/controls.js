// Fingers, mouse, pencil, keys and pads all do the same: they press things
// that lie on the screen. Whoever draws a button says here where it is.
function makeControls(canvas) {
  const row = [], fingers = new Map()
  const state = {
    targets: [], last: [], mode: matchMedia('(pointer: coarse)').matches ? 'touch' : 'point', paused: false, idle: 0, focus: null, held: null, over: null,
    view: [0, 0, 1536, 1024], rect: { left: 0, top: 0, unit: 1 }, pressed: {}, begin, button, find, focusPad, press, send, sample, reset, tick, steer, enter, did: () => {}, act: () => {}
  }
  function begin() {
    state.last = state.targets
    state.targets = []
  }
  // x, y is the middle. `what` is a hand (see rules/hands.js) or a word.
  function button(name, x, y, w, h, what, which = 0) {
    state.targets.push({ name, x, y, w, h, what, which })
    const since = state.pressed[name] ?? 9, hover = state.mode === 'point' && state.over === name || state.mode === 'pad' && state.focus === name
    return (since < .16 ? .93 : 1) * (hover ? 1.05 : 1)
  }
  function find(name) { return state.targets.find(t => t.name === name) || state.last.find(t => t.name === name) }
  function press(target) {
    if (!target) return false
    state.pressed[target.name] = 0
    state.idle = 0
    state.did(target)
    if (typeof target.what === 'number') send(target.what, target.which)
    else state.act(target.what, target.which)
    return true
  }
  function send(what, which = 0) { row.push(packHand(what, which)) }
  function sample() { return row.shift() ?? 0 }
  function reset(keepTaps = false) {
    if (!keepTaps) row.length = 0
    fingers.clear()
    state.held = null
  }
  function tick(seconds) {
    state.idle += seconds
    for (const name in state.pressed) if ((state.pressed[name] += seconds) > 1) delete state.pressed[name]
  }
  function focusPad() {
    if (state.mode !== 'pad') return
    const names = ['pick0', 'claim0', 'look0', 'buy', 'face', 'go', 'play', 'next', 'on', 'got']
    const fresh = state.targets.some(t => names.includes(t.name) && !state.last.some(b => b.name === t.name))
    if (state.targets.some(t => t.name === state.focus) && !(fresh && (state.focus === 'menu' || state.focus.startsWith('cat')))) return
    state.focus = (names.map(n => state.targets.find(t => t.name === n)).find(Boolean) || state.targets[0])?.name
  }
  const here = e => {
    const { left, top, unit } = state.rect
    return { x: state.view[0] + (e.clientX - left) / unit, y: state.view[1] + (e.clientY - top) / unit }
  }
  // The nearest middle wins, so big fingers between two buttons do the right thing.
  function at(p) {
    let found = null, least = Infinity
    for (const t of state.targets.length ? state.targets : state.last) {
      const dx = Math.abs(p.x - t.x) - t.w / 2, dy = Math.abs(p.y - t.y) - t.h / 2
      if (dx > 14 || dy > 14) continue
      const far = Math.max(dx, 0) + Math.max(dy, 0) + (Math.abs(p.x - t.x) / t.w + Math.abs(p.y - t.y) / t.h) * 4
      if (far <= least) [found, least] = [t, far]
    }
    return found
  }
  addEventListener('contextmenu', e => e.preventDefault())
  addEventListener('pointerdown', e => {
    if (state.paused || e.target !== canvas || e.button > 0) return
    state.mode = e.pointerType === 'touch' ? 'touch' : 'point'
    press(at(here(e)))
  })
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { state.over = at(here(e))?.name; canvas.style.cursor = state.over ? 'pointer' : 'default' } })

  // Arrow keys and pads walk from one button to the next.
  function steer(dx, dy) {
    state.mode = 'pad'
    state.idle = 0
    focusPad()
    const from = find(state.focus)
    if (!from || (!dx && !dy)) return
    let found = null, least = Infinity
    for (const t of state.targets) {
      const x = t.x - from.x, y = t.y - from.y, along = x * dx + y * dy, aside = Math.abs(x * dy) + Math.abs(y * dx)
      if (t === from || along < 12) continue
      const far = along + aside * 2.2
      if (far < least) [found, least] = [t, far]
    }
    if (found) state.focus = found.name
  }
  function enter() { focusPad(); return press(state.targets.find(t => t.name === state.focus)) }
  addEventListener('keydown', e => {
    if (state.paused || e.target.tagName === 'INPUT') return
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (way) { e.preventDefault(); return steer(...way) }
    if (e.repeat) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      return state.mode === 'pad' ? enter() : press(state.targets.find(t => ['play', 'next', 'again', 'go'].includes(t.name)))
    }
    if (e.key >= '1' && e.key <= '9') press(state.targets.filter(t => !t.name.startsWith('home'))[e.key - 1])
  })
  return state
}
