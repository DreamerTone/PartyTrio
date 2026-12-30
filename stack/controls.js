// Fingers, mouse, pencil and keys. All of them end up as the same thing: a row
// of whole numbers, one for everything that's done (see rules/hands.js).
function makeControls() {
  const state = {
    mode: matchMedia('(pointer: coarse)').matches ? 'touch' : 'point', playing: false, paused: false,
    view: { left: 0, top: 0, right: 640, bottom: 427 }, unit: 1, x: 0, y: 0, signs: [], down: '', idle: 0,
    // What hangs at a finger right now, and which hollow is being pressed.
    drag: null, pressed: -1, sample, send, flip, reset, sign, tick, press: () => {}, did: () => {}
  }
  const fingers = new Map(), row = []
  let signId = null, moved = 0

  const here = e => ({ x: e.clientX / state.unit - state.x, y: e.clientY / state.unit - state.y })
  const inWorld = p => ({ x: p.x + camera.x, y: p.y + Math.round(camera.y) })
  function sign(name, x, y, width, height) { state.signs.push({ name, x, y, width, height }) }
  const onSign = e => {
    const p = here(e)
    return state.signs.findLast(b => p.x >= b.x - 4 && p.x < b.x + b.width + 4 && p.y >= b.y - 4 && p.y < b.y + b.height + 4)?.name
  }
  function send(what, which = 0, x = 0, y = 0) {
    row.push(packHand(what, which, x, y))
    if (what !== hand.move) state.did(what, which)
  }
  // Called once for every tick.
  function sample() { return row.shift() ?? 0 }
  function reset() {
    fingers.clear()
    row.length = 0
    if (state.drag && state.playing) send(hand.drop, 0, 0, 0)
    state.drag = null
    state.pressed = -1
    state.down = ''
    signId = null
  }

  // What a tap at this spot of the kitchen is meant for.
  function target(s, x, y) {
    const near = (ax, ay, w, h) => Math.abs(x - ax) < w && Math.abs(y - ay) < h
    if (s.choosing) {
      const i = s.gifts.findIndex(g => g.kind && near(g.x, g.y - 26, 38, 62))
      return i >= 0 ? [hand.choose, i] : null
    }
    if (s.bird.at !== 'away' && near(cast.birdAt.x, cast.birdAt.y - 18, 30, 30)) return [hand.shoo, 0]
    let i = s.grill.findIndex(g => g.open && near(g.x, g.y - 16, 28, 42))
    if (i >= 0) return [hand.turn, i]
    i = stage.seats.findIndex((seat, k) => s.guests[k].at === 'wait' && x > seat.plate - 36 && x < seat.guest + 32 && y > 60 && y < stage.floor + 16)
    return i >= 0 ? [hand.pat, i] : null
  }

  addEventListener('contextmenu', e => e.preventDefault())
  addEventListener('pointerdown', e => {
    if (state.paused || e.target.tagName === 'INPUT' || e.button > 0) return
    const p = here(e)
    state.mode = e.pointerType === 'touch' ? 'touch' : 'point'
    state.idle = 0
    if (e.isTrusted) canvas.setPointerCapture(e.pointerId)
    const name = signId == null && onSign(e)
    if (name) {
      signId = e.pointerId
      state.down = name
      return
    }
    if (!state.playing) return
    const { s } = game, lift = e.pointerType === 'touch' ? 34 : 6
    const hold = more => {
      fingers.set(e.pointerId, { ...more, from: p, lift, moving: false })
      state.pressed = more.id
    }
    if (closeup.on) {
      if (closeup.cook !== game.seat) return closeup.follow(game.seat)
      const hit = closeup.at(s, p.x, p.y)
      if (hit?.panel) flip(hit.panel)
      else if (hit?.now) send(...hit.now)
      else if (hit) hold({ tap: hit.tap, pull: hit.drag, id: hit.id })
      return
    }
    const i = tray.at(p.x, p.y)
    if (i >= 0) return hold({ tap: [hand.toss, i], pull: [hand.take, i, s.tray[i]], id: i })
    const w = inWorld(p), hit = target(s, w.x, w.y)
    if (hit) send(...hit)
  })
  // Alone, the grill and the bowls share the screen.
  function flip(panel = closeup.panel === 1 ? 6 : 1) {
    if (stationsOf(game.s, game.seat) !== 7 || closeup.panel === panel) return
    closeup.panel = panel
    audio.play('grab', 480, -27, panel === 1 ? 1 : 1.25)
    state.idle = 0
  }
  state.flip = flip
  function carry(finger, p) {
    const d = state.drag
    d.gx = p.x
    d.gy = p.y - finger.lift
    const w = closeup.on ? closeup.toKitchen(d.gx, d.gy) : inWorld({ x: d.gx, y: d.gy })
    d.x = w.x
    d.y = Math.max(0, w.y)
  }
  addEventListener('pointermove', e => {
    const p = here(e), finger = fingers.get(e.pointerId)
    state.idle = 0
    if (e.pointerId === signId) state.down = onSign(e) === state.down || !state.down ? onSign(e) ?? '' : ''
    if (!finger) return
    if (!finger.moving) {
      if (state.drag || Math.hypot(p.x - finger.from.x, p.y - finger.from.y) < 8) return
      finger.moving = true
      state.pressed = -1
      state.drag = { id: finger.id, which: finger.id, kind: finger.pull[2], x: 0, y: 0, gx: 0, gy: 0 }
      carry(finger, p)
      send(finger.pull[0], finger.pull[1], state.drag.x, state.drag.y)
    }
    carry(finger, p)
    if (e.timeStamp - moved < 60) return
    moved = e.timeStamp
    send(hand.move, 0, state.drag.x, state.drag.y)
  })
  function release(e) {
    if (e.pointerId === signId) {
      signId = null
      const name = state.down
      state.down = ''
      if (e.type === 'pointerup' && name && onSign(e) === name) state.press(name)
      return
    }
    const finger = fingers.get(e.pointerId)
    if (!finger) return
    fingers.delete(e.pointerId)
    if (state.pressed === finger.id) state.pressed = -1
    if (finger.moving) {
      if (state.drag) send(hand.drop, 0, state.drag.x, state.drag.y)
      state.drag = null
      return
    }
    if (e.type !== 'pointerup') return
    if (typeof finger.id === 'number') tray.hop(finger.id)
    send(...finger.tap)
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(name, release)
  function tick(seconds) {
    state.idle += seconds
    canvas.style.cursor = state.mode === 'key' && state.playing ? 'none' : state.drag ? 'grabbing' : ''
  }

  // Numbers for the foods, Q W E for the grill, A S D or the arrows for the
  // guests, Tab to switch between grill and bowls.
  const keys = { KeyQ: [hand.turn, 0], KeyW: [hand.turn, 1], KeyE: [hand.turn, 2], KeyA: [hand.pat, 0], KeyS: [hand.pat, 1], KeyD: [hand.pat, 2] }
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.repeat || state.paused) return
    if (!state.playing) {
      if (e.code === 'Enter' || e.code === 'Space') state.press('go')
      return
    }
    if (closeup.on) closeup.follow(game.seat)
    const { s, seat } = game, digit = /^(Digit|Numpad)(\d)$/.exec(e.code)
    let act = keys[e.code]
    if (act?.[0] === hand.turn) flip(1)
    if (digit) {
      const i = (+digit[2] + 9) % 10
      if (s.choosing && i < 3) act = [hand.choose, i]
      else if (s.tray[i]) {
        tray.hop(i)
        act = [hand.toss, i]
        flip(isRaw(s.tray[i]) ? 1 : 6)
      }
    }
    if (e.code === 'Space' || e.code === 'ArrowDown') act = s.bird.at === 'away' ? [hand.pat, s.cooks[seat].seat] : [hand.shoo, 0]
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      const way = e.code === 'ArrowLeft' ? -1 : 1
      for (let i = s.cooks[seat].seat + way; i >= 0 && i < 3 && !act; i += way) if (s.guests[i].at === 'wait') act = [hand.pat, i]
    }
    if (e.code === 'Tab' || e.code === 'ArrowUp') {
      e.preventDefault()
      state.mode = 'key'
      return closeup.on && flip()
    }
    if (!act) return
    e.preventDefault()
    state.mode = 'key'
    state.idle = 0
    send(...act)
  })
  addEventListener('blur', reset)
  document.addEventListener('visibilitychange', reset)
  return state
}
