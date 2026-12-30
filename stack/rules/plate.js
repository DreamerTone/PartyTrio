// A plate and the burger on it. `lean` is how far the top hangs over, in art
// pixels, and `sway` is how fast that changes. Everything swings back by itself,
// but the taller it is, the slower and wider it swings.
const most = 48, plateHeight = 5
const wobble = { low: 4, stiff: 36, soft: .44, drag: .8, pull: 1, crooked: 5, limit: 34 }

// Every plate has a home. It comes back there once it's empty and clean.
function newPlate(x, at = 'rest') {
  return {
    at, x, y: stage.floor, homeX: x, homeY: stage.floor, count: 0, kinds: Array(most).fill(0), offs: Array(most).fill(0),
    lean: 0, sway: 0, push: 0, pinned: false, since: 0
  }
}

const usable = p => p.at === 'rest' || p.at === 'hand'
function stackHeight(p, count = p.count) {
  let h = 0
  for (let i = 0; i < count; i++) h += foodHeight[p.kinds[i]]
  return h
}

// Where the underside of layer i is right now. The top hangs over the most.
function layerAt(p, i, total = stackHeight(p)) {
  const h = stackHeight(p, i), t = total ? h / total : 0
  return { x: p.x + (p.offs[i] ?? 0) + p.lean * t * Math.sqrt(t), y: p.y - plateHeight - h }
}

function stackTop(p) {
  const h = stackHeight(p)
  return { x: p.count ? layerAt(p, p.count - 1, h).x : p.x, y: p.y - plateHeight - h }
}

function landOnPlate(s, f, from) {
  for (const p of s.plates) {
    if (!usable(p) || p.count >= most || (f.aim < 0 && s.tick - f.since < 24)) continue
    const top = stackTop(p)
    if (from > top.y + 1 || f.y < top.y || Math.abs(f.x - top.x) > 29) continue
    if (f.kind === PICK) {
      p.pinned = p.count > 0
      emit(s, 'pinned', p.x, top.y, p.count)
    } else addLayer(s, p, f.kind, f.x - p.x - p.lean)
    clearFood(f)
    return true
  }
  return false
}

function addLayer(s, p, kind, off) {
  off = clamp(Math.abs(off) < 5 ? off * .3 : off * .85, -24, 24)
  p.kinds[p.count] = kind
  p.offs[p.count++] = off
  p.sway += off * .6
  p.since = s.tick
  emit(s, Math.abs(off) < 2 ? 'perfect' : 'stack', p.x + off, p.y - plateHeight - stackHeight(p), kind, p.count)
}

function emptyPlate(p) {
  p.kinds.fill(0)
  p.offs.fill(0)
  p.count = p.lean = p.sway = 0
  p.pinned = false
}

// Breaks where it's weakest. The upper part flies the way it was leaning.
function topple(s, p) {
  const total = stackHeight(p), dir = Math.sign(p.lean) || 1
  let weak = Math.max(1, Math.floor(p.count * .45)), worst = 6
  for (let i = weak; i < p.count; i++) {
    const gap = Math.abs(p.offs[i] - p.offs[i - 1])
    if (gap <= worst) continue
    worst = gap
    weak = i
  }
  emit(s, 'topple', p.x + p.lean, p.y - plateHeight - total, p.count - weak)
  for (let i = p.count - 1; i >= weak; i--) {
    const at = layerAt(p, i, total), t = (i - weak + 1) / (p.count - weak)
    fling(s, addFood(s, p.kinds[i], 'air', at.x, at.y), dir * (50 + 120 * t) + p.push * .5, -60 - 130 * t)
    p.kinds[i] = p.offs[i] = 0
  }
  p.count = weak
  p.lean *= .25
  p.sway = 0
  p.since = s.tick
}

function stepPlate(s, p, ax) {
  if (!p.count) {
    p.lean = p.sway = 0
    return
  }
  const h = stackHeight(p), held = p.at === 'hand'
  let crooked = 0
  for (let i = 0; i < p.count; i++) crooked += p.offs[i] * foodHeight[p.kinds[i]]
  crooked /= h
  const stiff = held && !p.pinned ? wobble.low + Math.max(0, wobble.stiff - wobble.soft * h) : 120
  const reach = Math.min(1.2, h / 76)
  p.sway += (crooked * (held ? wobble.crooked : 14) - stiff * p.lean - (held ? wobble.drag : 9) * p.sway -
    (held ? ax * reach * wobble.pull - s.wind * reach * .7 : 0)) * dt
  p.lean += p.sway * dt
  if (p.pinned) p.lean = clamp(p.lean, -8, 8)
  else if (Math.abs(p.lean) > clamp(h * .5, 18, wobble.limit)) topple(s, p)
}
