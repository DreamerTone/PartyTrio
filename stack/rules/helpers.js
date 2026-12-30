// Helpers cook for the seats nobody sits in. A few times a second they look at
// what's missing and pick one job. They only press the same buttons a person has.
function newHelper(id) {
  return {
    id, think: 40 + 23 * id, rest: 0, act: '', kind: 0, target: -1, goal: 0, high: false, tries: 0, eager: false,
    last: 0, since: 0, avoid: 0, until: 0,
    input: { direction: 0, held: false, pressed: false, action: false }
  }
}

function helperButtons(s, c, b) {
  const input = b.input
  input.pressed = input.action = input.held = false
  input.direction = 0
  if (b.rest > 0 && c.grounded && c.plate < 0) {
    b.rest--
    return
  }
  if (--b.think <= 0) {
    b.think = 22 + Math.floor(random(s) * 26)
    decide(s, c, b)
    giveUp(s, b)
  }
  perform(s, c, b)
  // They catch their breath after everything they do, longer while people do well.
  if (input.action) {
    const pause = anyone(s) ? 40 + 90 * clamp(1 - s.ease, 0, 1) : 60
    b.rest = Math.round(pause * (.6 + .8 * random(s)))
  }
}

// Eight seconds after the same thing without getting it? Leave it alone for a while.
function giveUp(s, b) {
  if (b.act !== 'fetch' || b.target !== b.last) {
    b.last = b.act === 'fetch' ? b.target : 0
    b.since = s.tick
  } else if (s.tick - b.since > 8 * second) {
    Object.assign(b, { avoid: b.target, until: s.tick + 6 * second, act: 'idle', last: 0 })
  }
}

const helping = (s, c) => s.cooks.filter(o => o !== c && !s.people[o.id])
const anyone = s => s.people.some(Boolean)
const onFloor = c => c.y > stage.floor - 20

// Two friends following their own arrows should start with different jobs.
// If a friend hangs back, their job is free for anyone again.
const turnToHelp = (s, c, b) => b.beginner
  ? s.cooks.filter(o => o.id < c.id && s.people[o.id] && !busy(o) && o.idle < 3).length : 0

// Which plate belongs to which guest, the most impatient one first.
function plan(s) {
  const plans = [], used = []
  const waiting = s.guests.filter(g => g.at === 'wait').sort((a, b) => a.left - b.left)
  for (const g of waiting) {
    let best = null
    for (const p of s.plates) if (usable(p) && !used.includes(p) && fitsOrder(p, g) && (!best || p.count > best.count)) best = p
    if (!best) continue
    used.push(best)
    plans.push({ g, p: best, i: s.plates.indexOf(best) })
  }
  return plans
}

// What nobody is taking care of yet, the most urgent first. Rank 0 is the very
// next layer of a burger, -1 a finished burger that has to be carried over.
function openJobs(s, c, plans) {
  const jobs = []
  for (const o of plans) {
    if (o.p.count === o.g.size) jobs.push({ ...o, rank: -1, kind: 0 })
    else for (let i = o.p.count; i < Math.min(o.g.size, o.p.count + 3); i++) jobs.push({ ...o, rank: i - o.p.count, kind: o.g.order[i] })
  }
  jobs.sort((a, b) => a.rank - b.rank)
  const covered = test => {
    const i = jobs.findIndex(test)
    if (i >= 0) jobs.splice(i, 1)
  }
  for (const o of s.cooks) if (o !== c) {
    const b = s.brains[o.id], helper = !s.people[o.id]
    const kind = o.food >= 0 ? s.foods[o.food].kind : helper && (b.act === 'fetch' || b.act === 'take') ? b.kind : 0
    if (kind) covered(j => j.rank >= 0 && rawOf(j.kind) === rawOf(kind))
    if (o.plate >= 0) covered(j => j.rank < 0 && j.i === o.plate)
    else if (helper && b.act === 'lift') covered(j => j.rank < 0 && j.i === b.target)
  }
  for (const g of s.grill) if (isRaw(g.kind) && g.ticks < grillTime.ready - second) covered(j => rawOf(j.kind) === g.kind)
  return jobs
}

function goHome(s, p, go) {
  const home = [p, ...s.plates].find(h => h.at !== 'locked' && h.homeY === stage.floor && !s.plates.some(o => o !== p && o.at === 'rest' && Math.abs(o.x - h.homeX) < 54))
  go('home', home ? home.homeX : 352)
}

const useful = (s, p) => s.guests.some(g => g.at === 'wait' && fitsOrder(p, g))

