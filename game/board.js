// Screen-space art uses the camera's actual pixel origin. Convert to world
// texels once here, including the inverse of the last pass's shake.
function makeBoard(fight, controls, signs) {
  const board = { x: 0, y: 0, draw, pixels: new Float32Array(4096), count: 0 }
  const title = {}, code = {}
  function row(...names) {
    return { names, width: names.reduce((sum, name) => sum + signs[name][0].width + 8, -8) }
  }
  const local = { play: row('play', 'friends'), again: row('again', 'friends') }
  const online = { play: row('play', 'share', 'x'), again: row('again', 'share', 'x') }
  const close = row('x')

  function draw(tile, shakeX, shakeY) {
    const { left, right, top } = controls.bounds
    const mid = Math.round(board.x + (left + right) / 2) + shakeX
    const edge = Math.ceil(board.y + top) + shakeY
    const { state, age, phase, rematch, wins, room: lobby } = fight
    const won = phase === 'won', intro = phase === 'title'
    board.count = 0
    board.title = null
    board.code = null
    controls.showSign()
    let entryX, entryY

    function buttons(first, y, enabled) {
      const { names, width } = lobby.connected ? online[first] : lobby.status ? close : local[first]
      let x = mid - Math.floor(width / 2)
      if (enabled && lobby.connected && lobby.qr) {
        const bx = Math.min(487, Math.floor(board.x + right - 139))
        const t = Math.min(1, lobby.drop / .48)
        const by = deck.y + 3 - 149 - Math.round((1 - t * t) * 296)
        code.x = bx
        code.y = by - 26
        code.image = lobby.qr
        board.code = code
        x = Math.min(x, bx - width - 6 + shakeX)
      }
      const line = lobby.line || (first === 'play' && 'rule')
      const center = x + Math.floor(width / 2)
      if (enabled && lobby.canType) {
        const offset = first === 'play' ? 46 : 69
        entryX = center - board.x - shakeX + offset
        entryY = y - board.y - shakeY + 57
      }
      if (line) tile(line, (first === 'play' ? mid : center) - (signs[line][0].width >> 1) - (entryX != null && first === 'again' ? 67 : 0),
        y + (first === 'play' ? -16 : 46))
      for (const name of names) {
        const { width, height } = signs[name][0]
        if (enabled) controls.showSign(name, x - board.x - shakeX, y - board.y - shakeY, width, height)
        const pressed = enabled && controls.down === name
        tile(name, x, y + (pressed ? 2 : 0), enabled ? pressed ? .65 : 1 : 2.6)
        x += width + 8
      }
    }

    if (intro || (!won && !rematch && age < .63)) {
      const lift = intro ? 0 : smooth(.11, .62, age)
      // On a short phone lose the ropes before sacrificing any lettering.
      const crop = clamp(290 - (board.rows ?? 427), 0, 19)
      const y = edge + 1 - crop - Math.round(lift * 185)
      const swing = intro ? 2 * Math.sin(age * 1.8) : 19 * Math.sin(lift * Math.PI)
      const x = mid + Math.round(swing)
      const ignition = intro ? age : 2
      title.x = x
      title.y = y
      title.ignition = ignition
      board.title = title
      tile('title', x - 92, y, 1, ignition)
      buttons('play', y + 133, intro)
      if (intro) return lobby.entry(entryX, entryY)
    }

    const winner = won ? state.winner : fight.lastWinner
    if (won) {
      const bird = fight.gulls[winner]
      for (let i = 0; i < 42; i++) {
        const fall = fight.victoryTime - .17 - i * .058
        if (fall < 0 || fall > 1.15) continue
        const y = Math.round(edge - 5 + 340 * fall * fall)
        if (y < deck.y - 3) tile('win', bird.x - 65 + (i * 71) % 121, y)
      }
    }

    const slide = won ? smooth(.38, 1.28, age) : rematch ? 1 - smooth(0, .42, age) : 0
    const drop = won || rematch ? 1 : smooth(.38, .82, age)
    const topY = edge + 12 - Math.round(104 * (1 - drop))
    const rows = Math.ceil((wins[winner] || 0) / 4)
    // Leave space above the gulls for the invite line after a win.
    const buttonY = Math.min(91, edge + 86) + (lobby.connected ? 63 : 79)
    const centerY = buttonY - 79 - 6 * Math.max(0, rows - 1)
    const room = Math.floor((right - left) / 2) - 24
    for (let id = 0; id < 3; id++) {
      const move = id === winner ? slide : 0
      const lane = (id - 1) * Math.min(58, room)
      const side = room < 110 ? lane : Math.sign(id - winner) * Math.min(room, id === 1 ? 66 : 124)
      const x = mid + Math.round(lane + (side - lane) * slide)
      const since = fight.time - fight.pops[id]
      const hop = since < .3 ? Math.sin(Math.PI * since / .3) * 8 : 0
      let bounce = 0, warmth = 0
      for (const bit of fight.flights) {
        if (bit.id !== id) continue
        const t = (fight.time - bit.arrival) / .13
        if (t < 0 || t > 1) continue
        bounce += (bit.full ? 7 : 2) * Math.sin(t * Math.PI)
        warmth = Math.max(warmth, (bit.full ? 1 : .58) * (1 - smooth(.1, .8, t)))
      }
      const y = Math.round(topY + move * (centerY - topY) - hop - bounce)
      const frame = Math.floor(state.scores[id] * 7 / fryTicks)
      tile('boxes', x - 24, y, 1 + warmth, 2, frame + id * 57)
      if (!won && lobby.connected && id === lobby.seat && state.tick < lobby.markedUntil) {
        tile('you', x - 5, y + 68 + 6 * Math.ceil(wins[id] / 4))
      }
      for (const bit of fight.flights) {
        if (bit.id === id && fight.time < bit.arrival) arc(bit, x, y + 47)
      }
      for (let k = 0; k < wins[id]; k++) {
        const wide = Math.min(4, wins[id] - Math.floor(k / 4) * 4)
        tile('win', x - 5 + 12 * (k % 4) - 6 * (wide - 1), y + 68 + 6 * Math.floor(k / 4))
      }
      if (since < .42) scatter(x, y + 18, since, false)
      if (rematch && !won && age < .42) scatter(x, y + 38, age, true)
    }
    if (won && age >= 1.5) {
      const y = buttonY - Math.round(236 * (1 - smooth(1.5, 1.84, age)))
      buttons('again', y, true)
    }
    lobby.entry(entryX, entryY)
  }

  function point(x, y, type, alpha = 1) {
    const k = board.count++ * 4
    board.pixels[k] = x
    board.pixels[k + 1] = y
    board.pixels[k + 2] = type
    board.pixels[k + 3] = alpha
  }

  // Launch from a fixed world position. Resolve the other end against the
  // current camera every frame, even after a steal or a victory slide.
  function arc(bit, x, y) {
    const { full, start, arrival, bend, wind } = bit
    const t = (fight.time - start) / (arrival - start)
    const dx = x - bit.x, dy = y - bit.y
    const px = Math.round(bit.x + dx * t * t + (bend * t + wind) * (1 - t))
    const py = Math.round(bit.y + dy * t - 125 * t * (1 - t))
    // Walk the tangent in single texels. A short arc still gets a full tail.
    const vx = 2 * dx * t + bend * (1 - 2 * t) - wind
    const vy = dy - 125 * (1 - 2 * t)
    const stride = Math.max(1, Math.abs(vx), Math.abs(vy))
    const length = full ? 14 : 10
    for (let i = length; i > 0; i--) {
      point(px - Math.round(i * vx / stride), py - Math.round(i * vy / stride), 5, 1 - .86 * i / length)
    }
    // A 4 by 3 gold center and dark amber edge against the sun path.
    const radius = full ? 4 : 2
    for (let v = -radius; v <= radius; v++) {
      const span = full ? radius - Math.abs(v) : Math.abs(v) === 2 ? 1 : 2
      for (let u = -span; u <= span + (full ? 0 : 1); u++) {
        const rim = Math.abs(v) === radius || u === -span || u === span + (full ? 0 : 1)
        const hot = full ? Math.abs(u) + Math.abs(v) <= 2 : v === 0 && (u === 0 || u === 1)
        point(px + u, py + v, rim ? 9 : hot ? 8 : 5)
      }
    }
  }

  function scatter(x, y, t, puff) {
    for (let i = 0; i < (puff ? 30 : 9) * fight.density; i++) {
      const speed = 35 + (i * 23) % 77
      const px = Math.round(x + (8 + t * speed) * Math.cos(i * 2.4))
      const py = Math.round(y + (puff ? speed * t * Math.sin(i * 2.4) : t * (185 * t - speed)))
      const alpha = 1 - smooth(.16, .42, t)
      point(px, py, puff ? 1 : 5, alpha)
      if (puff) point(px + 1, py, 1, alpha)
    }
  }

  return board
}
