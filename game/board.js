// Screen-space art uses the camera's actual pixel origin. Convert to world
// texels once here, including the inverse of the last pass's shake.
function makeBoard(fight, controls, signs) {
  const board = { x: 0, y: 0, draw, pixels: new Float32Array(2048), count: 0 }

  function draw(tile, shakeX, shakeY) {
    const { left, right, top } = controls.bounds
    const mid = Math.round(board.x + (left + right) / 2) + shakeX
    const edge = Math.ceil(board.y + top) + shakeY
    const { state, age, phase, rematch, wins } = fight
    const won = phase === 'won', intro = phase === 'title'
    board.count = 0
    controls.showSign()

    function button(name, y, enabled) {
      const { width, height } = signs[name][0]
      const x = mid - Math.floor(width / 2)
      if (enabled) controls.showSign(x - board.x - shakeX, y - board.y - shakeY, width, height)
      const pressed = enabled && controls.down
      tile(name, x, y + (pressed ? 2 : 0), enabled ? pressed ? .65 : 1 : 2.6)
    }

    if (intro || (!won && !rematch && age < .63)) {
      const lift = intro ? 0 : smooth(.11, .62, age)
      const y = edge + 1 - Math.round(lift * 185)
      const swing = intro ? 2 * Math.sin(age * 1.8) : 19 * Math.sin(lift * Math.PI)
      tile('title', mid - 92 + Math.round(swing), y, 1, intro ? age : 2)
      tile('rule', mid - 75, y + 117)
      button('play', y + 133, intro)
      if (intro) return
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
    const buttonY = Math.min(91, edge + 86) + 79
    const centerY = buttonY - 79 - 6 * Math.max(0, rows - 1)
    for (let id = 0; id < 3; id++) {
      const move = id === winner ? slide : 0
      const lane = (id - 1) * 58
      const side = Math.sign(id - winner) * (id === 1 ? 66 : 124)
      const x = mid + Math.round(lane + (side - lane) * slide)
      const since = fight.time - fight.pops[id]
      const hop = since < .3 ? Math.sin(Math.PI * since / .3) * 8 : 0
      const bounce = !won && state.fry.owner === id ? 1.5 * Math.sin(age * 7) : 0
      const y = Math.round(topY + move * (centerY - topY) - hop - bounce)
      const frame = Math.floor(state.scores[id] * 7 / fryTicks)
      tile('boxes', x - 24, y, 1, 2, frame + id * 57)
      for (let k = 0; k < wins[id]; k++) {
        const wide = Math.min(4, wins[id] - Math.floor(k / 4) * 4)
        tile('win', x - 5 + 12 * (k % 4) - 6 * (wide - 1), y + 68 + 6 * Math.floor(k / 4))
      }
      if (since < .42) scatter(x, y + 18, since, false)
      if (rematch && !won && age < .42) scatter(x, y + 38, age, true)
    }
    if (won && age >= 1.5) {
      const y = buttonY - Math.round(236 * (1 - smooth(1.5, 1.84, age)))
      button('again', y, true)
    }
  }

  function scatter(x, y, t, puff) {
    for (let i = 0; i < (puff ? 30 : 9); i++) {
      const j = board.count++ * 4
      const speed = 35 + (i * 23) % 77
      board.pixels[j] = Math.round(x + (8 + t * speed) * Math.cos(i * 2.4))
      board.pixels[j + 1] = Math.round(y + (puff ? speed * t * Math.sin(i * 2.4) : t * (185 * t - speed)))
      board.pixels[j + 2] = puff ? 1 : 5
      board.pixels[j + 3] = 1 - smooth(.16, .42, t)
      if (puff) {
        board.pixels.copyWithin(j + 4, j, j + 4)
        board.pixels[j + 4]++
        board.count++
      }
    }
  }

  return board
}