function decide(s, c, b) {
  const go = (act, goal, more) => Object.assign(b, { act, goal, high: false, ...more })
  if (s.choosing && c.plate < 0) return settle(s, c, b, go)
  if (s.tortoise.at === 'stop' || s.tortoise.at === 'hungry') return pileUp(s, c, b, go)
  const plans = plan(s), jobs = openJobs(s, c, plans)
  if (c.plate >= 0) {
    const p = s.plates[c.plate], done = plans.find(o => o.p === p && p.count === o.g.size)
    if (done) return go('serve', done.g.x)
    return p.count && !useful(s, p) ? go('dump', stage.mouth) : goHome(s, p, go)
  }
  // A finished burger waits a moment for a person to carry it.
  const urgent = jobs.find(j => j.rank === 0 || (j.rank < 0 && j.p.at === 'rest' && (b.eager || !anyone(s) || s.tick - j.p.since > 4 * second)))
  if (c.food >= 0) return bring(s, c, b, go, jobs, urgent)
  b.tries = 0
  const bad = s.plates.findIndex(p => p.at === 'rest' && p.count && !useful(s, p) && s.tick - p.since > second)
  const others = helping(s, c)
  if (bad >= 0 && plans.length < s.guests.filter(g => g.at === 'wait').length && !others.some(o => s.brains[o.id].act === 'fix' || s.brains[o.id].act === 'dump')) return go('fix', s.plates[bad].x, { target: bad })
  // At most one helper stands around with something for later.
  const early = others.some(o => s.brains[o.id].act === 'near')
  const turn = turnToHelp(s, c, b)
  if (turn && jobs[turn]) jobs.push(...jobs.splice(0, turn))
  for (const j of jobs) {
    if (j.rank < 0) {
      if (j === urgent) return go('lift', j.p.x, { target: j.i })
      continue
    }
    // The arrow for beginners only sends people off for what's needed next, for the layer after that, or to the stove.
    if (b.beginner && j.rank > Math.max(1, turn) && !recipeOf(j.kind)) continue
    if (j.rank > 0 && early) continue
    if (recipeOf(j.kind)) {
      const slot = s.grill.findIndex(g => g.kind === j.kind || (g.kind === rawOf(j.kind) && g.ticks > grillTime.ready - second))
      if (slot >= 0) return go('take', s.grill[slot].x, { target: slot, kind: j.kind })
    }
    if (search(s, c, b, rawOf(j.kind))) return
  }
  const black = s.grill.findIndex(g => isBurnt(g.kind))
  if (black >= 0) return go('take', s.grill[black].x, { target: black, kind: s.grill[black].kind })
  waitAside(s, c, go)
}

// Somewhere to wait without standing inside somebody else.
function waitAside(s, c, go, preferred) {
  const free = (x, high) => !s.cooks.some(o => o !== c && onFloor(o) === !high && Math.abs(o.x - x) < 44)
  if (preferred == null && c.id === 1) {
    for (const x of [240, 184, 276]) if (free(x, true)) return go('idle', x, { high: true })
  }
  const spots = c.id ? [282, 366, 228, 420] : [366, 282, 420, 228]
  if (preferred != null) spots.unshift(preferred)
  return go('idle', spots.find(x => free(x, false)) ?? 320)
}

// He already has something in his hands. Where does it go?
function bring(s, c, b, go, jobs, urgent) {
  const kind = s.foods[c.food].kind
  if (isRaw(kind)) {
    const slot = s.grill.findIndex(g => g.x && !g.kind)
    if (slot >= 0) return go('cook', s.grill[slot].x, { target: slot })
    return b.tries++ > 14 ? go('toss', 290) : waitAside(s, c, go, 270)
  }
  const job = jobs.find(j => j.kind === kind)
  if (job?.rank === 0) return go('stack', job.p.x, { target: job.i })
  // Holding on to something for later is fine, unless nobody is left for what's urgent.
  const free = helping(s, c).some(o => !busy(o) && !['fetch', 'take', 'lift'].includes(s.brains[o.id].act))
  if (job && (!urgent || free)) {
    const side = c.id === 1 ? -1 : 1
    let goal = job.p.x + 52 * side
    if (s.cooks.some(o => o !== c && onFloor(o) && Math.abs(o.x - goal) < 36)) goal = job.p.x - 52 * side
    return go('near', goal, { target: job.i })
  }
  return job ? go('toss', 290) : go('feed', stage.mouth)
}

