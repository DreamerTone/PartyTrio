function makeControls(icons) {
  const [ring, foot, footDown, jump, jumpDown, toss, tossDown, bite, biteDown] = icons
  const state = { direction: 0, held: false, pressed: false, action: false, resize, carry, slide, showSign,
    playing: false, down: false }
  const keys = new Set()
  let moveId, jumpId, center, thumb, row, unit, left, right, top, bottom
  let throwId, throwX, throwY, holding = false, winding = false
  function carry(pose) {
    if (holding === pose.holding && winding === pose.winding) return
    holding = pose.holding
    winding = pose.winding
    refresh()
  }
  const pad = document.createElement('div')
  pad.style.cssText = 'position:absolute;inset:0;pointer-events:none'
  pad.hidden = true
  pad.append(...icons)
  document.body.append(pad)

  let sign, signId, offset
  function showSign(x, y, width, height) {
    sign = width ? { x, y, width, height } : null
  }
  function onSign(e) {
    if (!sign) return false
    const dx = e.clientX / unit - sign.x, dy = e.clientY / unit - sign.y
    return dx >= -2 && dx < sign.width + 2 && dy >= -2 && dy < sign.height + 2
  }
  function slide(playing, distance) {
    if (playing !== state.playing) {
      reset()
      state.playing = playing
      pad.hidden = !playing
    }
    if (distance !== offset) {
      offset = distance
      pad.style.transform = 'translateY(' + offset * unit + 'px)'
    }
  }
  function playSign() {
    if (!sign) return
    sign = null
    state.start()
    slide(true, 126)
  }

  // Keep the pad on a physical pixel boundary, even when the world is cropped.
  function resize(scale) {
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
    icon.style.left = (x - icon.naturalWidth / 2) * unit + 'px'
    icon.style.top = (y - icon.naturalHeight / 2) * unit + 'px'
  }

  function refresh() {
    const moving = moveId != null
    const slide = moving ? thumb - center : 0
    const leftKey = keys.has('ArrowLeft') || keys.has('KeyA')
    const rightKey = keys.has('ArrowRight') || keys.has('KeyD')
    state.direction = moving ? (Math.abs(slide) < 4 ? 0 : Math.sign(slide)) : rightKey - leftKey
    state.held = jumpId != null || keys.has('Space')
    const down = moving || state.direction !== 0
    foot.hidden = down
    footDown.hidden = !down
    jump.hidden = state.held
    jumpDown.hidden = !state.held
    const x = moving ? clamp(Math.round(center), left + 30, right - 30) : left + 52
    const y = moving ? clamp(Math.round(row), top + 30, bottom - 30) : bottom - 47
    place(ring, x, y)
    place(down ? footDown : foot, x + (moving ? Math.round(slide) : 13 * state.direction), y)
    place(state.held ? jumpDown : jump, right - 52, bottom - 47)
    const downAction = winding || throwId != null || keys.has('KeyJ') || keys.has('KeyX')
    const icon = holding ? (downAction ? tossDown : toss) : (downAction ? biteDown : bite)
    for (const button of [toss, tossDown, bite, biteDown]) button.hidden = button !== icon
    place(icon, throwX, throwY)
  }

  function reset() {
    keys.clear()
    moveId = jumpId = throwId = null
    signId = null
    state.down = false
    state.action = false
    state.pressed = false
    refresh()
  }

  window.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    if (!state.playing) {
      if (signId == null && onSign(e)) {
        signId = e.pointerId
        state.down = true
        canvas.setPointerCapture(signId)
      }
      return
    }
    if (e.clientX < innerWidth / 2) {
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
    canvas.setPointerCapture(e.pointerId)
    refresh()
  })
  window.addEventListener('pointermove', e => {
    if (e.pointerId === signId) state.down = onSign(e)
    if (e.pointerId !== moveId) return
    thumb = e.clientX / unit
    center = clamp(center, thumb - 12, thumb + 12)
    row = e.clientY / unit
    refresh()
  })
  function release(e) {
    if (e.pointerId === signId) {
      signId = null
      state.down = false
      if (e.type === 'pointerup' && onSign(e)) playSign()
      return
    }
    if (e.pointerId === moveId) moveId = null
    else if (e.pointerId === jumpId) jumpId = null
    else if (e.pointerId === throwId) throwId = null
    else return
    refresh()
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(name, release)
  }
  function key(e) {
    if (!state.playing) {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat && e.type === 'keydown') playSign()
      }
      return
    }
    if (!['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyJ', 'KeyX'].includes(e.code)) return
    e.preventDefault()
    if (e.repeat) return
    if (e.type === 'keydown') {
      keys.add(e.code)
      if (e.code === 'Space') state.pressed = true
      if (e.code === 'KeyJ' || e.code === 'KeyX') state.action = true
    } else keys.delete(e.code)
    refresh()
  }
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', reset)
  return state
}
