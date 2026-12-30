// Fingers, keys, controllers, mouse and pencil. All of them end up as the same
// four things: a direction, jump held, jump pressed and the action button.
function makeControls() {
  const state = {
    direction: 0, held: false, pressed: false, action: false, mode: matchMedia('(pointer: coarse)').matches ? 'touch' : 'key',
    playing: false, paused: false, view: { left: 0, top: 0, right: 640, bottom: 427 }, unit: 1, x: 0, y: 0,
    pad: { direction: 0, held: false }, signs: [], down: '', used: {}, touch: { move: null, jump: null, act: null, center: 0, thumb: 0, row: 0 },
    sample, reset, use, sign, press: () => {}, idle: 0
  }
  const keys = new Set(), touch = state.touch, auto = newHelper(0)
  auto.eager = true
  auto.act = ''
  let point = null, tapped = null, signId = null, patience = 0

  const here = e => ({ x: e.clientX / state.unit - state.x, y: e.clientY / state.unit - state.y })
  // The two buttons sit in the corner of the right thumb.
  state.actAt = () => {
    const { right, bottom } = state.view
    const deck = stage.floor - Math.round(camera.y)
    return { x: right - 48, y: Math.min(bottom - 37, Math.max(bottom - 48, deck + 39)) }
  }
  state.jumpAt = () => ({ x: state.view.right - 122, y: state.view.bottom - 38 })
  state.ringAt = () => {
    const { left, bottom } = state.view
    const face = 95 - camera.x, chin = 341 - camera.rest
    // Leave the mouth free. Use the sand below it on tablets and the
    // space on either side on a short phone, even with a left notch.
    let x = left + 66, y = bottom - 40
    if (y - 24 < chin && Math.abs(x - face) < 103) {
      if (bottom - 51 >= chin) y = chin + 24
      else x = left + 58 <= face - 90 ? left + 58 : face + 103
    }
    if (touch.move != null) {
      const tx = Math.round(touch.center), ty = Math.round(touch.row)
      // Keep the ring below the counter when a finger slides upwards.
      if (ty >= stage.floor - camera.y + 30 && (ty - 24 >= chin || Math.abs(tx - face) >= 103)) {
        x = clamp(tx, left + 58, (left + state.view.right) / 2 - 58)
        y = Math.min(ty, bottom - 26)
      }
    }
    return { x, y }
  }

  function use(mode, what) {
    state.mode = mode
    if (what) state.used[what] = (state.used[what] ?? 0) + 1
  }
  function sign(name, x, y, width, height) {
    state.signs.push({ name, x, y, width, height })
  }
  const onSign = e => {
    const p = here(e)
    return state.signs.findLast(b => p.x >= b.x - 4 && p.x < b.x + b.width + 4 && p.y >= b.y - 4 && p.y < b.y + b.height + 4)?.name
  }

  function reset() {
    keys.clear()
    touch.move = touch.jump = touch.act = point = tapped = signId = null
    state.pad.direction = 0
    state.pad.held = false
    state.direction = 0
    state.held = state.pressed = state.action = false
    state.down = ''
    auto.act = ''
  }

  // Called once for every tick, with the cook this device moves.
  function sample(s, id, camera) {
    const c = s.cooks[id], plate = c.plate >= 0
    const side = keys.has('ArrowRight') + keys.has('KeyD') - keys.has('ArrowLeft') - keys.has('KeyA')
    let dir = Math.sign(side) * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? .5 : 1) || state.pad.direction
    let held = touch.jump != null || state.pad.held || keys.has('Space') || keys.has('KeyW') || keys.has('ArrowUp')
    if (touch.move != null) {
      const slide = touch.thumb - touch.center
      dir = Math.abs(slide) < 4 ? 0 : Math.sign(slide) * (plate && Math.abs(slide) < 15 ? .5 : 1)
    }
    if (dir || state.pressed || state.action) auto.act = ''
    if (tapped) {
      const w = { x: tapped.x + camera.x, y: tapped.y + camera.y }
      reachFor(s, c, w.x, w.y)
      tapped = null
    } else if (point?.steer) {
      const x = point.x + camera.x, y = point.y + camera.y, dx = x - c.x
      auto.act = ''
      if (Math.abs(dx) > 5 + Math.abs(c.vx) * .05) dir = Math.sign(dx) * (plate && Math.abs(dx) < 40 ? .5 : 1)
      if (y < c.y - 96 && c.grounded && Math.abs(dx) < 60) state.pressed = true
      held = true
    }
    if (auto.act) {
      // Pointer steering can roll a timing jitter. Sampling local input must
      // never advance the kitchen seed shared with the other devices.
      const seed = s.seed
      perform(s, c, auto)
      s.seed = seed
      const b = auto.input
      dir = b.direction
      held = b.held
      state.pressed ||= b.pressed
      if (b.action) {
        state.action = true
        auto.act = ''
      }
      b.pressed = b.held = b.action = false
      b.direction = 0
      if (--patience < 0 || (auto.act === 'idle' && Math.abs(auto.goal - c.x) < 14 && c.grounded)) auto.act = ''
    }
    state.direction = dir
    state.held = held
  }

  // One tap with the mouse or the pencil: go there and do it.
  function reachFor(s, c, x, y) {
    const go = (act, goal, more) => {
      patience = 7 * second
      Object.assign(auto, { act, goal, high: false, target: -1, kind: 0, ...more })
    }
    const near = (ax, ay, w, h) => Math.abs(x - ax) < w && Math.abs(y - ay) < h, up = y < stage.lofts[0].y + 6 && x > stage.lofts[0].x[0] - 8 && x < stage.lofts[0].x[1] + 8
    // Clicking the arrow is the same as clicking the thing it points to,
    // including a moving hook or a precise spot to put a plate down.
    const hint = tutor.brain
    if (tutor.shown > .4 && tutor.act === hint.act && near(tutor.x, tutor.y + (tutor.up ? 16 : -16), 18, 21)) {
      const { act, goal, target, kind, high } = hint
      return go(act, goal, { target, kind, high })
    }
    if (c.gear) return go('place', x, { high: up })
    if (s.choosing === 1) {
      const i = s.gifts.findIndex(g => g.kind && near(g.x, g.y - 46, 35, 64))
      if (i >= 0) return go('gift', s.gifts[i].x, { target: i })
    }
    const plate = s.plates.findIndex(p => p.at === 'rest' && Math.abs(x - p.x) < 28 && y < p.y + 14 && y > stackTop(p).y - 22)
    const slot = s.grill.findIndex(g => g.x && near(g.x, g.y - 22, 27, 30)), front = x < stage.mouth + 40 && y > stage.floor - 60
    if (c.plate >= 0) {
      const g = s.guests.find(g => g.at === 'wait' && Math.abs(x - g.x) < 28 && y > 60 && y < stage.floor + 14)
      if (g) return go('serve', g.x)
      return front ? s.tortoise.at === 'walk' ? go('dump', stage.mouth) : go('tray', stage.tray) : go('home', x)
    }
    if (c.food >= 0) {
      if (slot >= 0 && !s.grill[slot].kind && isRaw(s.foods[c.food].kind)) return go('cook', s.grill[slot].x, { target: slot })
      if (plate >= 0) return go('pile', s.plates[plate].x, { target: plate })
      return front && s.tortoise.at === 'walk' ? go('feed', stage.mouth) : go('idle', x, { high: up })
    }
    for (let n = s.line.last; n < s.line.next; n++) if (s.line.kinds[n % 16] && near(lineX(s, n), stage.line.y, 27, 24)) return go('fetch', x, { target: n, kind: s.line.kinds[n % 16], high: c.y < stage.floor - 20 && x > stage.lofts[0].x[0] && x < stage.lofts[0].x[1] })
    const food = s.foods.findIndex(f => f.kind && f.at === 'floor' && near(f.x, f.y - 6, 26, 20))
    if (food >= 0) return go('fetch', x, { target: -1 - food, kind: s.foods[food].kind, high: s.foods[food].y < stage.floor - 60 })
    if (slot >= 0 && s.grill[slot].kind && !isRaw(s.grill[slot].kind)) return go('take', s.grill[slot].x, { target: slot })
    if (plate >= 0) return go('lift', s.plates[plate].x, { target: plate })
    go('idle', x, { high: up })
  }

  window.addEventListener('contextmenu', e => e.preventDefault())
  window.addEventListener('pointerdown', e => {
    if (state.paused || e.target.tagName === 'INPUT') return
    const finger = e.pointerType === 'touch', p = here(e)
    use(finger ? 'touch' : 'point')
    state.idle = 0
    if (e.isTrusted) canvas.setPointerCapture(e.pointerId)
    const name = signId == null && onSign(e)
    if (name) {
      signId = e.pointerId
      state.down = name
      return
    }
    if (!state.playing) return
    if (!finger) {
      if (e.button === 2) state.action = true
      else point = { id: e.pointerId, ...p, from: p, at: e.timeStamp, steer: false }
      return
    }
    const act = state.actAt()
    if (Math.hypot(p.x - act.x, p.y - act.y) < 42) {
      touch.act = e.pointerId
      state.action = true
      use('touch', 'act')
    } else if (p.x < (state.view.left + state.view.right) / 2) {
      if (touch.move != null) return
      touch.move = e.pointerId
      touch.center = touch.thumb = p.x
      touch.row = p.y
      use('touch', 'move')
    } else if (touch.jump == null) {
      touch.jump = e.pointerId
      state.pressed = true
      use('touch', 'jump')
    }
  })
  window.addEventListener('pointermove', e => {
    const p = here(e)
    if (e.pointerType !== 'touch') state.idle = 0
    if (e.pointerId === signId) state.down = onSign(e) === state.down || !state.down ? onSign(e) ?? '' : ''
    if (point && e.pointerId === point.id) {
      Object.assign(point, p)
      if (Math.hypot(p.x - point.from.x, p.y - point.from.y) > 9 || e.timeStamp - point.at > 220) point.steer = true
    }
    if (e.pointerId !== touch.move) return
    touch.thumb = p.x
    touch.center = clamp(touch.center, p.x - 24, p.x + 24)
    touch.row = p.y
  })
  function release(e) {
    if (e.pointerId === signId) {
      signId = null
      const name = state.down
      state.down = ''
      if (e.type === 'pointerup' && name && onSign(e) === name) state.press(name)
      return
    }
    if (point && e.pointerId === point.id) {
      if (e.type === 'pointerup' && !point.steer && e.timeStamp - point.at < 320) tapped = here(e)
      point = null
    }
    for (const name of ['move', 'jump', 'act']) if (touch[name] === e.pointerId) touch[name] = null
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(name, release)
  // Holding still without moving also means: walk to me.
  state.tick = seconds => {
    state.idle += seconds
    if (point && !point.steer && performance.now() - point.at > 260) point.steer = true
    canvas.style.cursor = state.idle > 2 && state.playing ? 'none' : ''
  }

  const jumps = ['Space', 'KeyW', 'ArrowUp'], acts = ['KeyX', 'KeyJ', 'KeyE', 'KeyS', 'ArrowDown', 'Enter'], steps = ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey) return
    const jump = jumps.includes(e.code), act = acts.includes(e.code)
    if (!jump && !act && !steps.includes(e.code)) return
    e.preventDefault()
    if (e.repeat || state.paused) return
    if (!state.playing) {
      if (e.code === 'Enter' || e.code === 'Space') state.press('go')
      return use('key')
    }
    keys.add(e.code)
    use('key', jump ? 'jump' : act ? 'act' : 'move')
    if (jump) state.pressed = true
    if (act) state.action = true
  })
  window.addEventListener('keyup', e => keys.delete(e.code))
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', reset)
  return state
}