// The nearest piece of this food, on the floor or on the line.
function search(s, c, b, kind) {
  let best = Infinity
  const avoid = s.tick < b.until ? b.avoid : 0
  s.foods.forEach((f, i) => {
    if (f.kind !== kind || f.at !== 'floor' || -1 - i === avoid) return
    const high = f.y < stage.floor - 60, d = Math.abs(f.x - c.x) + (high === onFloor(c) ? 90 : 0)
    if (d >= best) return
    best = d
    Object.assign(b, { act: 'fetch', kind, target: -1 - i, goal: f.x, high })
  })
  const loft = stage.lofts[0].x
  for (let n = s.line.last; n < s.line.next; n++) if (s.line.kinds[n % 16] === kind) {
    const x = lineX(s, n), meet = x + stage.line.speed * Math.min(2.5, Math.abs(x - c.x) / 150)
    if (x < 176 || meet > 575) continue
    const high = (!onFloor(c) || c.id === 1) && meet > loft[0] + 12 && meet < loft[1] - 12
    const d = Math.abs(meet - c.x) + (high === onFloor(c) ? 70 : 0) + 15
    if (d >= best) continue
    best = d
    Object.assign(b, { act: 'fetch', kind, target: n, goal: meet, high })
  }
  return best < Infinity
}

// Mornings: a present is only chosen by a helper when no person is around.
function settle(s, c, b, go) {
  if (c.gear) {
    const at = spotFor(s, c.gear, 250)
    return go('place', at ? at.x : 250, { high: !!at && at.y < stage.floor })
  }
  if (c.food >= 0) return go('feed', stage.mouth)
  const i = s.gifts.findIndex(g => g.kind)
  if (!anyone(s) && c.id === 0 && s.choosing === 1 && i >= 0 && s.tick - s.since > 5 * second) return go('gift', s.gifts[i].x)
  waitAside(s, c, go, 250 + 80 * c.id)
}

// Nights: everything goes on the tray, as fast as it comes.
function pileUp(s, c, b, go) {
  const tray = s.plates.findIndex(p => p.at === 'rest' && p.y === stage.floor && Math.abs(p.x - stage.tray) < 24)
  if (c.plate >= 0) return tray < 0 ? go('tray', stage.tray) : goHome(s, s.plates[c.plate], go)
  if (c.food >= 0) {
    if (tray >= 0) return go('pile', stage.tray + [30, 40, 34][c.id], { target: tray })
    // No plate on the mat yet? Onto the fullest one, so his hands are free to bring it.
    const best = fullest(s)
    return best >= 0 ? go('pile', s.plates[best].x + 30, { target: best }) : go('near', stage.tray + 60, { target: -1 })
  }
  const turn = turnToHelp(s, c, b)
  if (!turn && tray < 0 && !s.cooks.some(o => o.plate >= 0) && !helping(s, c).some(o => s.brains[o.id].act === 'lift')) {
    const best = fullest(s)
    if (best >= 0) return go('lift', s.plates[best].x, { target: best })
  }
  let near = Infinity
  go('idle', 210)
  const offer = (d, more) => {
    if (d >= near) return
    near = d
    Object.assign(b, { act: 'fetch', ...more })
  }
  for (let n = s.line.last; n < s.line.next; n++) {
    const kind = s.line.kinds[n % 16], x = lineX(s, n)
    if (!kind || x <= 176 || x >= 520 || helping(s, c).some(o => s.brains[o.id].act === 'fetch' && s.brains[o.id].target === n)) continue
    offer(Math.abs(x + 40 - c.x - turn * stage.line.gap) + x * .3, {
      kind, target: n, goal: x, high: !onFloor(c) && x < stage.lofts[0].x[1] - 10
    })
  }
  s.foods.forEach((f, i) => {
    if (f.at === 'floor' && f.y === stage.floor) offer(Math.abs(f.x - c.x), { kind: f.kind, target: -1 - i, goal: f.x, high: false })
  })
}

function fullest(s) {
  let best = -1
  s.plates.forEach((p, i) => { if (p.at === 'rest' && p.y === stage.floor && (best < 0 || p.count > s.plates[best].count)) best = i })
  return best
}

function walk(c, b, x, near) {
  const dx = x - c.x
  if (Math.abs(dx) > near + Math.abs(c.vx) * .04) b.input.direction = Math.sign(dx)
  return Math.abs(dx) <= near + 4
}

// Up into the loft from below, down again over its open edge.
function reach(c, b, x, high, near) {
  const [left, right] = stage.lofts[0].x, up = !onFloor(c)
  if (c.grounded && high && !up) {
    if (walk(c, b, clamp(x, left + 14, right - 14), 30)) b.input.pressed = true
    b.input.held = true
    return false
  }
  if (c.grounded && !high && up) {
    walk(c, b, x < left + 6 ? left - 24 : right + 24, 2)
    return false
  }
  b.input.held = !c.grounded && c.vy < 0
  return walk(c, b, x, near) && high === up
}

// Walks with anything tall, and steps under the top when it hangs over.
function carry(s, c, b) {
  const p = s.plates[c.plate], dx = b.goal - c.x, over = p.lean + p.sway * .25
  const go = Math.abs(dx) > 8 + Math.abs(c.vx) * .28 ? Math.sign(dx) * (stackHeight(p) > 54 ? .5 : 1) : 0
  b.input.direction = Math.abs(over) > 14 ? Math.sign(over) * (Math.abs(over) > 21 ? 1 : .5) : go
  return !go
}

