function makeControls(icons) {
  const [ring, foot, footDown, jump, jumpDown, toss, tossDown] = icons
  const bites = icons.slice(7, 13), labels = icons.slice(13)
  let seat = 0
  const state = { direction: 0, held: false, pressed: false, action: false, resize, carry, slide, showSign,
    sample, playSign, use, playing: false, down: false, paused: false, pad: { direction: 0, held: false } }
  const keys = new Set()
  let moveId, jumpId, center, thumb, row, unit, left, right, top, bottom
  let throwId, throwX, throwY, holding = false, winding = false
  let point, aim, idle = 0, mode, time = 0
  const lessons = {}
  const pad = document.createElement('div')
  pad.style.cssText = 'position:absolute;inset:0;pointer-events:none'
  pad.hidden = true
  pad.append(...icons)
  document.body.append(pad)

  function carry(pose, id = 0) {
    if (seat === id && holding === pose.holding && winding === pose.winding) return
    seat = id
    holding = pose.holding
    winding = pose.winding
    refresh()
  }

  const signs = []
  let signCount = 0, pressedSign, signId, offset
  function showSign(name, x, y, width, height) {
    if (!name) {
      signCount = 0
      return
    }
    const sign = signs[signCount++] ??= {}
    sign.name = name
    sign.x = x
    sign.y = y
    sign.width = width
    sign.height = height
  }
  function onSign(e) {
    for (let i = 0; i < signCount; i++) {
      const sign = signs[i]
      const dx = e.clientX / unit - sign.x, dy = e.clientY / unit - sign.y
      if (dx >= -2 && dx < sign.width + 2 && dy >= -2 && dy < sign.height + 2) return sign.name
    }
  }
  function playSign(name) {
    if (state.paused) return
    for (let i = 0; i < signCount; i++) {
      const current = signs[i].name
      if (name ? current === name : current === 'play' || current === 'again') {
        signCount = 0
        state.start(current)
        return
      }
    }
  }

  // One lesson per device family. Switching to touch hides the hints
  // without restarting their timers or bringing back used buttons.
  function use(next, action) {
    const changed = next !== mode
    mode = next
    if (state.playing && (mode === 'key' || mode === 'pad')) {
      const drops = lessons[mode] ??= Array(3).fill(time + 7.8)
      if (action != null) drops[action] = Math.min(drops[action], time)
    }
    if (changed || action != null) refresh()
  }
  function slide(playing, distance, seconds = 0) {
    if (playing !== state.playing) {
      state.playing = playing
      if (!playing) {
        for (const drops of Object.values(lessons)) drops.fill(-1)
      }
      reset()
      if (playing) {
        use(mode)
        refresh()
      }
    }
    if (distance !== offset) {
      offset = distance
      pad.style.transform = 'translateY(' + offset * unit + 'px)'
    }
    if (state.paused || !playing) idle = 0
    else {
      time += seconds
      idle += seconds
      if (point) point.age += seconds
      // Static hints need no DOM writes between drops.
      if (!pad.hidden && lessons[mode]?.some(at => time >= at && time - seconds < at + .2)) refresh()
    }
    const cursor = idle >= 1 ? 'none' : ''
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor
  }

  // Keep the pad on a physical pixel boundary, even when the world is cropped.
  function resize(scale, paused) {
    state.paused = paused
    unit = scale / devicePixelRatio
    const style = getComputedStyle(document.body)
    left = Math.ceil(parseFloat(style.paddingLeft) / unit)
    top = Math.ceil(parseFloat(style.paddingTop) / unit)
    right = Math.floor((document.body.clientWidth - parseFloat(style.paddingRight)) / unit)
    bottom = Math.floor((document.body.clientHeight - parseFloat(style.paddingBottom)) / unit)
    state.bounds = { left, top, right, bottom }
    offset = null
    for (const icon of icons) icon.style.width = icon.naturalWidth * unit + 'px'
    throwX = right - 104
    throwY = bottom - 91
    reset()
  }
  function place(icon, x, y) {
    icon.style.left = Math.round(x - icon.naturalWidth / 2) * unit + 'px'
    icon.style.top = Math.round(y - icon.naturalHeight / 2) * unit + 'px'
  }

  function hints(drops) {
    const group = mode === 'pad' ? 3 : 0
    for (const icon of icons) icon.hidden = true
    let visible = false
    for (let i = 0; i < 3; i++) {
      const age = time - drops[i]
      if (age >= .2) continue
      visible = true
      const label = labels[group + i]
      const x = i === 0 ? left + 52 : i === 1 ? right - 52 : throwX
      const y = bottom - (i === 2 ? 121 : 61) + 160 * Math.max(0, age / .2) ** 2
      const icon = i === 0 ? ring : i === 1 ? jump : bites[seat * 2]
      icon.hidden = label.hidden = false
      place(icon, x, y)
      if (i === 0) {
        foot.hidden = false
        place(foot, x, y)
      }
      place(label, x, y + (icon.naturalHeight + label.naturalHeight) / 2 + 3)
    }
    pad.hidden = !visible
  }
  function refresh() {
    pad.hidden = !state.playing || state.paused
    if (pad.hidden) return
    if (lessons[mode]) return hints(lessons[mode])
    pad.hidden = mode !== 'touch'
    if (pad.hidden) return
    for (const label of labels) label.hidden = true
    const moving = moveId != null
    const slide = moving ? thumb - center : 0
    ring.hidden = false
    foot.hidden = moving
    footDown.hidden = !moving
    jump.hidden = jumpId != null
    jumpDown.hidden = !jump.hidden
    const x = moving ? clamp(Math.round(center), left + 30, right - 30) : left + 52
    const y = moving ? clamp(Math.round(row), top + 30, bottom - 30) : bottom - 47
    place(ring, x, y)
    place(moving ? footDown : foot, x + slide, y)
    place(jump.hidden ? jumpDown : jump, right - 52, bottom - 47)
    const downAction = winding || throwId != null
    const icon = holding ? (downAction ? tossDown : toss) : bites[seat * 2 + +downAction]
    for (const button of [toss, tossDown, ...bites]) button.hidden = button !== icon
    place(icon, throwX, throwY)
  }

  function reset() {
    keys.clear()
    moveId = jumpId = throwId = signId = point = aim = null
    state.direction = 0
    state.held = state.down = state.action = state.pressed = false
    refresh()
  }

  // Resolve the screen point against the current camera on every tick.
  // Brake at the stopping distance of the ordinary direction buttons.
  function sample(fight, id = 0) {
    const g = fight.gulls[id]
    const leftKey = keys.has('ArrowLeft') || keys.has('KeyA')
    const rightKey = keys.has('ArrowRight') || keys.has('KeyD')
    let dir = rightKey - leftKey || state.pad.direction
    let held = jumpId != null || state.pad.held || keys.has('Space') || keys.has('KeyW') || keys.has('ArrowUp')
    if (point && (point.drag || point.age >= .18)) {
      const dx = point.x / unit + state.camera.x - g.x
      const stop = .05 * g.vx ** 2 / (fight.fry.owner === id ? 150 : 175)
      if (!dir && Math.abs(dx) > 1 + (g.vx * dx > 0 ? stop : 0)) dir = Math.sign(dx)
      const high = point.y / unit + state.camera.y < g.y + gullArt.body.y[0]
      const flaps = fight.fry.owner === id ? carryBoosts : freeBoosts
      if (high && g.mode === 'free' && !g.freeze &&
          (g.grounded || (g.vy >= 0 && g.flaps < flaps.length && g.y > 72))) state.pressed = true
      held = true
    }
    if (moveId != null) dir = Math.abs(thumb - center) < 4 ? 0 : Math.sign(thumb - center)
    if (aim != null) {
      dir = Math.sign(aim / unit + state.camera.x - g.x) || g.facing
      aim = null
    }
    state.direction = dir
    state.held = held
  }

  function capture(e) {
    if (e.isTrusted) canvas.setPointerCapture(e.pointerId)
  }
  function biteAt(x) {
    aim = x
    state.action = true
  }
  const touching = () => moveId != null || jumpId != null || throwId != null
  window.addEventListener('contextmenu', e => e.preventDefault())
  window.addEventListener('pointerdown', e => {
    if (state.paused || e.target.tagName === 'INPUT') return
    const touch = e.pointerType === 'touch'
    if (touch || !touching()) use(touch ? 'touch' : 'point')
    if (!touch) idle = 0
    if (state.playing && e.pointerType === 'mouse' && e.button === 2) biteAt(e.clientX)
    if (e.button !== 0) return
    if (!state.playing) {
      if (signId == null && (pressedSign = onSign(e))) {
        signId = e.pointerId
        state.down = pressedSign
        capture(e)
      }
      return
    }
    if (!touch) {
      point = { id: e.pointerId, start: e.timeStamp, age: 0, x: e.clientX, y: e.clientY,
        fromX: e.clientX, fromY: e.clientY }
    } else if (e.clientX < innerWidth / 2) {
      if (moveId != null) return
      moveId = e.pointerId
      center = thumb = e.clientX / unit
      row = e.clientY / unit
    } else if (Math.hypot(e.clientX / unit - throwX, e.clientY / unit - throwY) <= 35) {
      if (throwId != null) return
      throwId = e.pointerId
      state.action = true
    } else {
      if (jumpId != null) return
      jumpId = e.pointerId
      state.pressed = true
    }
    capture(e)
    refresh()
  })
  function track(e) {
    point.x = e.clientX
    point.y = e.clientY
    if (Math.hypot(point.x - point.fromX, point.y - point.fromY) > 6) point.drag = true
  }
  window.addEventListener('pointermove', e => {
    if (state.paused) return
    if (e.pointerType !== 'touch') {
      idle = 0
      canvas.style.cursor = ''
      if (!touching()) use('point')
      // Pressing the right button while already steering with the left
      // sends a pointermove, not a second pointerdown.
      if (state.playing && e.pointerType === 'mouse' && e.button === 2 && (e.buttons & 2)) biteAt(e.clientX)
    }
    if (e.pointerId === signId) state.down = onSign(e) === pressedSign && pressedSign
    if (e.pointerId === point?.id) track(e)
    if (e.pointerId !== moveId) return
    use('touch')
    thumb = e.clientX / unit
    center = clamp(center, thumb - 12, thumb + 12)
    row = e.clientY / unit
    refresh()
  })
  function release(e) {
    if (e.pointerId === signId) {
      signId = null
      state.down = false
      if (e.type === 'pointerup' && onSign(e) === pressedSign) playSign(pressedSign)
      return
    }
    if (e.pointerId === point?.id) {
      track(e)
      if (e.type === 'pointerup' && !point.drag && e.timeStamp - point.start < 180 && point.age < .18) biteAt(point.x)
      point = null
      return
    }
    if (e.pointerId === moveId) moveId = null
    else if (e.pointerId === jumpId) jumpId = null
    else if (e.pointerId === throwId) throwId = null
    else return
    if (!touching() && point) use('point')
    refresh()
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(name, release)
  const bindings = { KeyA: 0, KeyD: 0, ArrowLeft: 0, ArrowRight: 0, Space: 1, KeyW: 1, ArrowUp: 1, KeyJ: 2, KeyX: 2 }
  function key(e) {
    if (e.target.tagName === 'INPUT') return
    const action = bindings[e.code]
    if (action == null && e.code !== 'Enter') return
    e.preventDefault()
    if (state.paused || e.repeat) return
    if (e.type === 'keyup') return keys.delete(e.code)
    use('key', action)
    if (!state.playing) {
      if (e.code === 'Enter' || e.code === 'Space') playSign()
      return
    }
    keys.add(e.code)
    if (action === 1) state.pressed = true
    if (action === 2) state.action = true
  }
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', reset)
  return state
}