function perform(s, c, b) {
  const input = b.input, now = () => whatNow(s, c), done = () => void (b.act = '')
  const calm = Math.abs(c.vx) < 40, p = s.plates[b.target]
  if (['serve', 'dump', 'home', 'tray'].includes(b.act) ? c.plate < 0 : ['cook', 'near', 'stack', 'pile', 'toss', 'feed'].includes(b.act) && c.food < 0) return done()
  switch (b.act) {
    case 'serve': return void carry(s, c, b)
    case 'dump':
      carry(s, c, b)
      input.action = now().act === 'feed'
      return
    case 'home': case 'tray':
      b.goal -= 12 * c.facing
      carry(s, c, b)
      b.goal += 12 * c.facing
      input.action = c.grounded && calm && Math.abs(c.x + 12 * c.facing - b.goal) < 9 && now().act === 'down'
      return
    case 'cook':
      input.action = reach(c, b, b.goal, s.grill[b.target].y < stage.floor, 12) && now().act === 'grill'
      return
    case 'near': case 'idle': return void reach(c, b, b.goal, b.high, 12)
    case 'feed':
      input.action = reach(c, b, b.goal, false, 7) && now().act === 'feed'
      return
    case 'toss':
      // Away with it, but never onto a burger.
      input.action = now().act === 'throw'
      if (!input.action) input.direction = -1
      return
    case 'stack': case 'pile': {
      const right = b.act === 'pile' || s.guests.some(g => g.at === 'wait' && fitsOrder(p, g) && g.order[p.count] === s.foods[c.food].kind)
      if (!right || !usable(p)) return done()
      const next = now()
      // Jumping from the loft can never reach a plate under the boards.
      if (c.grounded && !onFloor(c) && p.y === stage.floor && below(p.x, c.y) < p.y) {
        return void reach(c, b, p.x, false, 6)
      }
      if (next.act === 'stack' && next.i !== b.target) return void reach(c, b, p.x, false, 3)
      if (Math.abs(c.x - p.x) > 40) return void reach(c, b, p.x + (Math.sign(c.x - p.x) || 1) * 28, false, 6)
      input.held = true
      if (next.act === 'stack') input.action = Math.abs(c.vx) < 60 + 60 * random(s) && !s.foods.some(f => f.at === 'air' && f.aim === b.target)
      else input.pressed = c.grounded
      return
    }
    case 'lift': case 'fix':
      if (p.at !== 'rest' || (b.act === 'fix' && (!p.count || useful(s, p)))) return done()
      input.action = reach(c, b, p.x, p.y < stage.floor, 5) && calm && now().act === 'plate' && now().i === b.target
      return
    case 'take': {
      const g = s.grill[b.target]
      if (!g.kind) return done()
      input.action = reach(c, b, b.goal, g.y < stage.floor, 9) && now().act === 'take' && now().i === b.target
      return
    }
    case 'gift':
      input.action = reach(c, b, b.goal, false, 6) && now().act === 'gift'
      return
    case 'place':
      if (!c.gear) return done()
      input.action = reach(c, b, b.goal, b.high, 8) && now().act === 'set'
      return
    case 'fetch': return fetch_(s, c, b, done)
  }
}

function fetch_(s, c, b, done) {
  const input = b.input
  if (b.target < 0) {
    const f = s.foods[-1 - b.target]
    if (f.at !== 'floor' || f.kind !== b.kind) return done()
    // A plate right beside it would be closer, so he comes from the other side.
    const p = s.plates.find(p => p.at === 'rest' && Math.abs(p.x - f.x) < 26)
    const x = p ? clamp(f.x + 13 * (Math.sign(f.x - p.x) || 1), stage.edge[0], stage.edge[1]) : f.x
    input.action = reach(c, b, x, b.high, p ? 4 : 8) && whatNow(s, c).act === 'food'
    return
  }
  if (s.line.kinds[b.target % 16] !== b.kind || b.target < s.line.last) return done()
  const x = lineX(s, b.target), [left, right] = stage.lofts[0].x
  const there = () => {
    const now = whatNow(s, c)
    return now.act === 'line' && now.i === b.target
  }
  if (b.high) {
    if (x > right - 4) return done()
    input.action = reach(c, b, Math.max(x, left + 6), true, 6) && there()
  } else if (!onFloor(c) && c.grounded) reach(c, b, x, false, 6)
  else {
    walk(c, b, x + 8, 5)
    input.held = true
    input.pressed = c.grounded && Math.abs(x - c.x) < 22
    input.action = !c.grounded && c.y < stage.floor - 74 && there()
  }
}
